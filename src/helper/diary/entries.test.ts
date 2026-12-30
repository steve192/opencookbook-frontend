import {describe, expect, it} from 'vitest';
import {
  energyOf, foodEntry, hadAgain, isSavable, mealAt, NO_NUTRIENTS, sumOf, usualMeal, withAmount, withUnsent,
} from './entries';
import {entry} from './testDiary';

describe('diary entries', () => {
  it('show changes the server does not know yet, in their order', () => {
    const known = [entry('oats', 200), entry('banana', 100)];
    const changed = withUnsent(known, [
      {kind: 'SAVE', entry: entry('oats', 300)},
      {kind: 'DELETE', id: 'banana', day: '2026-12-28'},
      {kind: 'SAVE', entry: entry('tea', 5)},
    ]);
    expect(changed.map(({id}) => id)).toEqual(['oats', 'tea']);
    expect(energyOf(changed)).toBe(305);
  });

  it('are summed over what is known, without making up a zero', () => {
    const sum = sumOf([{...NO_NUTRIENTS, energyKcal: 100, fibre: 3}, {...NO_NUTRIENTS, energyKcal: 50}]);
    expect(sum).toEqual({...NO_NUTRIENTS, energyKcal: 150, fibre: 3});
  });

  it('scale with their amount', () => {
    expect(withAmount(entry('oats', 200), {amount: 150})).toMatchObject({amount: 150, nutrients: {energyKcal: 300, fat: null}});
  });

  it('forget their pieces once they are weighed', () => {
    const slices = entry('bread', 200, {amount: 200, count: 2, countedAs: 'SLICE'});
    expect(withAmount(slices, {amount: 300, count: 3, countedAs: 'SLICE'})).toMatchObject({amount: 300, count: 3, nutrients: {energyKcal: 300}});
    expect(withAmount(slices, {amount: 150})).toMatchObject({amount: 150, count: null, countedAs: null});
  });

  it('had again are no longer the planned meal of back then', () => {
    expect(hadAgain(entry('soup', 200, {plannedMealId: 'x', recipeId: 3}), '2026-12-29', 'DINNER'))
        .toMatchObject({day: '2026-12-29', meal: 'DINNER', plannedMealId: null, recipeId: 3});
  });

  it('had again keep the dish only without a recipe, which may have been cooked since', () => {
    expect(hadAgain(entry('soup', 200, {recipeId: 3, dishId: 5}), '2026-12-29', 'DINNER').dishId).toBeNull();
    expect(hadAgain(entry('soup', 200, {recipeId: null, dishId: 5}), '2026-12-29', 'DINNER').dishId).toBe(5);
  });

  it('of a product linked to a plain food name the product', () => {
    const food = {catalogueFoodId: 7, diaryFoodId: 9, barcode: '1', name: 'Milk', packageSize: null, unit: 'MILLILITRE' as const,
      nutrients: NO_NUTRIENTS, portions: [], origin: 'MINE' as const, picture: null};
    expect(foodEntry(food, {amount: 200}, NO_NUTRIENTS, '2026-12-28', 'SNACK')).toMatchObject({catalogueFoodId: null, diaryFoodId: 9});
    expect(foodEntry({...food, diaryFoodId: null}, {amount: 200}, NO_NUTRIENTS, '2026-12-28', 'SNACK'))
        .toMatchObject({catalogueFoodId: 7, diaryFoodId: null});
    expect(foodEntry(food, {amount: 200}, NO_NUTRIENTS, '2026-12-28', 'SNACK').openFoodFactsBarcode).toBeNull();
    expect(foodEntry({...food, catalogueFoodId: null, diaryFoodId: null, origin: 'OPEN_FOOD_FACTS'}, {amount: 200}, NO_NUTRIENTS, '2026-12-28', 'SNACK'))
        .toMatchObject({catalogueFoodId: null, diaryFoodId: null, openFoodFactsBarcode: '1'});
  });
});

describe('the meal of a time of day', () => {
  it.each([[8, 'BREAKFAST'], [11, 'LUNCH'], [15, 'SNACK'], [17, 'DINNER'], [23, 'DINNER']])(
      '%i o\'clock is %s', (hour, meal) => expect(mealAt(hour)).toBe(meal));
});

describe('an entry the server takes', () => {
  const having = (amount: number | null, energyKcal: number | null) => ({amount, nutrients: {...NO_NUTRIENTS, energyKcal}});

  it.each([[200, 300, true], [null, 300, true], [330, 0, true], [200, null, false], [0, 300, false], [100_001, 300, false],
    [200, 20_001, false]])('of %s with %s kcal: %s', (amount, energyKcal, taken) => {
    expect(isSavable(having(amount, energyKcal))).toBe(taken);
  });
});

describe('the meal something is probably eaten at', () => {
  it('is one somebody eats', () => {
    expect(usualMeal('2020-01-01', ['BREAKFAST', 'DINNER'])).toBe('DINNER');
    expect(usualMeal('2020-01-01', ['BREAKFAST', 'SNACK'])).toBe('SNACK');
  });
});
