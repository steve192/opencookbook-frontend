import type {ThunkAction, UnknownAction} from '@reduxjs/toolkit';
import type {StartQueryActionCreatorOptions} from '@reduxjs/toolkit/query';
import {isAxiosError} from 'axios';
import XDate from 'xdate';
import {failureName, wasUnreachable} from '../api/ApiError';
import {accountEndpoints} from '../api/endpoints/account';
import {collectionEndpoints} from '../api/endpoints/collections';
import {diaryEndpoints} from '../api/endpoints/diary';
import {householdEndpoints} from '../api/endpoints/households';
import {nutritionEndpoints} from '../api/endpoints/nutrition';
import {recipeEndpoints} from '../api/endpoints/recipes';
import {weekplanEndpoints} from '../api/endpoints/weekplan';
import {titleImageUuid} from '../helper/recipeImages';
import {withTabLock} from '../helper/tabLock';
import {Recipe} from '../api/types/recipes';
import {keepsFoodDiary} from '../helper/diary/useFoodDiary';
import {addWeeks, startOfWeek, toDayKey, todayKey} from '../helper/weekplan';
import {selectLoggedIn} from '../redux/features/authSlice';
import type {AppDispatch, RootState} from '../redux/store';
import {selectIsOnline, synced} from './connectivitySlice';
import {prefetchImage} from './imageCache';

/** Last week to four weeks ahead: this week's cooking and shopping ahead. */
export const SYNCED_WEEKS = [-1, 0, 1, 2, 3, 4];

const PARALLEL_DOWNLOADS = 4;

type SyncThunk<T> = (dispatch: AppDispatch, getState: () => RootState) => T;

interface SyncRequest {
  queryCacheKey: string;
  unwrap: () => Promise<unknown>;
  unsubscribe: () => void;
}

interface SyncedEndpoint<Arg> {
  select: (arg: Arg) => (state: RootState) => {data?: unknown};
  initiate: (arg: Arg, options: StartQueryActionCreatorOptions) =>
    ThunkAction<SyncRequest, RootState, unknown, UnknownAction>;
}

const query = <Arg>(endpoint: SyncedEndpoint<Arg>, arg: Arg) => ({
  isCached: (state: RootState) => endpoint.select(arg)(state).data !== undefined,
  // Coming back online refetches what is on screen; the rest waits until it is an hour old.
  request: (forceRefetch: boolean) =>
    endpoint.initiate(arg, {forceRefetch, subscriptionOptions: {refetchOnReconnect: false}}),
});

type SyncedQuery = ReturnType<typeof query>;

/** Whole weeks, so the last 14 days are always in them. */
const SYNCED_DIARY_WEEKS = [0, -1, -2];

const weeksOf = (endpoint: SyncedEndpoint<string>, offsets: number[]) => {
  const thisWeek = startOfWeek(new XDate());
  return offsets.map((offset) => query(endpoint, toDayKey(addWeeks(thisWeek, offset))));
};

const diary = () => [
  ...weeksOf(diaryEndpoints.getDiaryWeek, SYNCED_DIARY_WEEKS),
  query(diaryEndpoints.getOften, todayKey()),
  query(diaryEndpoints.getOpenDishes, todayKey()),
];

const {getUserInfo, getInstanceInfo} = accountEndpoints;

// Everything the app needs offline, in the order it is fetched.
const SYNCED: ((state: RootState) => SyncedQuery[])[] = [
  () => [query(getUserInfo, undefined), query(getInstanceInfo, undefined)],
  () => [query(recipeEndpoints.getRecipes, undefined), query(collectionEndpoints.getCollections, undefined),
    query(collectionEndpoints.getOtherIngredientNames, undefined)],
  () => weeksOf(weekplanEndpoints.getWeekplanWeek, SYNCED_WEEKS),
  (state) => getInstanceInfo.select()(state).data?.householdsEnabled ?
    [query(householdEndpoints.getHouseholds, undefined)] : [],
  () => [query(nutritionEndpoints.getNutrition, undefined)],
  (state) => keepsFoodDiary(getUserInfo.select()(state).data) ? diary() : [],
];

// RTK Query deletes an answer nobody subscribes to when the app comes back online or something changes it, so the
// synced ones are subscribed to whether or not a screen shows them. By cache key.
const subscriptions = new Map<string, SyncRequest>();

const subscribe = ({request}: SyncedQuery, forceRefetch: boolean): SyncThunk<SyncRequest> => (dispatch) => {
  const subscription = dispatch(request(forceRefetch));
  subscriptions.get(subscription.queryCacheKey)?.unsubscribe();
  subscriptions.set(subscription.queryCacheKey, subscription);
  return subscription;
};

const releaseAllBut = (kept: SyncRequest[]) => {
  const keys = new Set(kept.map(({queryCacheKey}) => queryCacheKey));
  subscriptions.forEach((subscription, key) => {
    if (!keys.has(key)) {
      subscription.unsubscribe();
      subscriptions.delete(key);
    }
  });
};

// What an earlier sync or start of the app left, which has to outlast a sync that fails.
const keepCached: SyncThunk<void> = (dispatch, getState) => {
  SYNCED.flatMap((stage) => stage(getState()))
      .filter(({isCached}) => isCached(getState()))
      .forEach((cached) => dispatch(subscribe(cached, false)));
};

const fetchEverything: SyncThunk<Promise<void>> = async (dispatch, getState) => {
  const fetched: SyncRequest[] = [];
  for (const stage of SYNCED) {
    const requests = stage(getState()).map((wanted) => dispatch(subscribe(wanted, true)));
    await Promise.all(requests.map((request) => request.unwrap()));
    fetched.push(...requests);
  }
  releaseAllBut(fetched);
  dispatch(synced());
};

// The title images first, as every list shows them.
const thumbnailsOf = (recipes: Recipe[]) => [
  ...recipes.flatMap((recipe) => titleImageUuid(recipe) ?? []),
  ...recipes.flatMap((recipe) => recipe.images.map((image) => image.uuid)),
];

// One broken image does not keep the others away; a full storage or a batch that reached no server does.
const prefetchBatch = async (uuids: string[]) => {
  const results = await Promise.allSettled(uuids.map((uuid) => prefetchImage({uuid, size: 'thumbnail'})));
  const failures = results.flatMap((result) => result.status === 'rejected' ? [result.reason] : []);
  const fatal = failures.find((failure) => !isAxiosError(failure)) ??
    (failures.length === uuids.length && failures.every(wasUnreachable) ? failures[0] : undefined);
  if (fatal) {
    throw fatal;
  }
};

// Reads the recipes anew for each batch, as a sync or another account may have replaced them.
const prefetchThumbnails: SyncThunk<Promise<void>> = async (_dispatch, getState) => {
  const asked = new Set<string>();
  while (selectIsOnline(getState()) && selectLoggedIn(getState())) {
    const missing = thumbnailsOf(recipeEndpoints.getRecipes.select()(getState()).data ?? [])
        .filter((uuid) => !asked.has(uuid));
    const batch = [...new Set(missing)].slice(0, PARALLEL_DOWNLOADS);
    if (batch.length === 0) {
      return;
    }
    batch.forEach((uuid) => asked.add(uuid));
    await prefetchBatch(batch);
  }
};

// At most once at a time, and in one tab only: the others would fetch the same into the same storage.
const singly = (name: string, thunk: SyncThunk<Promise<void>>) => {
  let running: Promise<void> | null = null;
  return (): SyncThunk<Promise<void>> => (dispatch) => {
    running ??= withTabLock(name, () => dispatch(thunk), {ifAvailable: true})
        .catch((error) => console.info('Sync for offline use stopped', failureName(error)))
        .finally(() => {
          running = null;
        });
    return running;
  };
};

const syncData = singly('cookpal-sync', fetchEverything);

/** Downloads the thumbnails the device does not have yet. */
export const syncThumbnails = singly('cookpal-thumbnails', prefetchThumbnails);

/**
 * Downloads what the app needs offline. Stops at the first failure and starts over next time.
 *
 * @return {Function} the thunk, resolving once the sync is over
 */
export const syncForOffline = (): SyncThunk<Promise<void>> => async (dispatch, getState) => {
  dispatch(keepCached);
  if (selectIsOnline(getState()) && selectLoggedIn(getState())) {
    await dispatch(syncData());
    await dispatch(syncThumbnails());
  }
};
