import {describe, expect, it} from 'vitest';
import {RecipeFilters} from '../api/types/collections';
import {NutritionSummary} from '../api/types/nutrition';
import {Recipe} from '../api/types/recipes';
import {filtersFromAddress, meeting, mentions, NO_FILTERS, searchable, searchRecipes} from './recipeSearch';

const TODAY = '2026-12-27';

const recipe = (title: string, ingredients: string[] = [], more: Partial<Recipe> = {}): Recipe => ({
  id: title.length, title, preparationSteps: [], images: [], servings: 2,
  neededIngredients: ingredients.map((name, id) => ({ingredient: {id: id + 1, name}, amount: 1, unit: '', note: ''})),
  ...more,
});

const nutrition = (energyKcal: number, more: Partial<NutritionSummary> = {}) =>
  ({basis: 'SERVING', status: 'COMPLETE', values: {energyKcal}, ...more} as NutritionSummary);

const values = (carbohydrates: number, fat: number, protein: number) =>
  ({energyKcal: 400, carbohydrates, fat, protein} as NutritionSummary['values']);

const found = (recipes: Recipe[], typed: string) => {
  const {byName, byIngredient} = searchRecipes(searchable(recipes, []), typed);
  return {byName: byName.map((match) => match.recipe.title),
    byIngredient: byIngredient.map((match) => [match.recipe.recipe.title, match.ingredient])};
};

describe('searching', () => {
  it('finds names first, those starting with it before the others, then ingredients', () => {
    expect(found([
      recipe('Risotto', ['Reis', 'Hokkaidokürbis']), recipe('Ofenkürbis'), recipe('Kürbissuppe', ['Kürbis']), recipe('Pizza'),
    ], 'kurbis')).toEqual({byName: ['Kürbissuppe', 'Ofenkürbis'], byIngredient: [['Risotto', 'Hokkaidokürbis']]});
  });

  it('needs every word, in the name or in the ingredients', () => {
    const recipes = [recipe('Schnelle Suppe', ['Möhre', 'Lauch']), recipe('Suppe', ['Reis']), recipe('Suppe mit Möhren')];
    expect(found(recipes, 'suppe möhre'))
        .toEqual({byName: ['Suppe mit Möhren'], byIngredient: [['Schnelle Suppe', 'Möhre']]});
  });

  it('looks for a very short word only where a word starts', () => {
    expect(found([recipe('Milchreis', ['Reis']), recipe('Salat', ['Ei']), recipe('Senf-Eier')], 'ei'))
        .toEqual({byName: ['Senf-Eier'], byIngredient: [['Salat', 'Ei']]});
  });

  it('finds an ingredient by what else its food is called', () => {
    const recipes = searchable([recipe('Eintopf', ['Lauch', 'Karotten'])], [{ingredientIds: [2], names: ['Karotte', 'Möhre']}]);
    expect(searchRecipes(recipes, 'Möhre').byIngredient).toMatchObject([{ingredient: 'Karotten'}]);
  });

  it('tells whether a name has the words typed', () => {
    expect(mentions('Für Gäste', 'gaste')).toBe(true);
    expect(mentions('Für Gäste', 'ste')).toBe(false);
  });
});

describe('filtering', () => {
  const titles = (recipes: Recipe[], filters: Partial<RecipeFilters>, members = new Map<number, Set<number>>()) =>
    meeting(searchable(recipes, []), {...NO_FILTERS, ...filters}, members, TODAY).map((match) => match.recipe.title);

  it('keeps everything without filters', () => {
    expect(titles([recipe('A'), recipe('BB')], {})).toEqual(['A', 'BB']);
  });

  it('goes by the total time, else the preparation time, and leaves out what says neither', () => {
    const recipes = [recipe('A', [], {totalTime: 30, preparationTime: 60}), recipe('BB', [], {preparationTime: 20}),
      recipe('CCC', [], {totalTime: 45, preparationTime: 5}), recipe('DDDD')];
    expect(titles(recipes, {maxMinutes: 30})).toEqual(['A', 'BB']);
  });

  it('counts vegan as vegetarian, not the other way round', () => {
    const recipes = [recipe('A', [], {recipeType: 'VEGAN'}), recipe('BB', [], {recipeType: 'VEGETARIAN'}),
      recipe('CCC', [], {recipeType: 'MEAT'}), recipe('DDDD')];
    expect(titles(recipes, {diet: 'VEGETARIAN'})).toEqual(['A', 'BB']);
    expect(titles(recipes, {diet: 'VEGAN'})).toEqual(['A']);
  });

  it('keeps what was not cooked for three months, or never', () => {
    const recipes = [recipe('A'), recipe('BB', [], {lastCookedOn: '2026-09-26'}),
      recipe('CCC', [], {lastCookedOn: '2026-09-27'}), recipe('DDDD', [], {lastCookedOn: TODAY})];
    expect(titles(recipes, {longNotCooked: true})).toEqual(['A', 'BB']);
  });

  it('goes by nutrition per serving, and only by complete estimates', () => {
    const recipes = [recipe('A', [], {nutrition: nutrition(400)}), recipe('BB', [], {nutrition: nutrition(600)}),
      recipe('CCC', [], {nutrition: nutrition(100, {status: 'INCOMPLETE'})}),
      recipe('DDDD', [], {nutrition: nutrition(100, {basis: 'RECIPE'})}), recipe('EEEEE')];
    expect(titles(recipes, {maxCalories: 500})).toEqual(['A']);
  });

  it('knows the style of a recipe by its complete nutrition, however large a serving is', () => {
    const recipes = [recipe('A', [], {nutrition: nutrition(400, {basis: 'RECIPE', values: values(10, 20, 30)})}),
      recipe('BB', [], {nutrition: nutrition(400, {values: values(80, 5, 10)})}),
      recipe('CCC', [], {nutrition: nutrition(400, {status: 'INCOMPLETE', values: values(10, 20, 30)})}), recipe('DDDD')];
    expect(titles(recipes, {macroStyle: 'LOW_CARB'})).toEqual(['A']);
    expect(titles(recipes, {macroStyle: 'HIGH_PROTEIN'})).toEqual(['A']);
    expect(titles(recipes, {macroStyle: 'LOW_FAT'})).toEqual(['BB']);
  });

  it('keeps what is marked for one of the meals, and nothing unmarked', () => {
    const recipes = [recipe('A', [], {mealTypes: ['BREAKFAST']}), recipe('BB', [], {mealTypes: ['LUNCH', 'DINNER']}),
      recipe('CCC', [], {mealTypes: []}), recipe('DDDD'), recipe('EEEEE', [], {mealTypes: ['DESSERT']})];
    expect(titles(recipes, {mealTypes: ['BREAKFAST', 'DINNER']})).toEqual(['A', 'BB']);
  });

  it('takes any of the collections, or all of them', () => {
    const recipes = [recipe('A'), recipe('BB'), recipe('CCC')];
    const members = new Map([[7, new Set([1, 2])], [8, new Set([2])]]);
    expect(titles(recipes, {collectionIds: [7, 8]}, members)).toEqual(['A', 'BB']);
    expect(titles(recipes, {collectionIds: [7, 8], inEveryCollection: true}, members)).toEqual(['BB']);
    expect(titles(recipes, {collectionIds: [9]}, members)).toEqual([]);
  });

  it('needs everything at once', () => {
    const recipes = [recipe('A', ['Kürbis'], {favourite: true}), recipe('BB', ['Kürbis']), recipe('CCC', ['Reis'], {favourite: true})];
    expect(titles(recipes, {favourite: true, ingredients: ['kürbis']})).toEqual(['A']);
  });
});

describe('filters in an address', () => {
  it('are filled up, and left out when they are broken', () => {
    expect(filtersFromAddress('{"maxMinutes":30}')).toEqual({...NO_FILTERS, maxMinutes: 30});
    expect(filtersFromAddress('[object Object]')).toBeUndefined();
  });
});
