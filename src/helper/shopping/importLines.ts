import {Aisle} from '../../api/aisles';
import {PreviewLine, PreviewMeal, ShoppingItemSource} from '../../api/types/shopping';
import {groupBy, uniqueBy} from '../arrays';
import {formatAmount, servingFactor} from '../servings';
import {nameKey} from './names';
import {parseQuickAdd} from './quickAdd';
import {joinSpecs} from './specs';

/** One meal of the sheet as the person set it. */
export interface MealChoice {
  meal: PreviewMeal;
  included: boolean;
  servings: number;
  /** For a meal without a recipe: what to buy for it, as typed ("2 pizza doughs"). */
  typedItems: string[];
}

/** One line of the checklist: everything the included meals need of one food, in one kind of unit. */
export interface SheetLine {
  key: string;
  name: string;
  spec: string | null;
  /** OTHER for a typed line, which the server then places. */
  aisle: Aisle;
  icon: string | null;
  staple: boolean;
  sources: ShoppingItemSource[];
  /** What the meals' recipes say beside the food, for the sheet only. */
  recipeNotes: RecipeNote[];
}

/** "Ofenkartoffeln: festkochend" */
export interface RecipeNote {
  title: string;
  note: string;
}

interface Need {
  nameKey: string;
  name: string;
  mergeUnit: string;
  /** In mergeUnit, scaled; null when the recipe says no amount. */
  amount: number | null;
  unit: string;
  mergeFactor: number;
  typedSpec: string | null;
  line?: PreviewLine;
  /** The meal, without its part of the line, which depends on the line. */
  source: Omit<ShoppingItemSource, 'spec'>;
}

/** Metric units are shown in the larger one from a thousand up: 1.5 kg rather than 1500 g. */
const LARGER_UNITS: Record<string, string> = {g: 'kg', ml: 'l'};
const THOUSAND = 1000;

const needsOf = (choice: MealChoice, unitWords: ReadonlySet<string>): Need[] => {
  const source = {title: choice.meal.title, planDate: choice.meal.date, mealId: choice.meal.mealId};
  const factor = servingFactor(choice.meal.recipeServings, choice.servings);
  const fromRecipe = choice.meal.lines.map((line): Need => ({
    nameKey: line.nameKey,
    name: line.name,
    mergeUnit: line.mergeUnit,
    amount: line.amount === null ? null : line.amount * factor * line.mergeFactor,
    unit: (line.unit ?? '').trim(),
    mergeFactor: line.mergeFactor,
    typedSpec: null,
    line,
    source,
  }));
  const typed = choice.typedItems.map((item) => parseQuickAdd(item, unitWords)).filter((item) => item.name.length > 0)
      .map((item): Need => ({
        nameKey: nameKey(item.name), name: item.name, mergeUnit: '', amount: null, unit: '', mergeFactor: 1,
        typedSpec: item.spec, source,
      }));
  return [...fromRecipe, ...typed];
};

const amountSpec = (needs: Need[], locale: string): string | null => {
  const amounts = needs.filter((need) => need.amount !== null);
  if (amounts.length === 0) {
    return null;
  }
  const total = amounts.reduce((sum, need) => sum + (need.amount ?? 0), 0);
  const units = new Set(amounts.map((need) => nameKey(need.unit)));
  if (units.size === 1) {
    return `${formatAmount(total / amounts[0].mergeFactor, locale)} ${amounts[0].unit}`.trim();
  }
  const mergeUnit = amounts[0].mergeUnit;
  const larger = LARGER_UNITS[mergeUnit];
  return larger && total >= THOUSAND ?
    `${formatAmount(total / THOUSAND, locale)} ${larger}` :
    `${formatAmount(total, locale)} ${mergeUnit}`.trim();
};

const specOf = (needs: Need[], locale: string): string | null =>
  [amountSpec(needs, locale), ...needs.map((need) => need.typedSpec)]
      .reduce<string | null>((joined, spec) => joinSpecs(joined, spec), null);

// Each meal with its own part of the line, so removing the meal from the plan can take that part back.
const sourcesOf = (needs: Need[], locale: string): ShoppingItemSource[] =>
  [...groupBy(needs, (need) => need.source.mealId).values()]
      .map((mealNeeds) => ({...mealNeeds[0].source, spec: specOf(mealNeeds, locale)}));

const lineOf = (key: string, needs: Need[], locale: string): SheetLine => {
  const placed = needs.find((need) => need.line)?.line;
  return {
    key,
    name: needs[0].name,
    spec: specOf(needs, locale),
    aisle: placed?.aisle ?? 'OTHER',
    icon: placed?.icon ?? null,
    staple: needs.some((need) => need.line?.staple),
    sources: sourcesOf(needs, locale),
    recipeNotes: uniqueBy(
        needs.flatMap((need) => need.line?.note ? [{title: need.source.title, note: need.line.note}] : []),
        (recipeNote) => `${recipeNote.title}:${recipeNote.note}`),
  };
};

/**
 * What the included meals need, one line per food and kind of unit: 200 g and 0.3 kg flour are
 * one line, flour and a cup of flour are two. Lines without an amount join the food's first line.
 *
 * @param {MealChoice[]} choices every meal of the sheet
 * @param {string} locale how amounts are written
 * @param {Set} unitWords for reading what was typed for a meal without a recipe
 * @return {SheetLine[]} in the order the foods first appear
 */
export const sheetLines = (choices: MealChoice[], locale: string, unitWords: ReadonlySet<string>): SheetLine[] => {
  const allNeeds = choices.filter((choice) => choice.included).flatMap((choice) => needsOf(choice, unitWords));
  return [...groupBy(allNeeds, (need) => need.nameKey).entries()].flatMap(([food, needs]) => {
    const units = [...new Set(needs.filter((need) => need.amount !== null).map((need) => need.mergeUnit))];
    if (units.length <= 1) {
      return [lineOf(food, needs, locale)];
    }
    const [first, ...others] = units;
    const withoutAmount = needs.filter((need) => need.amount === null);
    return [
      lineOf(`${food}|${first}`, [...needs.filter((need) => need.mergeUnit === first && need.amount !== null),
        ...withoutAmount], locale),
      ...others.map((unit) => lineOf(`${food}|${unit}`,
          needs.filter((need) => need.mergeUnit === unit && need.amount !== null), locale)),
    ];
  });
};

/**
 * A line as Bring reads it.
 *
 * @param {SheetLine} line the line
 * @return {string} "500 g Mehl"
 */
export const bringLine = (line: SheetLine): string => `${line.spec ?? ''} ${line.name}`.trim();
