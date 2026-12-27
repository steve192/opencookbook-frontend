import {describe, expect, it} from 'vitest';
import {RecipeCollection, RecipeFilters} from '../api/types/collections';
import {Recipe} from '../api/types/recipes';
import {collectionIn, FAVOURITES_KEY, collectionsToFill, fillableByHand, selectCookbook, shownToFill} from './cookbook';
import {NO_FILTERS} from './recipeSearch';

const TODAY = '2026-12-27';
const HOME = 'home';

const recipe = (id: number, more: Partial<Recipe> = {}): Recipe => ({
  id, title: `Recipe ${id}`, neededIngredients: [], preparationSteps: [], images: [], servings: 2, mine: true, ...more});
const sams = (id: number, more: Partial<Recipe> = {}) =>
  recipe(id, {mine: false, ownerDisplayName: 'Sam', householdIds: [HOME], ...more});

const collection = (id: number, title: string, recipeIds: number[], more: Partial<RecipeCollection> = {}): RecipeCollection => ({
  id, title, recipeIds, onStartPage: true, rule: null, mine: true, ownerDisplayName: null, householdIds: [HOME],
  hiddenInHouseholdIds: [], ...more});
const samsCollection = (id: number, title: string, recipeIds: number[], more: Partial<RecipeCollection> = {}) =>
  collection(id, title, recipeIds, {mine: false, ownerDisplayName: 'Sam', hiddenInHouseholdIds: null, ...more});
const filling = (rule: Partial<RecipeFilters>) => ({rule: {...NO_FILTERS, ...rule}});

const cookbookOf = (recipes: Recipe[], collections: RecipeCollection[], householdId?: string) =>
  selectCookbook(recipes, [], collections, householdId, TODAY);
const ids = (recipes: {recipe: {id: number}}[]) => recipes.map(({recipe}) => recipe.id);
const contents = (shown: ReturnType<typeof cookbookOf>) =>
  shown.collections.map(({key, title, recipes}) => [title ?? key, ids(recipes)]);

describe('your own cookbook', () => {
  it('searches your recipes and those of others you picked, but counts only yours', () => {
    const shown = cookbookOf([recipe(1), sams(2), sams(3, {favourite: true}), sams(4)], [collection(7, 'Gäste', [1, 2])]);
    expect(ids(shown.recipes)).toEqual([1]);
    expect(ids(shown.searched)).toEqual([1, 2, 3]);
    expect(contents(shown)).toEqual([[FAVOURITES_KEY, [3]], ['Gäste', [1, 2]]]);
  });

  it('has only your collections, by name', () => {
    const shown = cookbookOf([recipe(1)], [collection(1, 'Öfter', []), collection(2, 'Pasta', []), collection(3, 'Asia', []),
      samsCollection(4, 'Brot', [])]);
    expect(shown.collections.slice(1).map(({title}) => title)).toEqual(['Asia', 'Öfter', 'Pasta']);
  });

  it('fills a collection by its rule, also from other collections', () => {
    const shown = cookbookOf([recipe(1, {totalTime: 20}), recipe(2, {totalTime: 90}), recipe(3, {totalTime: 20})], [
      collection(7, 'Gäste', [1, 2]), collection(8, 'Schnell für Gäste', [], filling({maxMinutes: 30, collectionIds: [7]}))]);
    expect(contents(shown)).toContainEqual(['Schnell für Gäste', [1]]);
  });
});

describe('the cookbook of a household', () => {
  it('has what the household shows and nothing else', () => {
    const shown = cookbookOf([recipe(1), recipe(2, {householdIds: [HOME]}), sams(3)], [
      collection(7, 'Gäste', [1, 2, 3]), collection(8, 'Diät', [2], {householdIds: []})], HOME);
    expect(ids(shown.recipes)).toEqual([2, 3]);
    expect(contents(shown)).toEqual([[FAVOURITES_KEY, []], ['Gäste', [2, 3]]]);
  });

  it('makes one of collections called the same, found under either', () => {
    const shown = cookbookOf([recipe(1, {householdIds: [HOME]}), sams(2), sams(3)], [
      collection(7, 'Gäste', [1, 2], {onStartPage: false}), samsCollection(8, 'gäste ', [2, 3])], HOME);
    expect(contents(shown)).toEqual([[FAVOURITES_KEY, []], ['Gäste', [1, 2, 3]]]);
    expect(shown.collections[1].onStartPage).toBe(true);
    expect(collectionIn(shown, '8')).toBe(collectionIn(shown, '7'));
    expect(collectionIn(shown, '9')).toBeUndefined();
  });
});

describe('the cookbook', () => {
  it('is worked out only when something in it changed, for both cookbooks side by side', () => {
    const recipes = [recipe(1), sams(2)];
    const collections = [collection(7, 'Gäste', [1])];
    const names: never[] = [];
    const own = selectCookbook(recipes, names, collections, undefined, TODAY);
    const home = selectCookbook(recipes, names, collections, HOME, TODAY);
    expect(selectCookbook(recipes, names, collections, undefined, TODAY)).toBe(own);
    expect(selectCookbook(recipes, names, collections, HOME, TODAY)).toBe(home);
    expect(selectCookbook([...recipes], names, collections, undefined, TODAY)).not.toBe(own);
  });

  it('lets recipes only into your own collections filled by hand', () => {
    expect(fillableByHand([collection(1, 'Pasta', []), collection(2, 'Schnell', [], filling({maxMinutes: 15})),
      samsCollection(3, 'Brot', []), collection(4, 'Asia', [])]).map(({title}) => title)).toEqual(['Asia', 'Pasta']);
    expect(fillableByHand()).toEqual([]);
  });
});

describe('putting recipes into a collection of a household', () => {
  const soups = samsCollection(8, 'Suppen', [2]);
  const target = (collections: RecipeCollection[]) =>
    shownToFill(collectionIn(cookbookOf([], collections, HOME), '8')!, collections);

  it('fills yours of that name, also one the household does not show', () => {
    expect(target([soups])).toMatchObject({ownId: undefined, title: 'Suppen', recipeIds: [], othersRecipeIds: [2]});
    expect(target([soups, collection(7, 'suppen', [1])])).toMatchObject({ownId: 7, recipeIds: [1], othersRecipeIds: [2]});
    expect(target([soups, collection(7, 'suppen', [1], {householdIds: []})])).toMatchObject({ownId: 7});
  });

  it('offers one that several others have under the same name once', () => {
    const {own, others} = collectionsToFill([soups, samsCollection(9, 'suppen', [3]), collection(7, 'Gäste', [1])]);
    expect(own).toMatchObject([{ownId: 7}]);
    expect(others).toMatchObject([{title: 'Suppen', ownId: undefined, othersRecipeIds: [2, 3]}]);
  });

  it('is not possible where it fills itself', () => {
    expect(target([samsCollection(8, 'Schnell', [], filling({maxMinutes: 15}))])).toBeUndefined();
  });
});
