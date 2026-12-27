import {useGetCollectionsQuery, useGetOtherIngredientNamesQuery} from '../api/endpoints/collections';
import {useGetRecipesQuery} from '../api/endpoints/recipes';
import {IngredientNames, RecipeCollection} from '../api/types/collections';
import {Recipe} from '../api/types/recipes';
import {selectServerAtMost} from '../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../redux/hooks';
import {selectCookbook, selectSearchable} from './cookbook';
import {todayKey} from './weekplan';

const NO_COLLECTIONS: RecipeCollection[] = [];
const NO_NAMES: IngredientNames[] = [];
const NO_RECIPES: Recipe[] = [];

// Such a server has groups, which are shown as collections, and neither favourites nor what was cooked.
export const useServerWithoutCollections = () => useAppSelector(selectServerAtMost(5));

/**
 * Your own cookbook, or the one a household shows, with its collections.
 *
 * @param {string} [householdId] the household
 * @return {object} the cookbook once its recipes are there, and what a list needs to refresh it
 */
export const useCookbook = (householdId?: string) => {
  const recipes = useGetRecipesQuery();
  const collections = useGetCollectionsQuery();
  const {data: otherNames} = useGetOtherIngredientNamesQuery();
  return {
    cookbook: recipes.data && selectCookbook(recipes.data, otherNames ?? NO_NAMES, collections.data ?? NO_COLLECTIONS,
        householdId, todayKey()),
    collectionsKnown: collections.data !== undefined,
    error: recipes.error ?? collections.error,
    refreshing: recipes.isFetching || collections.isFetching,
    refetch: () => {
      void recipes.refetch();
      void collections.refetch();
    },
  };
};

/**
 * @return {SearchableRecipe[]} every recipe you can read, also those only your households show you
 */
export const useReadableRecipes = () => {
  const {data: recipes} = useGetRecipesQuery();
  const {data: otherNames} = useGetOtherIngredientNamesQuery();
  return selectSearchable(recipes ?? NO_RECIPES, otherNames ?? NO_NAMES);
};
