import type {AppDispatch} from '../../redux/store';
import {weekKeyOf} from '../../helper/weekplan';
import {withEntry, withoutEntry} from '../../helper/diary/entries';
import {addDays} from '../../helper/diary/days';
import {api, KEEP_BRIEFLY_SECONDS} from '../api';
import {queryString} from '../queryString';
import {
  DatedDiaryTarget, DiaryDays, DiaryEntry, FoodOrProduct, ProductDraft, ProductSizes, DiaryFoodSearch, DiaryHabit, DiaryStatistics, Dish,
  DishChange, OpenDish, ScannedProduct, ServedPlates,
} from '../types/diary';

/** Something tracked while it was cooked, or else a recipe on the day it was cooked. */
export type DishRef = {dishId: number} | {recipeId: number, cookedOn: string};

const weightUrl = (dish: DishRef) =>
  'dishId' in dish ? `/diary/dishes/${dish.dishId}/weight` : `/diary/recipes/${dish.recipeId}/dishes/${dish.cookedOn}`;

const platesUrl = (dish: DishRef) => 'dishId' in dish ? `/diary/dishes/${dish.dishId}/plates` : `${weightUrl(dish)}/plates`;

// What an entry shows up in besides its week.
const ENTRIES_CHANGED = [{type: 'Diary', id: 'OFTEN'}, {type: 'Diary', id: 'STATISTICS'}, 'DiaryDish'] as const;

const changeWeek = (day: string, change: (entries: DiaryEntry[]) => DiaryEntry[]) =>
  diaryApi.util.updateQueryData('getDiaryWeek', weekKeyOf(day), (week) => ({...week, entries: change(week.entries)}));

const diaryApi = api.injectEndpoints({
  endpoints: (builder) => {
    // The changed week shows it at once and is fetched again, as one on its way may not have it yet.
    const entryChange = <Arg extends {id: string, day: string}, Result>(
      request: (arg: Arg) => {url: string, method: 'PUT' | 'DELETE', body?: unknown},
      change: (entries: DiaryEntry[], arg: Arg, result: Result) => DiaryEntry[]) =>
        builder.mutation<Result, Arg>({
          query: request,
          onQueryStarted: (arg, {dispatch, queryFulfilled}) => {
            queryFulfilled.then(({data}) => dispatch(changeWeek(arg.day, (entries) => change(entries, arg, data))),
                () => undefined);
          },
          invalidatesTags: (_result, _error, {day}) => [{type: 'Diary', id: weekKeyOf(day)}, ...ENTRIES_CHANGED],
        });
    // The pages of a barcode show what was saved at once.
    const showSaved = (product: FoodOrProduct, dispatch: AppDispatch) => {
      if (product.barcode !== null) {
        void dispatch(diaryApi.util.upsertQueryData('getDiaryProduct', product.barcode, product));
        dispatch(diaryApi.util.updateQueryData('getScannedProduct', product.barcode, (scanned) => ({...scanned, own: product})));
      }
    };
    return {
      // The week that starts on this Monday, and every target there ever was.
      getDiaryWeek: builder.query<DiaryDays, string>({
        query: (weekKey) => ({url: '/diary/days' + queryString({from: weekKey, to: addDays(weekKey, 6)})}),
        providesTags: (_result, _error, weekKey) => [{type: 'Diary', id: weekKey}],
      }),
      saveDiaryEntry: entryChange<DiaryEntry, DiaryEntry>(
          ({id, picture: _picture, ...entry}) => ({url: `/diary/entries/${id}`, method: 'PUT', body: entry}),
          (entries, _entry, saved) => withEntry(entries, saved)),
      deleteDiaryEntry: entryChange<Pick<DiaryEntry, 'id' | 'day'>, void>(
          ({id}) => ({url: `/diary/entries/${id}`, method: 'DELETE'}),
          (entries, {id}) => withoutEntry(entries, id)),
      getOften: builder.query<DiaryHabit[], string>({
        query: (today) => ({url: '/diary/often' + queryString({today})}),
        providesTags: [{type: 'Diary', id: 'OFTEN'}],
      }),
      setDiaryTarget: builder.mutation<DatedDiaryTarget, DatedDiaryTarget>({
        query: (target) => ({url: '/diary/targets/current', method: 'PUT', body: target}),
        invalidatesTags: ['Diary'],
      }),
      getDiaryStatistics: builder.query<DiaryStatistics, {from: string, to: string}>({
        query: (period) => ({url: '/diary/statistics' + queryString(period)}),
        providesTags: [{type: 'Diary', id: 'STATISTICS'}],
      }),
      // A mutation, as the file is wanted once and not kept.
      exportDiary: builder.mutation<string, void>({
        query: () => ({url: '/diary/export'}),
      }),
      deleteDiary: builder.mutation<void, void>({
        query: () => ({url: '/diary', method: 'DELETE'}),
        invalidatesTags: ['Diary', 'DiaryDish'],
      }),
      // What there is to add on a day.
      getOpenDishes: builder.query<OpenDish[], string>({
        query: (day) => ({url: '/diary/dishes' + queryString({day})}),
        providesTags: [{type: 'DiaryDish', id: 'OPEN'}],
      }),
      getDish: builder.query<Dish, DishRef>({
        query: (dish) => ({url: weightUrl(dish)}),
        providesTags: [{type: 'DiaryDish', id: 'WEIGHT'}],
      }),
      saveDish: builder.mutation<Dish, {dish: DishRef, change: DishChange}>({
        query: ({dish, change}) => ({url: weightUrl(dish), method: 'PUT', body: change}),
        onQueryStarted: ({dish}, {dispatch, queryFulfilled}) => {
          queryFulfilled.then(({data}) => dispatch(diaryApi.util.upsertQueryData('getDish', dish, data)), () => undefined);
        },
        invalidatesTags: ['DiaryDish'],
      }),
      servePlates: builder.mutation<void, {dish: DishRef, served: ServedPlates}>({
        query: ({dish, served}) => ({url: platesUrl(dish), method: 'PUT', body: served}),
        invalidatesTags: ['DiaryDish'],
      }),
      searchDiaryFoods: builder.query<DiaryFoodSearch, string>({
        query: (query) => ({url: '/diary/foods' + queryString({query})}),
        keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
        providesTags: ['DiaryProduct'],
      }),
      getDiaryBrands: builder.query<string[], string>({
        query: (query) => ({url: '/diary/foods/brands' + queryString({query})}),
        keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
        providesTags: ['DiaryProduct'],
      }),
      getMyDiaryProducts: builder.query<FoodOrProduct[], void>({
        query: () => ({url: '/diary/foods/mine'}),
        providesTags: ['DiaryProduct'],
      }),
      // Kept, so a product scanned once is known offline.
      getDiaryProduct: builder.query<FoodOrProduct, string>({
        query: (barcode) => ({url: `/diary/foods/barcode/${barcode}`}),
        providesTags: ['DiaryProduct'],
      }),
      // Both sources of a barcode. Kept, for the same reason.
      getScannedProduct: builder.query<ScannedProduct, string>({
        query: (barcode) => ({url: `/diary/foods/scan/${barcode}`}),
        providesTags: ['DiaryProduct'],
      }),
      // A new one, or your own version of a known one.
      saveDiaryProduct: builder.mutation<FoodOrProduct, {barcode: string, draft: ProductDraft}>({
        query: ({barcode, draft}) => ({url: `/diary/foods/barcode/${barcode}`, method: 'PUT', body: draft}),
        onQueryStarted: (_arg, {dispatch, queryFulfilled}) => {
          queryFulfilled.then(({data}) => showSaved(data, dispatch), () => undefined);
        },
        invalidatesTags: ['DiaryProduct'],
      }),
      getDiaryProductById: builder.query<FoodOrProduct, number>({
        query: (id) => ({url: `/diary/foods/${id}`}),
        keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
        providesTags: ['DiaryProduct'],
      }),
      // The answer may be your own version of a product everybody sees. Dishes count by its pieces, too.
      setProductSizes: builder.mutation<FoodOrProduct, {id: number, sizes: ProductSizes}>({
        query: ({id, sizes}) => ({url: `/diary/foods/${id}/sizes`, method: 'PUT', body: sizes}),
        onQueryStarted: (_arg, {dispatch, queryFulfilled}) => {
          queryFulfilled.then(({data}) => showSaved(data, dispatch), () => undefined);
        },
        invalidatesTags: ['DiaryProduct', 'DiaryDish'],
      }),
      // One without a barcode.
      addDiaryProduct: builder.mutation<FoodOrProduct, ProductDraft>({
        query: (draft) => ({url: '/diary/foods', method: 'POST', body: draft}),
        invalidatesTags: ['DiaryProduct'],
      }),
      updateDiaryProduct: builder.mutation<FoodOrProduct, {id: number, draft: ProductDraft}>({
        query: ({id, draft}) => ({url: `/diary/foods/${id}`, method: 'PUT', body: draft}),
        invalidatesTags: ['DiaryProduct'],
      }),
      deleteDiaryProduct: builder.mutation<void, number>({
        query: (id) => ({url: `/diary/foods/${id}`, method: 'DELETE'}),
        invalidatesTags: ['DiaryProduct'],
      }),
    };
  },
});

export const {
  useGetDiaryWeekQuery,
  useGetOftenQuery,
  useGetDiaryBrandsQuery,
  useSetDiaryTargetMutation,
  useGetDiaryStatisticsQuery,
  useExportDiaryMutation,
  useDeleteDiaryMutation,
  useGetOpenDishesQuery,
  useGetDishQuery,
  useSaveDishMutation,
  useServePlatesMutation,
  useSearchDiaryFoodsQuery,
  useGetMyDiaryProductsQuery,
  useGetDiaryProductQuery,
  useGetScannedProductQuery,
  useSaveDiaryProductMutation,
  useGetDiaryProductByIdQuery,
  useSetProductSizesMutation,
  useAddDiaryProductMutation,
  useUpdateDiaryProductMutation,
  useDeleteDiaryProductMutation,
} = diaryApi;

export const diaryEndpoints = diaryApi.endpoints;
