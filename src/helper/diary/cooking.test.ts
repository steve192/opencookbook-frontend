import {describe, expect, it} from 'vitest';
import {OpenDish} from '../../api/types/diary';
import {CookedIngredient, CookedProduct, CookedDish} from '../../api/types/diaryCooking';
import {
  addedIn, beingCooked, cookedAt, ingredientChange, isDifferent, missingOf, notCounted, scanSuggestions, UnitTexts, usedAmountLabel, withFood, withSizes, writtenInstead,
} from './cooking';
import {NO_NUTRIENTS} from './entries';
import {COUNT_UNITS, food} from './testDiary';
import {unitSymbol} from './useDiaryTexts';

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

const units = (word: string): UnitTexts => ({symbol: unitSymbol, pieceWord: () => word, countUnits: COUNT_UNITS});

describe('using something else', () => {
  it('keeps amount and ingredient for a product', () => {
    expect(withFood(milk, food({diaryFoodId: 5, origin: 'MINE', catalogueFoodId: null, name: LIGHT_MILK.name, unit: 'MILLILITRE'}), written, units('pack')))
        .toMatchObject({name: 'coconut milk', product: {id: 5}, amount: 400, unit: 'ml', per100: {energyKcal: 300, unit: 'MILLILITRE'}});
  });

  it('takes all of a package that says how much it holds', () => {
    expect(withFood({...milk, amount: 200}, food({diaryFoodId: 5, origin: 'EVERYBODY', packageSize: 330, unit: 'MILLILITRE'}), written, units('pack')))
        .toMatchObject({name: 'coconut milk', amount: 1, unit: 'pack'});
  });

  it('names a product of Open Food Facts by its barcode', () => {
    const draft = withFood(milk, food({origin: 'OPEN_FOOD_FACTS', catalogueFoodId: null, barcode: '4012345678901'}), written, units('pack'));
    expect(ingredientChange(draft, null)).toMatchObject({name: 'coconut milk', diaryFoodId: null, openFoodFactsBarcode: '4012345678901'});
  });

  it('takes over the name of another food', () => {
    expect(withFood({...milk, product: LIGHT_MILK}, food({}), written, units('pack')))
        .toMatchObject({name: 'Cream', product: null, amount: 400, unit: 'ml'});
  });

  it('leaves "salt" without an amount as it is', () => {
    expect(withFood({...milk, amount: null, unit: null}, food({diaryFoodId: 5, origin: 'MINE'}), written, units('pack')))
        .toMatchObject({amount: null, unit: null});
  });

  it('says how much went in, once somebody said it', () => {
    expect(usedAmountLabel({amount: 400, unit: 'g'}, 'de')).toBe('400 g');
    expect(usedAmountLabel({amount: null, unit: 'Prise'}, 'de')).toBe('Prise');
    expect(usedAmountLabel({amount: null, unit: 'g'}, 'de')).toBe('');
  });

  it('starts something new without an amount', () => {
    expect(withFood(undefined, food({}), undefined, units('pack'))).toMatchObject({name: 'Cream', amount: null, unit: 'g'});
  });

  it('counts one piece once its product has a size for that', () => {
    const sized = food({diaryFoodId: 9, origin: 'MINE', portion: {kind: 'SLICE', amount: 25}});
    expect(withSizes({...milk, product: LIGHT_MILK}, sized, written, units('slice'))).toMatchObject({name: 'coconut milk', amount: 1, unit: 'slice', product: {id: 9}});
    expect(withSizes({...milk, product: LIGHT_MILK}, {...sized, portion: {kind: 'WEIGHED', amount: null}}, written, units('slice'))).toMatchObject({amount: 400, unit: 'ml'});
    expect(withSizes({...milk, product: LIGHT_MILK, amount: 3, unit: 'slice'}, sized, written, units('slice'))).toMatchObject({amount: 3, unit: 'slice', product: {id: 9}});
  });

  describe('for a can', () => {
    const can = {...written, name: 'canned tomatoes', amount: 2, unit: 'Dosen', grams: 800};
    const tomatoes = {...milk, name: can.name, amount: 2, unit: 'Dosen', written: can};
    const fresh = food({diaryFoodId: 5, origin: 'MINE'});

    it('weighs what the recipe\'s cans hold where the food has none', () => {
      expect(withFood(tomatoes, fresh, can, units('pack'))).toMatchObject({name: can.name, amount: 800, unit: 'g'});
      expect(withFood({...tomatoes, amount: 1}, food({}), can, units('pack'))).toMatchObject({name: 'Cream', amount: 400, unit: 'g'});
    });

    it('asks how much where nobody knows, or the food is measured', () => {
      expect(withFood(tomatoes, fresh, {...can, grams: null}, units('pack'))).toMatchObject({amount: null, unit: 'g'});
      expect(withFood(tomatoes, {...fresh, unit: 'MILLILITRE'}, can, units('pack'))).toMatchObject({amount: null, unit: 'ml'});
    });

    it('stays one of a food that comes in cans', () => {
      expect(withFood(tomatoes, food({portions: [{unitKey: 'can', grams: 240}]}), can, units('pack'))).toMatchObject({amount: 2, unit: 'Dosen'});
    });

    it('is weighed again once the product loses its package', () => {
      expect(withSizes({...tomatoes, product: LIGHT_MILK, amount: 1, unit: 'pack'}, fresh, can, units('pack'))).toMatchObject({amount: 800, unit: 'g'});
    });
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
