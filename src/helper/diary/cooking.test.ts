import {describe, expect, it} from 'vitest';
import {DiaryFood} from '../../api/types/diary';
import {CookedIngredient, CookedProduct, Cooking} from '../../api/types/diaryCooking';
import {
  addedIn, asWritten, calorieSourceOf, cookedAt, draftSourceOf, ingredientChange, isDifferent, sourcesOf, withFood, writtenInstead,
} from './cooking';
import {NO_NUTRIENTS} from './entries';

const LIGHT_MILK: CookedProduct = {id: 5, name: 'Coconut milk light', packageSize: 400, unit: 'MILLILITRE'};

const written = {index: 0, name: 'coconut milk', amount: 400, unit: 'ml'};

const milk: CookedIngredient = {
  id: 'a', name: 'coconut milk', amount: 400, unit: 'ml', note: '', leftOut: false, step: null, product: null,
  per100: {energyKcal: 200, unit: 'GRAM'}, status: 'RESOLVED', warns: false, written,
};

const cooking = (...ingredients: CookedIngredient[]): Cooking => ({
  id: 1, recipeId: 2, title: 'Curry', cookedOn: '2026-12-28', servings: 4, state: 'COOKING', remembered: false, potId: 3,
  nutrients: NO_NUTRIENTS, ingredients,
});

const food = (changed: Partial<DiaryFood>): DiaryFood => ({
  diaryFoodId: null, catalogueFoodId: 9, name: 'Cream', unit: 'GRAM', nutrients: {...NO_NUTRIENTS, energyKcal: 300},
  barcode: null, packageSize: null, ...changed,
} as DiaryFood);

describe('an ingredient that went in', () => {
  it('is the recipe\'s, however its scaled amount was rounded', () => {
    expect(isDifferent(milk)).toBe(false);
    expect(isDifferent({...milk, amount: 400.0001})).toBe(false);
    expect(isDifferent({...milk, unit: null, written: {...written, unit: ''}})).toBe(false);
  });

  it.each<[string, Partial<CookedIngredient>]>([
    ['another amount', {amount: 300}],
    ['no amount', {amount: null}],
    ['another unit', {unit: 'g'}],
    ['another food', {name: 'cream'}],
    ['a product', {product: LIGHT_MILK}],
    ['nothing of it', {leftOut: true}],
    ['nothing the recipe knows', {written: null}],
  ])('is different with %s', (_what, changed) => {
    expect(isDifferent({...milk, ...changed})).toBe(true);
  });

  it('tells only what the recipe says differently', () => {
    expect(writtenInstead(milk, 'en')).toBeUndefined();
    expect(writtenInstead({...milk, amount: 300}, 'en')).toBe('400 ml');
    expect(writtenInstead({...milk, product: LIGHT_MILK}, 'en')).toBe('coconut milk');
    expect(writtenInstead({...milk, name: 'cream', amount: 200}, 'en')).toBe('400 ml coconut milk');
    expect(writtenInstead({...milk, written: null}, 'en')).toBeUndefined();
  });

  it('is found by its place in the recipe or the step it was added in', () => {
    const extra = {...milk, id: 'b', step: 1, written: null};
    const dish = cooking(milk, extra);
    expect(cookedAt(dish, [0, 7])).toEqual([milk]);
    expect(addedIn(dish, 1)).toEqual([extra]);
    expect(addedIn(dish, 0)).toEqual([]);
  });
});

describe('where calories come from', () => {
  it('tells a product, an average and what is missing apart', () => {
    expect(calorieSourceOf({...milk, product: LIGHT_MILK})).toBe('PRODUCT');
    expect(calorieSourceOf(milk)).toBe('AVERAGE');
    expect(calorieSourceOf({...milk, status: 'UNLINKED', warns: true})).toBe('UNKNOWN_FOOD');
    expect(calorieSourceOf({...milk, status: 'NO_AMOUNT', warns: true})).toBe('UNKNOWN_AMOUNT');
  });

  it('leaves a pinch of salt alone', () => {
    expect(calorieSourceOf({...milk, status: 'NO_AMOUNT'})).toBeUndefined();
  });

  it('is counted over everything that went in', () => {
    const dish = cooking(milk, {...milk, product: LIGHT_MILK},
        {...milk, name: 'my spice', status: 'UNLINKED', warns: true}, {...milk, leftOut: true, status: null});
    expect(sourcesOf(dish)).toEqual({products: 1, averages: 1, missing: ['my spice']});
  });
});

describe('using something else', () => {
  it('keeps amount and ingredient for a product', () => {
    expect(withFood(milk, food({diaryFoodId: 5, catalogueFoodId: null, name: LIGHT_MILK.name, unit: 'MILLILITRE'}), 'ml'))
        .toMatchObject({name: 'coconut milk', product: {id: 5}, amount: 400, unit: 'ml', per100: {energyKcal: 300, unit: 'MILLILITRE'}});
  });

  it('takes over the name of another food', () => {
    expect(withFood({...milk, product: LIGHT_MILK}, food({}), 'g'))
        .toMatchObject({name: 'Cream', product: null, amount: 400, unit: 'ml'});
  });

  it('starts something new without an amount', () => {
    expect(withFood(undefined, food({}), 'g')).toMatchObject({name: 'Cream', amount: null, unit: 'g'});
  });

  it('tells where its calories will come from before it is saved', () => {
    expect(draftSourceOf(withFood(undefined, food({diaryFoodId: 5}), 'g'))).toBe('PRODUCT');
    expect(draftSourceOf(withFood(undefined, food({}), 'g'))).toBe('AVERAGE');
    expect(draftSourceOf({name: 'my spice', product: null, per100: null, amount: 1, unit: null})).toBe('UNKNOWN_FOOD');
    expect(draftSourceOf(asWritten(written))).toBeUndefined();
  });

  it('is sent with the product\'s id', () => {
    expect(ingredientChange({...milk, product: LIGHT_MILK}, 2))
        .toEqual({name: 'coconut milk', amount: 400, unit: 'ml', diaryFoodId: 5, step: 2, leftOut: false});
  });
});

