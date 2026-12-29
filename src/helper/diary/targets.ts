import {DatedDiaryTarget, DiaryMeal, DiaryTarget, MealShares, StoredDiaryTarget} from '../../api/types/diary';
import {isWeekend} from './days';
import {LOWEST_KCAL} from './energyNeed';
import {DIARY_MEALS} from './entries';
import {EnergyAndMacros} from './macros';

const DAYS_OF_THE_WEEK = 7;
const DAYS_OF_THE_WEEKEND = 2;

const WHOLE_DAY = 100;

/** Percent, for the meals as for the weekend. */
export const SHARE_STEP = 5;

const USUAL_WEEKEND_EXTRA = 20;

/** The ways to divide a day that have a name. */
export type MealSplit = 'EVEN' | 'MORNING' | 'EVENING';

const MEAL_SPLITS: Record<MealSplit, MealShares> = {
  EVEN: {breakfast: 25, lunch: 25, dinner: 25, snack: 25},
  MORNING: {breakfast: 40, lunch: 30, dinner: 20, snack: 10},
  EVENING: {breakfast: 20, lunch: 30, dinner: 40, snack: 10},
};

const SHARE_KEYS = {BREAKFAST: 'breakfast', LUNCH: 'lunch', DINNER: 'dinner', SNACK: 'snack'} as const satisfies
  Record<DiaryMeal, keyof MealShares>;

export const shareOf = (shares: MealShares, meal: DiaryMeal): number => shares[SHARE_KEYS[meal]];

const sameShares = (one: MealShares, other: MealShares): boolean =>
  DIARY_MEALS.every((meal) => shareOf(one, meal) === shareOf(other, meal));

/**
 * @param {MealShares} shares what each meal gets
 * @param {DiaryMeal[]} meals the ones somebody eats
 * @return {MealShares} the same among those only, the last taking what rounding leaves
 */
export const sharedAmong = (shares: MealShares, meals: DiaryMeal[]): MealShares => {
  const sum = meals.reduce((all, meal) => all + shareOf(shares, meal), 0);
  if (sum === WHOLE_DAY) {
    return shares;
  }
  const among = {breakfast: 0, lunch: 0, dinner: 0, snack: 0};
  let left = WHOLE_DAY;
  meals.forEach((meal, index) => {
    const part = sum === 0 ? 1 / meals.length : shareOf(shares, meal) / sum;
    among[SHARE_KEYS[meal]] = index === meals.length - 1 ? left : Math.round(WHOLE_DAY * part);
    left -= among[SHARE_KEYS[meal]];
  });
  return among;
};

export const splitAmong = (split: MealSplit, meals: DiaryMeal[]): MealShares => sharedAmong(MEAL_SPLITS[split], meals);

/**
 * @param {MealShares} shares what each meal gets
 * @param {DiaryMeal[]} meals the ones somebody eats
 * @return {MealSplit | undefined} what that is called, undefined for somebody's own
 */
export const splitOf = (shares: MealShares, meals: DiaryMeal[]): MealSplit | undefined =>
  (Object.keys(MEAL_SPLITS) as MealSplit[]).find((split) => sameShares(splitAmong(split, meals), sharedAmong(shares, meals)));

/**
 * @param {MealShares} shares what each meal gets
 * @param {DiaryMeal} meal the meal that gets more or less
 * @param {number} percent how much more or less
 * @param {DiaryMeal} rest another meal, which takes what is left
 * @return {MealShares | undefined} the new shares, undefined where that can't be
 */
export const withShare = (shares: MealShares, meal: DiaryMeal, percent: number, rest: DiaryMeal): MealShares | undefined => {
  const changed = {...shares, [SHARE_KEYS[meal]]: shareOf(shares, meal) + percent, [SHARE_KEYS[rest]]: shareOf(shares, rest) - percent};
  return shareOf(changed, meal) >= 0 && shareOf(changed, rest) >= 0 ? changed : undefined;
};

const weekdayPart = (weekendExtraPercent: number): number =>
  DAYS_OF_THE_WEEK / (DAYS_OF_THE_WEEK + DAYS_OF_THE_WEEKEND * weekendExtraPercent / WHOLE_DAY);

const allowsWeekendExtra = (energyKcal: number, percent: number): boolean =>
  Math.round(energyKcal * weekdayPart(percent)) >= LOWEST_KCAL;

/**
 * @param {number | null} energyKcal the calories of an average day
 * @return {number} how many percent more a weekend day can have, with enough left for the others
 */
export const mostWeekendExtra = (energyKcal: number | null): number => {
  let most = 0;
  while (energyKcal !== null && most < WHOLE_DAY && allowsWeekendExtra(energyKcal, most + SHARE_STEP)) {
    most += SHARE_STEP;
  }
  return most;
};

export const usualWeekendExtra = (energyKcal: number | null): number =>
  Math.min(USUAL_WEEKEND_EXTRA, mostWeekendExtra(energyKcal));

const partOf = (values: EnergyAndMacros, part: number, round: (kcal: number) => number = Math.round): EnergyAndMacros => {
  const of = (value: number | null) => value === null ? null : Math.round(value * part);
  return {energyKcal: values.energyKcal === null ? null : round(values.energyKcal * part), protein: of(values.protein),
    carbohydrates: of(values.carbohydrates), fat: of(values.fat)};
};

// A worked out number to the last calorie would look more exact than it is.
const toTens = (kcal: number) => Math.round(kcal / 10) * 10;

/**
 * @param {EnergyAndMacros} average what an average day has
 * @param {number} weekendExtraPercent how much more Saturday and Sunday get
 * @return {object} what a day has during the week and at the weekend, so that the week adds up to the same
 */
export const weekOf = (average: EnergyAndMacros, weekendExtraPercent: number): {weekday: EnergyAndMacros, weekend: EnergyAndMacros} => {
  if (weekendExtraPercent === 0) {
    return {weekday: average, weekend: average};
  }
  const part = weekdayPart(weekendExtraPercent);
  return {weekday: partOf(average, part, toTens), weekend: partOf(average, part * (1 + weekendExtraPercent / WHOLE_DAY), toTens)};
};

/**
 * @param {DatedDiaryTarget[]} targets every target, oldest first
 * @param {string} day the day (yyyy-MM-dd)
 * @return {StoredDiaryTarget | undefined} the one that counted then, for an average day
 */
export const averageTargetOn = (targets: DatedDiaryTarget[], day: string): StoredDiaryTarget | undefined =>
  targets.findLast(({validFrom}) => validFrom <= day);

/**
 * @param {DatedDiaryTarget[]} targets every target, oldest first
 * @param {string} day the day (yyyy-MM-dd)
 * @return {DiaryTarget | undefined} what that very day had, which may be more at a weekend
 */
export const targetOn = (targets: DatedDiaryTarget[], day: string): DiaryTarget | undefined => {
  const average = averageTargetOn(targets, day);
  if (!average) {
    return undefined;
  }
  const {weekday, weekend} = weekOf(average, average.weekendExtraPercent ?? 0);
  return {...(isWeekend(day) ? weekend : weekday), mealShares: average.mealShares};
};

/**
 * @param {DiaryTarget | undefined} target what a day has
 * @param {DiaryMeal} meal one of its meals
 * @param {DiaryMeal[]} meals the ones somebody eats
 * @return {EnergyAndMacros | undefined} what the meal gets of it; undefined where the day isn't divided or the meal gets nothing
 */
export const mealTargetOf = (target: DiaryTarget | undefined, meal: DiaryMeal, meals: DiaryMeal[]): EnergyAndMacros | undefined => {
  if (!target?.mealShares || target.energyKcal === null || !meals.includes(meal)) {
    return undefined;
  }
  const share = shareOf(sharedAmong(target.mealShares, meals), meal);
  return share === 0 ? undefined : partOf(target, share / WHOLE_DAY);
};

/** How a day's target falls on its meals and on the days of a week. */
export type TargetDivision = Required<Pick<StoredDiaryTarget, 'mealShares' | 'weekendExtraPercent'>>;

export const UNDIVIDED: TargetDivision = {mealShares: null, weekendExtraPercent: 0};

export const divisionOf = (target: StoredDiaryTarget | undefined): TargetDivision =>
  ({mealShares: target?.mealShares ?? null, weekendExtraPercent: target?.weekendExtraPercent ?? 0});

/**
 * @param {EnergyAndMacros} amounts what an average day has from now on
 * @param {TargetDivision} division how it was divided so far
 * @return {object} the new target, divided the same as far as its calories allow that
 */
export const dividedLike = (amounts: EnergyAndMacros, {mealShares, weekendExtraPercent}: TargetDivision): EnergyAndMacros & TargetDivision => {
  const {energyKcal, protein, carbohydrates, fat} = amounts;
  return {energyKcal, protein, carbohydrates, fat, mealShares,
    weekendExtraPercent: Math.min(weekendExtraPercent, mostWeekendExtra(energyKcal))};
};
