import {api, KEEP_BRIEFLY_SECONDS} from '../api';
import {queryString} from '../queryString';
import {
  CookedIngredientChange, Cooking, CookingChange, EarlierDish, KitchenPot, NewDish, RecipeCooking,
} from '../types/diaryCooking';
import {RECIPE_CHANGED} from './recipes';

const dishUrl = (id: number) => `/diary/dishes/${id}`;

// What was changed is in the answer, so only what is made from it is fetched again.
const MADE_FROM_IT = [{type: 'DiaryDish', id: 'OPEN'}, {type: 'DiaryDish', id: 'WEIGHT'}] as const;

const diaryCookingApi = api.injectEndpoints({
  endpoints: (builder) => {
    const cookingChange = <Arg>(request: (arg: Arg) => {url: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown}) =>
      builder.mutation<Cooking, Arg>({
        query: request,
        onQueryStarted: (_arg, {dispatch, queryFulfilled}) => {
          queryFulfilled.then(({data}) => dispatch(diaryCookingApi.util.upsertQueryEntries(
              [{endpointName: 'getCooking', arg: data.id, value: data}])), () => undefined);
        },
        invalidatesTags: [...MADE_FROM_IT],
      });
    return {
      getRecipeCooking: builder.query<RecipeCooking, {recipeId: number, day: string}>({
        query: ({recipeId, day}) => ({url: `/diary/recipes/${recipeId}/cooking` + queryString({day})}),
        keepUnusedDataFor: 0,
        providesTags: [{type: 'DiaryDish', id: 'COOKING'}],
      }),
      getCooking: builder.query<Cooking, number>({
        query: (id) => ({url: dishUrl(id)}),
        providesTags: [{type: 'DiaryDish', id: 'COOKING'}],
      }),
      startCooking: cookingChange<NewDish>((body) => ({url: '/diary/dishes', method: 'POST', body})),
      changeCooking: cookingChange<{id: number, change: CookingChange}>(
          ({id, change}) => ({url: dishUrl(id), method: 'PUT', body: change})),
      changePot: cookingChange<{id: number, potId: number | null}>(
          ({id, potId}) => ({url: `${dishUrl(id)}/pot`, method: 'PUT', body: {potId}})),
      saveCookedIngredient: cookingChange<{dishId: number, id: string, change: CookedIngredientChange}>(
          ({dishId, id, change}) => ({url: `${dishUrl(dishId)}/ingredients/${id}`, method: 'PUT', body: change})),
      removeCookedIngredient: cookingChange<{dishId: number, id: string}>(
          ({dishId, id}) => ({url: `${dishUrl(dishId)}/ingredients/${id}`, method: 'DELETE'})),
      deleteCooking: builder.mutation<void, number>({
        query: (id) => ({url: dishUrl(id), method: 'DELETE'}),
        invalidatesTags: ['DiaryDish'],
      }),
      keepAsRecipe: builder.mutation<void, number>({
        query: (id) => ({url: `${dishUrl(id)}/recipe`, method: 'POST'}),
        invalidatesTags: [...RECIPE_CHANGED],
      }),
      getEarlierDishes: builder.query<EarlierDish[], {before: string, query: string}>({
        query: (search) => ({url: '/diary/dishes/earlier' + queryString(search)}),
        keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
        providesTags: [{type: 'DiaryDish', id: 'OPEN'}],
      }),
      getPots: builder.query<KitchenPot[], void>({
        query: () => ({url: '/diary/pots'}),
        providesTags: [{type: 'DiaryDish', id: 'POTS'}],
      }),
      addPot: builder.mutation<KitchenPot, Omit<KitchenPot, 'id'>>({
        query: (pot) => ({url: '/diary/pots', method: 'POST', body: pot}),
        invalidatesTags: [{type: 'DiaryDish', id: 'POTS'}],
      }),
      deletePot: builder.mutation<void, number>({
        query: (id) => ({url: `/diary/pots/${id}`, method: 'DELETE'}),
        invalidatesTags: ['DiaryDish'],
      }),
    };
  },
});

export const {
  useGetRecipeCookingQuery,
  useGetCookingQuery,
  useStartCookingMutation,
  useChangeCookingMutation,
  useChangePotMutation,
  useSaveCookedIngredientMutation,
  useRemoveCookedIngredientMutation,
  useDeleteCookingMutation,
  useKeepAsRecipeMutation,
  useGetEarlierDishesQuery,
  useGetPotsQuery,
  useAddPotMutation,
  useDeletePotMutation,
} = diaryCookingApi;
