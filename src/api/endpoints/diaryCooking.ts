import {api, KEEP_BRIEFLY_SECONDS} from '../api';
import {queryString} from '../queryString';
import {
  CookedIngredientChange, CookedDish, CookedDishChange, EarlierDish, KitchenPot, NewDish, RecipeDishes,
} from '../types/diaryCooking';
import {RECIPE_CHANGED} from './recipes';

const dishUrl = (id: number) => `/diary/dishes/${id}`;

// What was changed is in the answer, so only what is made from it is fetched again.
const MADE_FROM_IT = [{type: 'DiaryDish', id: 'OPEN'}, {type: 'DiaryDish', id: 'WEIGHT'}] as const;

const diaryCookingApi = api.injectEndpoints({
  endpoints: (builder) => {
    const dishMutation = <Arg>(request: (arg: Arg) => {url: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown}) =>
      builder.mutation<CookedDish, Arg>({
        query: request,
        onQueryStarted: (_arg, {dispatch, queryFulfilled}) => {
          queryFulfilled.then(({data}) => dispatch(diaryCookingApi.util.upsertQueryEntries(
              [{endpointName: 'getCookedDish', arg: data.id, value: data}])), () => undefined);
        },
        invalidatesTags: [...MADE_FROM_IT],
      });
    return {
      getRecipeDishes: builder.query<RecipeDishes, {recipeId: number, day: string}>({
        query: ({recipeId, day}) => ({url: `/diary/recipes/${recipeId}/cooking` + queryString({day})}),
        keepUnusedDataFor: 0,
        providesTags: [{type: 'DiaryDish', id: 'COOKING'}],
      }),
      getCookedDish: builder.query<CookedDish, number>({
        query: (id) => ({url: dishUrl(id)}),
        providesTags: [{type: 'DiaryDish', id: 'COOKING'}],
      }),
      startCooking: dishMutation<NewDish>((body) => ({url: '/diary/dishes', method: 'POST', body})),
      changeCookedDish: dishMutation<{id: number, change: CookedDishChange}>(
          ({id, change}) => ({url: dishUrl(id), method: 'PUT', body: change})),
      changePot: dishMutation<{id: number, potId: number | null}>(
          ({id, potId}) => ({url: `${dishUrl(id)}/pot`, method: 'PUT', body: {potId}})),
      saveCookedIngredient: dishMutation<{dishId: number, id: string, change: CookedIngredientChange}>(
          ({dishId, id, change}) => ({url: `${dishUrl(dishId)}/ingredients/${id}`, method: 'PUT', body: change})),
      removeCookedIngredient: dishMutation<{dishId: number, id: string}>(
          ({dishId, id}) => ({url: `${dishUrl(dishId)}/ingredients/${id}`, method: 'DELETE'})),
      deleteCookedDish: builder.mutation<void, number>({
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
  useGetRecipeDishesQuery,
  useGetCookedDishQuery,
  useStartCookingMutation,
  useChangeCookedDishMutation,
  useChangePotMutation,
  useSaveCookedIngredientMutation,
  useRemoveCookedIngredientMutation,
  useDeleteCookedDishMutation,
  useKeepAsRecipeMutation,
  useGetEarlierDishesQuery,
  useGetPotsQuery,
  useAddPotMutation,
  useDeletePotMutation,
} = diaryCookingApi;
