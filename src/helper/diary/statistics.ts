import XDate from 'xdate';
import {DiarySource, DiaryStatistics, DiaryStatisticsDay, DiaryTarget} from '../../api/types/diary';
import {Nutrients} from '../../api/types/nutrition';
import {addWeeks, startOfWeek, toDayKey} from '../weekplan';

export type PeriodKind = 'week' | 'month' | 'year';

export type NutrientKey = keyof Nutrients;

export interface Period {
  /** yyyy-MM-dd */
  from: string;
  to: string;
}

/** What a day should have of something: at least so much of it, or at most. */
export interface Reference {
  grams: number;
  atLeast: boolean;
}

const REFERENCES = {
  fibre: {grams: 30, atLeast: true},
  saturatedFat: {grams: 20, atLeast: false},
  sugar: {grams: 90, atLeast: false},
  salt: {grams: 6, atLeast: false},
} satisfies Partial<Record<NutrientKey, Reference>>;

/** The nutrients of the overview, besides the calories. */
export const OVERVIEW_NUTRIENTS = ['protein', 'fibre', 'saturatedFat', 'sugar', 'salt'] as const;

export type OverviewNutrient = typeof OVERVIEW_NUTRIENTS[number];

/**
 * @param {OverviewNutrient} nutrient what to look at
 * @param {DiaryTarget | undefined} target somebody's own target, which says how much protein
 * @return {Reference | undefined} what a day should have of it
 */
export const referenceFor = (nutrient: OverviewNutrient, target: DiaryTarget | undefined): Reference | undefined => {
  if (nutrient === 'protein') {
    return target?.protein ? {grams: target.protein, atLeast: true} : undefined;
  }
  return REFERENCES[nutrient];
};

const startOfMonth = (date: XDate) => new XDate(date.getFullYear(), date.getMonth(), 1);

/**
 * @param {string} kind a week, a month or twelve months
 * @param {number} offset 0 for the current one, -1 for the one before
 * @param {XDate} today today
 * @return {Period} its first and last day
 */
export const periodOf = (kind: PeriodKind, offset: number, today: XDate): Period => {
  if (kind === 'week') {
    const monday = addWeeks(startOfWeek(today), offset);
    return {from: toDayKey(monday), to: toDayKey(monday.clone().addDays(6))};
  }
  const months = kind === 'month' ? 1 : 12;
  const end = startOfMonth(today).addMonths(offset * months + 1);
  return {from: toDayKey(end.clone().addMonths(-months)), to: toDayKey(end.addDays(-1))};
};

// Today is not over, so it would pull an average down.
export const finishedDays = (days: DiaryStatisticsDay[], today: string): DiaryStatisticsDay[] =>
  days.filter(({day}) => day < today);

/**
 * @param {DiaryStatisticsDay[]} days days with entries
 * @param {NutrientKey} nutrient what to look at
 * @return {number | null} how much a day had on average, over the days that know it
 */
export const average = (days: DiaryStatisticsDay[], nutrient: NutrientKey): number | null => {
  const known = days.flatMap(({nutrients}) => nutrients[nutrient] ?? []);
  return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0) / known.length;
};

/**
 * @param {DiaryStatisticsDay[]} days days with entries
 * @param {NutrientKey} nutrient what to look at
 * @return {number} from 0 to 1, for how much of the energy the nutrient is known
 */
export const knownShare = (days: DiaryStatisticsDay[], nutrient: NutrientKey): number => {
  const energy = days.reduce((sum, {nutrients}) => sum + (nutrients.energyKcal ?? 0), 0);
  const known = days.reduce((sum, {knownForKcal}) => sum + (knownForKcal[nutrient] ?? 0), 0);
  return energy === 0 ? 0 : Math.min(1, known / energy);
};

export interface Bucket {
  /** The first day. */
  from: string;
  value: number | null;
}

const averagesBy = (starts: string[], days: DiaryStatisticsDay[], nutrient: NutrientKey): Bucket[] =>
  starts.map((from, index) => ({
    from,
    value: average(days.filter(({day}) => day >= from && (index === starts.length - 1 || day < starts[index + 1])), nutrient),
  }));

/**
 * What a chart of a period shows: a value for each day, or for a year the average of each month.
 *
 * @param {PeriodKind} kind the kind of period
 * @param {Period} period the period
 * @param {DiaryStatisticsDay[]} days its days with entries
 * @param {NutrientKey} nutrient what to show
 * @return {Bucket[]} the values in order, null where there are no entries
 */
export const bucketsOf = (kind: PeriodKind, period: Period, days: DiaryStatisticsDay[], nutrient: NutrientKey): Bucket[] => {
  const first = new XDate(period.from);
  if (kind === 'year') {
    return averagesBy(Array.from({length: 12}, (_, month) => toDayKey(first.clone().addMonths(month))), days, nutrient);
  }
  const values = new Map(days.map(({day, nutrients}) => [day, nutrients[nutrient]]));
  const count = first.diffDays(new XDate(period.to)) + 1;
  return Array.from({length: count}, (_, index) => {
    const from = toDayKey(first.clone().addDays(index));
    return {from, value: values.get(from) ?? null};
  });
};

const energyOfSources = (sources: DiarySource[]) =>
  sources.reduce((sum, {nutrients}) => sum + (nutrients.energyKcal ?? 0), 0);

/**
 * @param {DiarySource[]} sources all that was eaten
 * @return {number | null} from 0 to 1, how much of the energy came from recipes
 */
export const recipeShare = (sources: DiarySource[]): number | null => {
  const all = energyOfSources(sources);
  return all === 0 ? null : energyOfSources(sources.filter(({last}) => last.recipeId !== null)) / all;
};

/**
 * @param {DiarySource[]} sources all that was eaten
 * @param {NutrientKey} nutrient what to look at
 * @return {object[]} the largest sources first, each with its share from 0 to 1
 */
export const topSources = (sources: DiarySource[], nutrient: NutrientKey): {source: DiarySource, share: number}[] => {
  const all = sources.reduce((sum, {nutrients}) => sum + (nutrients[nutrient] ?? 0), 0);
  return all === 0 ? [] : sources
      .map((source) => ({source, share: (source.nutrients[nutrient] ?? 0) / all}))
      .filter(({share}) => share > 0)
      .sort((first, second) => second.share - first.share);
};

export interface Change {
  nutrient: ComparedNutrient;
  before: number;
  now: number;
}

const COMPARED = ['energyKcal', ...OVERVIEW_NUTRIENTS] as const;

export type ComparedNutrient = typeof COMPARED[number];

/** Standing by themselves, unlike on a label. */
export const NUTRIENT_NAMES = {
  energyKcal: 'nutrition.nutrients.energy',
  protein: 'nutrition.nutrients.protein',
  fibre: 'nutrition.nutrients.fibre',
  saturatedFat: 'diary.statistics.saturatedFat',
  sugar: 'diary.statistics.sugar',
  salt: 'nutrition.nutrients.salt',
} as const satisfies Record<ComparedNutrient, string>;

const CLEAR_CHANGE = 0.1;

const ENOUGH_DAYS = 14;

/**
 * @param {DiaryStatistics} before the period before
 * @param {DiaryStatistics} now this period
 * @param {string} today today's day
 * @return {Change[] | undefined} what clearly changed, the most first; undefined where there are too few days to tell
 */
export const changesBetween = (before: DiaryStatistics, now: DiaryStatistics, today: string): Change[] | undefined => {
  const [earlier, later] = [before, now].map(({days}) => finishedDays(days, today));
  if (earlier.length < ENOUGH_DAYS || later.length < ENOUGH_DAYS) {
    return undefined;
  }
  return COMPARED
      .flatMap((nutrient): Change[] => {
        const [was, is] = [average(earlier, nutrient), average(later, nutrient)];
        return was && is !== null && Math.abs(is - was) / was > CLEAR_CHANGE ? [{nutrient, before: was, now: is}] : [];
      })
      .sort((first, second) => Math.abs(second.now / second.before - 1) - Math.abs(first.now / first.before - 1));
};
