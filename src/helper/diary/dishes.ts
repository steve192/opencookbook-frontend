import {DiaryEntry, Dish, DishChange, DishPot, OpenDish} from '../../api/types/diary';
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

/**
 * @param {DiaryEntry[]} entries what is in the diary on that day
 * @param {OpenDish} dish something to add
 * @return {boolean} whether it was added already
 */
export const isInDiary = (entries: DiaryEntry[], dish: Pick<OpenDish, 'plannedMealId' | 'recipeId'>): boolean =>
  entries.some(({plannedMealId, recipeId}) => plannedMealId !== null && dish.plannedMealId !== null ?
    plannedMealId === dish.plannedMealId :
    recipeId !== null && recipeId === dish.recipeId);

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

export const dishServing = (dish: Dish): Nutrients =>
  scaleNutrients(sumOf(dish.pots.map(({nutrients}) => nutrients)), 1 / dish.servings);

/**
 * @param {DishPot[]} pots the pots of a dish
 * @param {number[]} grams what is on the plate of each
 * @return {Nutrients | undefined} what the plate has; undefined where the weight of one of its pots is not known
 */
export const plateNutrients = (pots: DishPot[], grams: number[]): Nutrients | undefined => {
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
 * @param {Dish} dish the dish as it is known
 * @param {object} changed the new weights, or its new division into pots
 * @return {DishChange} what to save, keeping only weights somebody measured
 */
export const dishChange = (dish: Dish, changed: {
  ownPots?: number[][],
  weighed?: (number | null)[],
}): DishChange => {
  const ownPots = changed.ownPots ?? dish.pots.slice(1).map((pot) => pot.ingredients.map(({id}) => id));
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
