import {TFunction} from 'i18next';
import {describe, expect, it} from 'vitest';
import {RecipeCollection} from '../api/types/collections';
import {Recipe} from '../api/types/recipes';
import {Cookbook, FAVOURITES_KEY, ShownCollection} from './cookbook';
import {collectionRows, listRowHasChanged, overviewRows, resultRows, timeAndOwner} from './recipeListRows';
import {NO_FILTERS, searchable, SearchableRecipe} from './recipeSearch';

const t = ((key: string, values?: object) => values ? `${key} ${JSON.stringify(values)}` : key) as unknown as TFunction;

const recipe = (id: number, more: Partial<Recipe> = {}): SearchableRecipe => searchable([
  {id, title: `Recipe ${id}`, neededIngredients: [], preparationSteps: [], images: [], servings: 1, ...more}], [])[0];

const shown = (key: string, more: Partial<ShownCollection> = {}): ShownCollection =>
  ({key, title: `Collection ${key}`, onStartPage: true, collections: [], recipes: [], ...more});

const cookbook = (recipes: SearchableRecipe[], collections: ShownCollection[]): Cookbook =>
  ({recipes, searched: recipes, collections, members: new Map()});

const FOLDED = {allCollections: false, canCreate: true};
const typesOf = (rows: {type: string}[]) => rows.map(({type}) => type);

describe('the start page of a cookbook', () => {
  it('has the search, then the collections, then the recipes', () => {
    const rows = overviewRows(t, cookbook([recipe(1), recipe(2)], [shown('a')]), FOLDED);
    expect(typesOf(rows)).toEqual(['search', 'heading', 'collection', 'heading', 'recipe', 'recipe']);
  });

  it('leaves out the recipes in a collection on the start page, but not those in one kept off it', () => {
    const [first, second, third] = [recipe(1), recipe(2), recipe(3)];
    const collections = [shown('a', {recipes: [first]}), shown('b', {recipes: [second], onStartPage: false})];
    for (const allCollections of [false, true]) {
      const rows = overviewRows(t, cookbook([first, second, third], collections), {...FOLDED, allCollections});
      expect(rows.slice(-3)).toMatchObject(
          [{title: 'screens.overview.moreRecipes {"count":2}'}, {type: 'recipe', id: 2}, {type: 'recipe', id: 3}]);
    }
  });

  it('still lists the recipes that are only in a collection that fills itself', () => {
    const recipes = [recipe(1), recipe(2)];
    const automatic = shown('a', {recipes, collections: [{rule: {...NO_FILTERS, longNotCooked: true}} as RecipeCollection]});
    const byHand = shown('b', {recipes: [recipes[0]]});
    expect(overviewRows(t, cookbook(recipes, [automatic, byHand]), FOLDED).slice(-2))
        .toMatchObject([{title: 'screens.overview.moreRecipes {"count":1}'}, {type: 'recipe', id: 2}]);
  });

  it('has no recipes below when every one is in a collection', () => {
    const recipes = [recipe(1)];
    expect(typesOf(overviewRows(t, cookbook(recipes, [shown('a', {recipes})]), FOLDED)))
        .toEqual(['search', 'heading', 'collection']);
  });

  it('shows a collection with its count and the first picture there is', () => {
    const recipes = [recipe(1), recipe(2, {images: [{uuid: 'pie'}]})];
    expect(overviewRows(t, cookbook(recipes, [shown('a', {recipes})]), FOLDED)[2])
        .toMatchObject({title: 'Collection a', recipeCount: 2, coverImageUuid: 'pie'});
  });

  it('names the favourites itself and marks what fills itself', () => {
    const rule = {rule: NO_FILTERS} as RecipeCollection;
    const rows = overviewRows(t, cookbook([], [
      shown(FAVOURITES_KEY, {title: undefined}), shown('a', {collections: [rule]}), shown('b')]), FOLDED);
    expect(rows.slice(2, 5)).toMatchObject(
        [{key: FAVOURITES_KEY, title: 'screens.collections.favourites'}, {icon: 'auto-fix'}, {icon: undefined}]);
  });

  it('folds more than two rows of collections, and those kept off the start page', () => {
    const many = [...'abcdefg'].map((key) => shown(key));
    expect(typesOf(overviewRows(t, cookbook([], many), FOLDED)).filter((type) => type === 'collection')).toHaveLength(6);

    const hidden = cookbook([], [shown('a'), shown('b', {onStartPage: false})]);
    expect(typesOf(overviewRows(t, hidden, FOLDED))).toEqual(['search', 'heading', 'collection', 'more']);
    expect(typesOf(overviewRows(t, hidden, {...FOLDED, allCollections: true})))
        .toEqual(['search', 'heading', 'collection', 'subheading', 'collection', 'more']);
  });

  it('says nothing of collections where there are none and none can be made', () => {
    expect(typesOf(overviewRows(t, cookbook([recipe(1)], []), {allCollections: false, canCreate: false})))
        .toEqual(['search', 'heading', 'recipe']);
  });
});

describe('a recipe', () => {
  it('says how long it takes and whose it is', () => {
    expect(timeAndOwner(t)(recipe(1, {totalTime: 90, ownerDisplayName: 'Sam'})))
        .toBe('1 h 30 min · screens.households.ownedBy {"name":"Sam"}');
    expect(timeAndOwner(t)(recipe(1))).toBeUndefined();
  });

  it('says when it was last cooked where that is why it is in the collection', () => {
    const longAgo = {rule: {...NO_FILTERS, longNotCooked: true}} as RecipeCollection;
    const rows = collectionRows(t, shown('a', {collections: [longAgo], recipes: [recipe(1)]}), '2026-12-27');
    expect(rows).toMatchObject([{type: 'recipe', detail: 'cooked.never'}]);
  });
});

describe('the results of a search', () => {
  it('lists names first, then what has it in the ingredients', () => {
    const rows = resultRows(t, {byName: [recipe(1)], byIngredient: [{recipe: recipe(2), ingredient: 'Kürbis'}]}, () => 'd');
    expect(rows).toMatchObject([
      {type: 'result', id: 1, detail: 'd'},
      {type: 'subheading'},
      {type: 'result', id: 2, detail: 'screens.search.withIngredient {"name":"Kürbis"}'},
    ]);
  });
});

describe('listRowHasChanged', () => {
  const row = {type: 'recipe', id: 1, title: 'Pie', favourite: false} as const;

  it('is true for anything a row shows', () => {
    expect(listRowHasChanged(row, {...row})).toBe(false);
    expect(listRowHasChanged(row, {...row, favourite: true})).toBe(true);
    expect(listRowHasChanged(row, {...row, coverImageUuid: 'a'})).toBe(true);
    expect(listRowHasChanged({...row, detail: '30 min'}, row)).toBe(true);
    expect(listRowHasChanged(row, {type: 'search'})).toBe(true);
  });
});
