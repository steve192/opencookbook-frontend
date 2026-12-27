import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {AxiosError, AxiosRequestConfig, AxiosResponse} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {api} from '../api/api';
import {client} from '../api/client';
import {recipeEndpoints} from '../api/endpoints/recipes';
import connectivity, {wentOffline, wentOnline} from '../offline/connectivitySlice';
import {registerCookingListeners} from './cookingListeners';
import auth, {login} from './features/authSlice';
import cooking, {cookedAnswered} from './features/cookingSlice';
import serverApiLevel from './features/serverApiLevelSlice';
import {listenerMiddleware} from './listenerMiddleware';

vi.mock('../api/client');
vi.mock('../api/secureStorage');

const request = vi.mocked(client.request);
const DAY = '2026-12-27';
const answer = (cooked: boolean) =>
  cookedAnswered({recipeId: 1, day: DAY, cooked, lastCookedOn: cooked ? DAY : '2026-11-01'});

registerCookingListeners();

const sent = () => request.mock.calls.map(([{method, url}]) => `${method} ${url!.split('/v1')[1]}`)
    .filter((line) => line.includes('/cooked/'));

const answering = (cookedDay: () => Promise<unknown>) => request.mockImplementation(async (config: AxiosRequestConfig) =>
  config.url!.includes('/cooked/') ? cookedDay() : {data: [{id: 1, title: 'Soup', lastCookedOn: '2026-11-01'}]});

const storeWithCookbook = async () => {
  const store = configureStore({
    reducer: combineReducers({auth, connectivity, cooking, serverApiLevel, [api.reducerPath]: api.reducer}),
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware).concat(api.middleware),
  });
  store.dispatch(login());
  await store.dispatch(recipeEndpoints.getRecipes.initiate()).unwrap();
  const lastCooked = () => recipeEndpoints.getRecipes.select()(store.getState()).data?.[0].lastCookedOn;
  return {store, lastCooked};
};

describe('answers to whether something was cooked', () => {
  beforeEach(() => {
    request.mockReset();
  });

  it('show in the cookbook at once and are sent in order', async () => {
    answering(async () => ({data: ''}));
    const {store, lastCooked} = await storeWithCookbook();

    store.dispatch(answer(true));
    expect(lastCooked()).toBe(DAY);
    store.dispatch(answer(false));
    expect(lastCooked()).toBe('2026-11-01');

    await vi.waitFor(() => expect(store.getState().cooking.unsent).toEqual([]));
    expect(sent()).toEqual([`PUT /recipes/1/cooked/${DAY}`, `DELETE /recipes/1/cooked/${DAY}`]);
  });

  it('wait for the server to be reachable again', async () => {
    answering(async () => ({data: ''}));
    const {store, lastCooked} = await storeWithCookbook();
    store.dispatch(wentOffline('unreachable'));

    store.dispatch(answer(true));
    expect(lastCooked()).toBe(DAY);
    expect(sent()).toEqual([]);

    store.dispatch(wentOnline());
    await vi.waitFor(() => expect(store.getState().cooking.unsent).toEqual([]));
    expect(sent()).toHaveLength(1);
  });

  it('are given up when the server refuses them', async () => {
    answering(async () => {
      throw new AxiosError('Request failed', undefined, undefined, undefined,
          {status: 404, data: {code: 'NOT_FOUND', retryable: false}} as AxiosResponse);
    });
    const {store} = await storeWithCookbook();

    store.dispatch(answer(true));

    await vi.waitFor(() => expect(store.getState().cooking.unsent).toEqual([]));
    expect(sent()).toHaveLength(1);
  });

  it('survive a cookbook fetched while they are sent', async () => {
    let onServer = '2026-11-01';
    let listings = 0;
    request.mockImplementation(async ({url}: AxiosRequestConfig) => {
      if (url!.includes('/cooked/')) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        onServer = DAY;
        return {data: ''};
      }
      listings += 1;
      return {data: [{id: 1, title: 'Soup', lastCookedOn: onServer}]};
    });
    const {store, lastCooked} = await storeWithCookbook();

    store.dispatch(answer(true));
    await store.dispatch(recipeEndpoints.getRecipes.initiate(undefined, {forceRefetch: true}));
    expect(lastCooked()).toBe('2026-11-01');

    await vi.waitFor(() => expect(lastCooked()).toBe(DAY));
    expect(listings).toBe(3);
  });
});
