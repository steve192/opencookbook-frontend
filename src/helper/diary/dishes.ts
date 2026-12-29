import {DiaryEntry, Dish, DishChange, DishPot} from '../../api/types/diary';
import {Nutrients} from '../../api/types/nutrition';
import {Recipe} from '../../api/types/recipes';
import {scaleNutrients} from '../nutrition';
import {addDays} from './days';
import {sumOf} from './entries';

/** Servings are judged in quarters. */
export const SERVING_STEP = 0.25;

export const MOST_SERVINGS = 20;

export const MOST_POTS = 3;

/** What "a bit" and "a lot" are, in servings. */
export const A_BIT = 0.75;
export const A_LOT = 1.75;

export const total = (grams: number[]) => grams.reduce((sum, value) => sum + value, 0);

const MOST_TELLING_IDS = ['plannedMealId', 'dishId', 'recipeId'] as const;

/**
 * Told by the first id both have. Another dish is another one, also of the same planned meal.
 *
 * @param {DiaryEntry[]} entries what is in the diary on that day
 * @param {object} dish something to add
 * @return {boolean} whether it was added already
 */
export const isInDiary = (entries: DiaryEntry[], dish: Pick<DiaryEntry, 'plannedMealId' | 'recipeId'> & Partial<Pick<DiaryEntry, 'dishId'>>):
    boolean => entries.some((entry) => {
  if (entry.dishId != null && dish.dishId != null && entry.dishId !== dish.dishId) {
    return false;
  }
  const shared = MOST_TELLING_IDS.find((key) => entry[key] != null && dish[key] != null);
  return shared !== undefined && entry[shared] === dish[shared];
});

/**
 * @param {Recipe} recipe a recipe
 * @return {Nutrients | undefined} what one serving has, unless too little is known
 */
export const servingOf = ({nutrition, servings}: Pick<Recipe, 'nutrition' | 'servings'>): Nutrients | undefined => {
  if (!nutrition || nutrition.status === 'UNAVAILABLE') {
    return undefined;
  }
  return nutrition.basis === 'SERVING' ? nutrition.values : scaleNutrients(nutrition.values, 1 / Math.max(1, servings));
};

export const dishServing = (dish: Dish): Nutrients | undefined =>
  dish.quality === 'UNAVAILABLE' ? undefined : scaleNutrients(sumOf(dish.pots.map(({nutrients}) => nutrients)), 1 / dish.servings);

/**
 * @param {DishPot[]} pots the pots of a dish
 * @param {number[]} grams what is on the plate of each
 * @return {Nutrients | undefined} what the plate has; undefined for an empty one, or where the weight of one of its pots is not known
 */
export const plateNutrients = (pots: DishPot[], grams: number[]): Nutrients | undefined => {
  if (total(grams) === 0) {
    return undefined;
  }
  const parts = pots.map((pot, index) => {
    if (!grams[index]) {
      return sumOf([]);
    }
    return pot.grams ? scaleNutrients(pot.nutrients, grams[index] / pot.grams) : undefined;
  });
  return parts.every((part) => part !== undefined) ? sumOf(parts) : undefined;
};

// Whether a pot has to be weighed or estimated; one plain food does not.
export const needsWeight = (pot: DishPot): boolean => pot.source !== 'PLAIN_FOOD';

/**
 * @param {DishPot[]} pots the pots of a dish
 * @param {Array<number[]>} plates everybody's plate, in grams per pot
 * @return {boolean} whether the plates hold more than a pot that was weighed
 */
export const holdsTooMuch = (pots: DishPot[], plates: number[][]): boolean =>
  pots.some((pot, index) => pot.source === 'WEIGHED' && pot.grams !== null &&
    total(plates.map((plate) => plate[index] ?? 0)) > pot.grams);

/**
 * @param {Dish} dish a dish
 * @return {number | undefined} what a serving weighs in grams, as far as every pot's weight is known
 */
export const servingGrams = ({pots, servings}: Pick<Dish, 'pots' | 'servings'>): number | undefined =>
  pots.every(({grams}) => grams !== null) ? total(pots.map(({grams}) => grams ?? 0)) / servings : undefined;

export type Richness = 'LIGHT' | 'NORMAL' | 'RICH';

const LIGHT_BELOW_KCAL = 150;
const RICH_ABOVE_KCAL = 250;

/**
 * @param {Dish} dish a dish
 * @return {object | undefined} the calories of 100 g and whether that is much, as far as every pot's weight is known
 */
export const richnessOf = ({pots}: Pick<Dish, 'pots'>): {kcalPer100g: number, richness: Richness} | undefined => {
  const {energyKcal} = sumOf(pots.map(({nutrients}) => nutrients));
  const grams = pots.every((pot) => pot.grams !== null) ? total(pots.map((pot) => pot.grams ?? 0)) : 0;
  if (!energyKcal || grams === 0) {
    return undefined;
  }
  const kcalPer100g = Math.round(100 * energyKcal / grams);
  const notLight = kcalPer100g > RICH_ABOVE_KCAL ? 'RICH' : 'NORMAL';
  return {kcalPer100g, richness: kcalPer100g < LIGHT_BELOW_KCAL ? 'LIGHT' : notLight};
};

export const ownPotsOf = (dish: Dish): number[][] => dish.pots.slice(1).map(({ingredients}) => ingredients.map(({id}) => id));

// The same for every order in which the same pots can be named.
export const divisionKey = (ownPots: number[][]): string =>
  ownPots.map((pot) => [...pot].sort((one, other) => one - other))
      .sort(([one], [other]) => one - other)
      .map((pot) => pot.join()).join(';');

/**
 * @param {Dish} dish the dish as it is known
 * @param {object} changed the new weights, or its new division into pots
 * @return {DishChange} what to save, keeping only weights somebody measured
 */
export const dishChange = (dish: Dish, changed: {
  ownPots?: number[][],
  weighed?: (number | null)[],
}): DishChange => {
  const ownPots = changed.ownPots ?? ownPotsOf(dish);
  const weighed = changed.weighed ?? dish.pots.map(({grams, source}) => source === 'WEIGHED' ? grams : null);
  return {
    servings: dish.servings,
    pots: [[], ...ownPots].map((ingredientIds, index) => ({ingredientIds, grams: weighed[index] ?? null})),
  };
};

// The name of a pot: the dish for the first, for the others what is in them.
export const potName = (dish: Dish, index: number): string =>
  index === 0 ? dish.title : dish.pots[index].ingredients.map(({name}) => name).join(', ');

/** Eaten later than that, it was probably cooked again and nobody said so. */
const SAME_DISH_DAYS = 3;

/**
 * @param {string | null | undefined} lastCookedOn when the recipe was last cooked
 * @param {string} day when it is eaten
 * @return {string} the day it was cooked: that day, or a few days before for leftovers
 */
export const cookedLately = (lastCookedOn: string | null | undefined, day: string): string =>
  lastCookedOn && lastCookedOn <= day && lastCookedOn >= addDays(day, -SAME_DISH_DAYS) ? lastCookedOn : day;
