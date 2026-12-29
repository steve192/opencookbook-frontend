import {describe, expect, it} from 'vitest';
import {cookedLately, dishChange, dishServing, divisionKey, holdsTooMuch, isInDiary, plateNutrients,
  richnessOf, servingGrams, servingOf} from './dishes';
import {NO_NUTRIENTS} from './entries';
import {dish, entry, pot} from './testDiary';

describe('a plate', () => {
  it('has its share of the finished dish', () => {
    expect(plateNutrients([pot(2000, 1600, 'WEIGHED')], [400])?.energyKcal).toBe(500);
  });

  it('counts every pot by its own weight', () => {
    const pots = [pot(1500, 1000, 'WEIGHED'), pot(900, 700, 'PLAIN_FOOD')];
    expect(plateNutrients(pots, [200, 140])?.energyKcal).toBe(480);
    // Everything on one plate is the whole recipe.
    expect(plateNutrients(pots, [1000, 700])?.energyKcal).toBe(2400);
  });

  it('can not be told while a pot on it has no weight', () => {
    const pots = [pot(1500, null, null), pot(900, 700, 'PLAIN_FOOD')];
    expect(plateNutrients(pots, [200, 140])).toBeUndefined();
    expect(plateNutrients(pots, [0, 140])?.energyKcal).toBe(180);
  });

  it('has nothing to add while it is empty', () => {
    expect(plateNutrients([pot(2000, 1600, 'WEIGHED')], [0])).toBeUndefined();
  });

  it('can not hold more than a pot that was weighed', () => {
    expect(holdsTooMuch([pot(2000, 500, 'WEIGHED')], [[300], [250]])).toBe(true);
    expect(holdsTooMuch([pot(2000, 500, 'WEIGHED')], [[300], [200]])).toBe(false);
    expect(holdsTooMuch([pot(2000, 500, 'ESTIMATED')], [[600]])).toBe(false);
  });
});

describe('a dish', () => {
  it('is saved with measured weights only', () => {
    const change = dishChange(dish(pot(1500, 1000, 'WEIGHED'), pot(900, 700, 'PLAIN_FOOD', 5)), {});
    expect(change.pots).toEqual([{ingredientIds: [], grams: 1000}, {ingredientIds: [5], grams: null}]);
  });

  it('has servings of a known weight once every pot has one', () => {
    expect(servingGrams(dish(pot(1500, 1000, 'WEIGHED'), pot(900, 700, 'PLAIN_FOOD')))).toBe(425);
    expect(servingGrams(dish(pot(1500, null, null), pot(900, 700, 'PLAIN_FOOD')))).toBeUndefined();
  });

  it('is divided the same whichever pot or ingredient was named first', () => {
    expect(divisionKey([[3, 12], [5]])).toBe(divisionKey([[5], [12, 3]]));
    expect(divisionKey([[3], [5]])).not.toBe(divisionKey([[3, 5]]));
  });

  it('has the same serving however many pots it was cooked in', () => {
    expect(dishServing(dish(pot(1500, null, null), pot(900, null, null)))?.energyKcal).toBe(600);
  });

  it('is the one of that day, or leftovers of the days before', () => {
    expect(cookedLately('2026-12-26', '2026-12-28')).toBe('2026-12-26');
    expect(cookedLately('2026-12-20', '2026-12-28')).toBe('2026-12-28');
    expect(cookedLately('2026-12-29', '2026-12-28')).toBe('2026-12-28');
    expect(cookedLately(null, '2026-12-28')).toBe('2026-12-28');
  });

  it('is in the diary as the same planned meal, or as the same recipe without one', () => {
    const planned = [entry('soup', 1, {recipeId: 3, plannedMealId: 'noon'})];
    expect(isInDiary(planned, {recipeId: 3, plannedMealId: 'noon'})).toBe(true);
    expect(isInDiary(planned, {recipeId: 3, plannedMealId: 'evening'})).toBe(false);
    expect(isInDiary([entry('soup', 1, {recipeId: 3})], {recipeId: 3, plannedMealId: 'noon'})).toBe(true);
    expect(isInDiary([entry('soup', 1)], {recipeId: null, plannedMealId: null})).toBe(false);
  });

  it('is in the diary as the same dish, however often its recipe was cooked', () => {
    const cooked = [entry('soup', 1, {recipeId: 3, dishId: 7})];
    expect(isInDiary(cooked, {recipeId: 3, plannedMealId: null, dishId: 7})).toBe(true);
    expect(isInDiary(cooked, {recipeId: 3, plannedMealId: null, dishId: 8})).toBe(false);
    const planned = [entry('soup', 1, {recipeId: 3, plannedMealId: 'noon', dishId: 7})];
    expect(isInDiary(planned, {recipeId: 3, plannedMealId: 'noon', dishId: 8})).toBe(false);
  });
});

describe('a serving of a recipe', () => {
  const nutrition = {status: 'COMPLETE', basis: 'RECIPE', values: {...NO_NUTRIENTS, energyKcal: 800}} as never;

  it('is worked out from the whole recipe', () => {
    expect(servingOf({nutrition, servings: 4})?.energyKcal).toBe(200);
    expect(servingOf({nutrition: undefined, servings: 4})).toBeUndefined();
  });
});

describe('how rich a dish is', () => {
  it('is told by the calories of 100 g', () => {
    expect([1000, 2000, 3000].map((energyKcal) => richnessOf(dish(pot(energyKcal, 1000, 'ESTIMATED')))))
        .toEqual([{kcalPer100g: 100, richness: 'LIGHT'}, {kcalPer100g: 200, richness: 'NORMAL'}, {kcalPer100g: 300, richness: 'RICH'}]);
  });

  it('counts every pot, and is not known without all their weights', () => {
    expect(richnessOf(dish(pot(1000, 1000, 'WEIGHED'), pot(1000, 250, 'WEIGHED', 2)))?.kcalPer100g).toBe(160);
    expect(richnessOf(dish(pot(1000, 1000, 'WEIGHED'), pot(1000, null, null, 2)))).toBeUndefined();
    expect(richnessOf(dish(pot(0, 500, 'WEIGHED')))).toBeUndefined();
  });
});
