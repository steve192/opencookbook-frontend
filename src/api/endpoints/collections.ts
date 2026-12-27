import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import type {RootState} from '../../redux/store';
import {api} from '../api';
import {CollectionSettings, IngredientNames, RecipeCollection} from '../types/collections';
import {Recipe, RecipeGroup} from '../types/recipes';

// The groups of a server without collections; the app only shows them.
const fromGroups = (groups: RecipeGroup[], recipes: Recipe[]): RecipeCollection[] => groups.map(({id, title}) => ({
  id,
  title,
  onStartPage: true,
  rule: null,
  recipeIds: recipes.filter((recipe) => recipe.recipeGroups?.some((group) => group.id === id)).map((recipe) => recipe.id!),
  mine: false,
  ownerDisplayName: null,
  householdIds: [],
  hiddenInHouseholdIds: null,
}));

const collectionsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Yours and those your households show you.
    getCollections: builder.query<RecipeCollection[], void>({
      queryFn: async (_arg, {getState}, _extra, baseQuery) => {
        if (!selectServerAtMost(5)(getState() as RootState)) {
          const result = await baseQuery({url: '/recipe-collections'});
          return result.error ? {error: result.error} : {data: result.data as RecipeCollection[]};
        }
        const [groups, recipes] =
          await Promise.all([baseQuery({url: '/recipe-groups'}), baseQuery({url: '/recipes'})]);
        const error = groups.error ?? recipes.error;
        return error ? {error} : {data: fromGroups(groups.data as RecipeGroup[], recipes.data as Recipe[])};
      },
      providesTags: ['RecipeCollection'],
    }),
    createCollection: builder.mutation<{id: number}, CollectionSettings>({
      query: (settings) => ({url: '/recipe-collections', method: 'POST', body: settings}),
      // Shown at once, so that it can be opened before the listing has it.
      onQueryStarted: (settings, {dispatch, queryFulfilled}) => {
        queryFulfilled.then(({data: {id}}) => dispatch(
            collectionsApi.util.updateQueryData('getCollections', undefined, (collections) => {
              if (!collections.some((candidate) => candidate.id === id)) {
                collections.push({...settings, id, recipeIds: [], mine: true, ownerDisplayName: null, householdIds: []});
              }
            })), () => undefined);
      },
      invalidatesTags: ['RecipeCollection'],
    }),
    updateCollection: builder.mutation<void, {id: number, settings: CollectionSettings}>({
      query: ({id, settings}) => ({url: `/recipe-collections/${id}`, method: 'PUT', body: settings}),
      invalidatesTags: ['RecipeCollection'],
    }),
    changeCollectionRecipes: builder.mutation<void, {id: number, added: number[], removed: number[]}>({
      query: ({id, added, removed}) =>
        ({url: `/recipe-collections/${id}/recipes`, method: 'POST', body: {added, removed}}),
      // Shown at once and taken back should it fail, which is the caller's to report.
      onQueryStarted: ({id, added, removed}, {dispatch, queryFulfilled}) => {
        const patch = dispatch(collectionsApi.util.updateQueryData('getCollections', undefined, (collections) => {
          const collection = collections.find((candidate) => candidate.id === id);
          if (collection) {
            collection.recipeIds = [...new Set([...collection.recipeIds, ...added])]
                .filter((recipeId) => !removed.includes(recipeId));
          }
        }));
        queryFulfilled.catch(patch.undo);
      },
      invalidatesTags: ['RecipeCollection'],
    }),
    deleteCollection: builder.mutation<void, number>({
      query: (id) => ({url: `/recipe-collections/${id}`, method: 'DELETE'}),
      invalidatesTags: ['RecipeCollection'],
    }),
    // What else your ingredients are called, so that searching for one name finds the other.
    getOtherIngredientNames: builder.query<IngredientNames[], void>({
      queryFn: async (_arg, {getState}, _extra, baseQuery) => {
        if (selectServerAtMost(5)(getState() as RootState)) {
          return {data: []};
        }
        const result = await baseQuery({url: '/ingredients/other-names'});
        return result.error ? {error: result.error} : {data: result.data as IngredientNames[]};
      },
      providesTags: ['Ingredient'],
    }),
  }),
});

export const {
  useGetCollectionsQuery,
  useCreateCollectionMutation,
  useUpdateCollectionMutation,
  useChangeCollectionRecipesMutation,
  useDeleteCollectionMutation,
  useGetOtherIngredientNamesQuery,
} = collectionsApi;

export const collectionEndpoints = collectionsApi.endpoints;
