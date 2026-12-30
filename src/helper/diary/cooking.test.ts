import {describe, expect, it} from 'vitest';
import {OpenDish} from '../../api/types/diary';
import {CookedIngredient, CookedProduct, CookedDish} from '../../api/types/diaryCooking';
import {
  addedIn, beingCooked, cookedAt, ingredientChange, isDifferent, missingOf, notCounted, scanSuggestions, withFood, withSizes, writtenInstead,
} from './cooking';
import {NO_NUTRIENTS} from './entries';
import {food} from './testDiary';

const LIGHT_MILK: CookedProduct = {id: 5, name: 'Coconut milk light', packageSize: 400, unit: 'MILLILITRE'};

const written = {index: 0, name: 'coconut milk', amount: 400, unit: 'ml'};

const milk: CookedIngredient = {
  id: 'a', name: 'coconut milk', amount: 400, unit: 'ml', note: '', leftOut: false, step: null, product: null,
  per100: {energyKcal: 200, unit: 'GRAM'}, energyKcal: 800, worthScanning: false,
  status: 'RESOLVED', warns: false, written,
};

const cooking = (...ingredients: CookedIngredient[]): CookedDish => ({
  id: 1, recipeId: 2, title: 'Curry', cookedOn: '2026-12-28', servings: 4, state: 'COOKING', remembered: false, potId: 3,
  nutrients: NO_NUTRIENTS, ingredients,
});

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
    expect(writtenInstead({...milk, product: LIGHT_MILK}, 'en')).toBeUndefined();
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

describe('what is not known', () => {
  it('is the food or its amount', () => {
    expect(missingOf(milk)).toBeUndefined();
    expect(missingOf({...milk, status: 'UNLINKED', warns: true})).toBe('FOOD');
    expect(missingOf({...milk, status: 'NO_AMOUNT', warns: true})).toBe('AMOUNT');
  });

  it('leaves a pinch of salt alone', () => {
    expect(missingOf({...milk, status: 'NO_AMOUNT'})).toBeUndefined();
  });

  it('is told for everything that went in', () => {
    const dish = cooking(milk, {...milk, name: 'my spice', status: 'UNLINKED', warns: true},
        {...milk, name: 'cream', status: 'UNLINKED', warns: true, leftOut: true});
    expect(notCounted(dish)).toEqual(['my spice']);
  });
});

describe('what is worth scanning', () => {
  it('is suggested by how much depends on it', () => {
    const scan = (name: string, energyKcal: number | null, changed: Partial<CookedIngredient> = {}) =>
      ({...milk, name, energyKcal, worthScanning: true, ...changed});
    const dish = cooking(milk, scan('yogurt', 95), scan('water', 0), scan('sausage', 600), scan('stock', 20), scan('bread', 300),
        scan('mystery', null), scan('cream', 900, {leftOut: true}));
    expect(scanSuggestions(dish)).toEqual(['sausage', 'bread', 'yogurt']);
  });
});

describe('using something else', () => {
  it('keeps amount and ingredient for a product', () => {
    expect(withFood(milk, food({diaryFoodId: 5, origin: 'MINE', catalogueFoodId: null, name: LIGHT_MILK.name, unit: 'MILLILITRE'}), 'ml', () => 'pack'))
        .toMatchObject({name: 'coconut milk', product: {id: 5}, amount: 400, unit: 'ml', per100: {energyKcal: 300, unit: 'MILLILITRE'}});
  });

  it('takes all of a package that says how much it holds', () => {
    expect(withFood({...milk, amount: 200}, food({diaryFoodId: 5, origin: 'EVERYBODY', packageSize: 330, unit: 'MILLILITRE'}), 'ml', () => 'pack'))
        .toMatchObject({name: 'coconut milk', amount: 1, unit: 'pack'});
  });

  it('names a product of Open Food Facts by its barcode', () => {
    const draft = withFood(milk, food({origin: 'OPEN_FOOD_FACTS', catalogueFoodId: null, barcode: '4012345678901'}), 'g', () => 'pack');
    expect(ingredientChange(draft, null)).toMatchObject({name: 'coconut milk', diaryFoodId: null, openFoodFactsBarcode: '4012345678901'});
  });

  it('takes over the name of another food', () => {
    expect(withFood({...milk, product: LIGHT_MILK}, food({}), 'g', () => 'pack'))
        .toMatchObject({name: 'Cream', product: null, amount: 400, unit: 'ml'});
  });

  it('starts something new without an amount', () => {
    expect(withFood(undefined, food({}), 'g', () => 'pack')).toMatchObject({name: 'Cream', amount: null, unit: 'g'});
  });

  it('counts one piece once its product has a size for that', () => {
    const word = () => 'slice';
    const sized = food({diaryFoodId: 9, origin: 'MINE', portion: {kind: 'SLICE', amount: 25}});
    expect(withSizes({...milk, product: LIGHT_MILK}, sized, word)).toMatchObject({name: 'coconut milk', amount: 1, unit: 'slice', product: {id: 9}});
    expect(withSizes({...milk, product: LIGHT_MILK}, {...sized, portion: {kind: 'WEIGHED', amount: null}}, word)).toMatchObject({amount: 400, unit: 'ml'});
  });

  it('is sent with the product\'s id', () => {
    expect(ingredientChange({...milk, product: LIGHT_MILK}, 2))
        .toEqual({name: 'coconut milk', amount: 400, unit: 'ml', diaryFoodId: 5, openFoodFactsBarcode: null, step: 2, leftOut: false});
  });
});


describe('going on with a dish', () => {
  const dish = (dishId: number, state: OpenDish['state']): OpenDish => ({
    dishId, state, recipeId: null, title: 'Soup', picture: null, plannedMealId: 'meal', cookedOn: '2026-12-28', servings: 2, plate: null,
  });
  const ofTheMeal = ({plannedMealId}: OpenDish) => plannedMealId === 'meal';

  it('leaves one alone that somebody ate from or keeps for later', () => {
    expect(beingCooked([dish(1, 'FINISHED'), dish(2, 'KEPT')], ofTheMeal)).toBeUndefined();
    expect(beingCooked([dish(1, 'FINISHED'), dish(3, 'COOKING')], ofTheMeal)).toBe(3);
  });
});
