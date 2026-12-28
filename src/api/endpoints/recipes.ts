import {createSelector, ThunkDispatch, UnknownAction} from '@reduxjs/toolkit';
import type {RootState} from '../../redux/store';
import {api, KEEP_BRIEFLY_SECONDS} from '../api';
import {TRANSFER_TIMEOUT_MILLIS} from '../client';
import {isInCookbook, recipeInListing} from '../recipeSelection';
import {imageForm, uploadRequest} from '../upload';
import {RecipeSuggestionRequest, RecipeSuggestions} from '../types/planning';
import {
  Ingredient, IngredientUse, Recipe, RecipeDeletionImpact, RecipeDiet, RecipeImport, RecipeWrite,
} from '../types/recipes';
import {CookedDay} from '../types/cooking';

// What a changed recipe shows up in besides the listing.
export const RECIPE_CHANGED = ['Recipe', 'Nutrition', 'Ingredient', 'Weekplan', 'DiaryDish'] as const;

const recipesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Every recipe the account can read: its own and those its households show.
    getRecipes: builder.query<Recipe[], void>({
      query: () => ({url: '/recipes'}),
      providesTags: ['Recipe'],
    }),
    createRecipe: builder.mutation<Recipe, RecipeWrite>({
      query: (recipe) => ({url: '/recipes', method: 'POST', body: recipe}),
      invalidatesTags: [...RECIPE_CHANGED],
    }),
    updateRecipe: builder.mutation<Recipe, RecipeWrite>({
      query: (recipe) => ({url: `/recipes/${recipe.id}`, method: 'PUT', body: recipe}),
      invalidatesTags: [...RECIPE_CHANGED],
    }),
    saveRecipeNote: builder.mutation<void, {recipeId: number, note: string}>({
      query: ({recipeId, note}) => ({url: `/recipes/${recipeId}/note`, method: 'PUT', body: {note}}),
      // A note shows up nowhere but on its recipe, so the cookbook is not fetched again for it.
      // A failure is the caller's to report.
      onQueryStarted: ({recipeId, note}, mutation) => {
        mutation.queryFulfilled.then(() => mutation.dispatch(updateRecipeInListing(recipeId, {note})), () => undefined);
        void refetchIfOverlapped(mutation);
      },
    }),
    setFavourite: builder.mutation<void, {recipeId: number, favourite: boolean}>({
      query: ({recipeId, favourite}) => ({url: `/recipes/${recipeId}/favourite`, method: favourite ? 'PUT' : 'DELETE'}),
      // Shown at once and taken back should it fail, which is the caller's to report.
      onQueryStarted: ({recipeId, favourite}, mutation) => {
        mutation.dispatch(updateRecipeInListing(recipeId, {favourite}));
        mutation.queryFulfilled.catch(() => mutation.dispatch(updateRecipeInListing(recipeId, {favourite: !favourite})));
        void refetchIfOverlapped(mutation);
      },
    }),
    // The listing already shows it: the answer may have been given long before it could be sent.
    setCooked: builder.mutation<void, CookedDay>({
      query: ({recipeId, day, cooked}) =>
        ({url: `/recipes/${recipeId}/cooked/${day}`, method: cooked ? 'PUT' : 'DELETE'}),
      onQueryStarted: (_day, mutation) => refetchIfOverlapped(mutation),
      invalidatesTags: ['DiaryDish'],
    }),
    deleteRecipe: builder.mutation<void, number>({
      query: (recipeId) => ({url: `/recipes/${recipeId}`, method: 'DELETE'}),
      invalidatesTags: [...RECIPE_CHANGED, 'RecipeCollection'],
    }),
    // Reads a recipe from a link or from text; the server decides which it is.
    importRecipe: builder.mutation<RecipeImport, string>({
      query: (input) => ({url: '/recipes/import', method: 'POST', body: {input}, timeout: TRANSFER_TIMEOUT_MILLIS}),
      invalidatesTags: (result) => result?.saved ? [...RECIPE_CHANGED] : [],
    }),
    // Copies a recipe somebody else owns into your own cookbook.
    saveRecipeCopy: builder.mutation<Recipe, number>({
      query: (recipeId) => ({url: `/recipes/${recipeId}/import`, method: 'POST', body: {}}),
      invalidatesTags: [...RECIPE_CHANGED],
    }),
    getRecipeDeletionImpact: builder.query<RecipeDeletionImpact, number>({
      query: (recipeId) => ({url: `/recipes/${recipeId}/impact`}),
      keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
    }),
    getAvailableImportHosts: builder.query<string[], void>({
      query: () => ({url: '/recipes/import/available-hosts'}),
    }),
    // The diet these ingredients would give a recipe; nothing is stored.
    previewDiet: builder.mutation<RecipeDiet | null, string[]>({
      query: (ingredientNames) => ({url: '/recipes/diet-preview', method: 'POST', body: {ingredientNames}}),
      transformResponse: (response: {diet?: RecipeDiet | null}) => response.diet ?? null,
    }),
    // Reads each line as an import does; null where a line names no ingredient. Nothing is stored.
    readIngredientLines: builder.mutation<(IngredientUse | null)[], string[]>({
      query: (lines) => ({url: '/recipes/ingredient-lines', method: 'POST', body: {lines}}),
      transformResponse: (response: {ingredients: (IngredientUse | null)[]}) => response.ingredients,
    }),
    suggestRecipes: builder.mutation<RecipeSuggestions, RecipeSuggestionRequest>({
      query: (request) => ({url: '/recipes/suggestions', method: 'POST', body: request}),
    }),
    getIngredients: builder.query<Ingredient[], void>({
      query: () => ({url: '/ingredients'}),
      providesTags: ['Ingredient'],
    }),
    // Resolves to the uuid the recipe refers to the image by.
    uploadImage: builder.mutation<string, string>({
      queryFn: async (uri, _api, _extra, baseQuery) => {
        const result = await baseQuery(uploadRequest('/recipes-images', await imageForm('image', uri)));
        return result.error ? {error: result.error} : {data: (result.data as {uuid: string}).uuid};
      },
    }),
  }),
});

interface ListingChange {
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>;
  getState: () => unknown;
  queryFulfilled: Promise<unknown>;
}

// A listing fetched while a recipe was being changed may still say what was before.
const refetchIfOverlapped = async ({dispatch, getState, queryFulfilled}: ListingChange) => {
  const listing = () => recipesApi.endpoints.getRecipes.select()(getState() as RootState);
  const before = listing();
  await queryFulfilled.catch(() => undefined);
  if (before.status === 'pending' || listing().startedTimeStamp !== before.startedTimeStamp) {
    dispatch(recipesApi.util.invalidateTags(['Recipe']));
  }
};

/**
 * Changes what the cached listing says about one recipe, without fetching the cookbook again.
 *
 * @param {number} recipeId which recipe
 * @param {object} change its new values
 * @return {Function} the thunk
 */
export const updateRecipeInListing = (recipeId: number, change: Pick<Recipe, 'note' | 'favourite' | 'lastCookedOn'>) =>
  recipesApi.util.updateQueryData('getRecipes', undefined, (recipes) => {
    const recipe = recipes.find((candidate) => candidate.id === recipeId);
    if (recipe) {
      Object.assign(recipe, change);
    }
  });

export const {
  useGetRecipesQuery,
  useCreateRecipeMutation,
  useUpdateRecipeMutation,
  useSaveRecipeNoteMutation,
  useSetFavouriteMutation,
  useDeleteRecipeMutation,
  useImportRecipeMutation,
  useSaveRecipeCopyMutation,
  useLazyGetRecipeDeletionImpactQuery,
  useGetAvailableImportHostsQuery,
  usePreviewDietMutation,
  useReadIngredientLinesMutation,
  useSuggestRecipesMutation,
  useGetIngredientsQuery,
  useUploadImageMutation,
} = recipesApi;

export const recipeEndpoints = recipesApi.endpoints;

const selectCookbookRecipes = createSelector(
    [(recipes: Recipe[] | undefined) => recipes, (_recipes: Recipe[] | undefined, householdId?: string) => householdId],
    (recipes, householdId) =>
      recipes?.filter((recipe) => isInCookbook(recipe, householdId)));

// Your own cookbook, or the one a household shows.
export const useCookbookRecipes = (householdId?: string) =>
  useGetRecipesQuery(undefined,
      {selectFromResult: (result) => ({...result, data: selectCookbookRecipes(result.data, householdId)})});

export const useOwnRecipes = () => useCookbookRecipes();

// Every readable recipe is in the listing, so a recipe is found there or not at all.
export const useRecipe = (recipeId: number | null) =>
  useGetRecipesQuery(undefined, {selectFromResult: (result) => {
    const {recipe, notFound} = recipeInListing(result.data, result.isFetching, recipeId);
    return {...result, data: recipe, notFound};
  }});
