import {configureStore} from '@reduxjs/toolkit';
import {AxiosRequestConfig} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import serverApiLevel, {serverApiLevelRead} from '../../redux/features/serverApiLevelSlice';
import {api} from '../api';
import {client} from '../client';
import {collectionEndpoints} from './collections';

vi.mock('../client');
vi.mock('../secureStorage');

const request = vi.mocked(client.request);
const requested = () => request.mock.calls.map(([{method, url}]) => `${method} ${url!.split('/v1')[1]}`);

const createStore = () => configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    serverApiLevel,
    connectivity: () => ({online: true}),
    auth: () => ({loggedIn: true}),
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});

const answering = (answers: Record<string, unknown>) => request.mockImplementation(async (config: AxiosRequestConfig) => {
  const answer = answers[config.url!.split('/v1')[1]];
  if (answer === undefined) {
    throw new Error('Network Error');
  }
  return {data: answer};
});

describe('collections', () => {
  beforeEach(() => {
    request.mockReset();
  });

  it('are the groups of a server without collections, for looking at only', async () => {
    answering({
      '/recipe-groups': [{id: 7, title: 'Desserts'}],
      '/recipes': [{id: 1, recipeGroups: [{id: 7}]}, {id: 2, recipeGroups: []}],
    });
    const store = createStore();
    store.dispatch(serverApiLevelRead({level: 5, minClientLevel: 1}));

    const collections = await store.dispatch(collectionEndpoints.getCollections.initiate()).unwrap();
    const names = await store.dispatch(collectionEndpoints.getOtherIngredientNames.initiate()).unwrap();

    expect(collections).toMatchObject([{id: 7, title: 'Desserts', recipeIds: [1], mine: false, rule: null}]);
    expect(names).toEqual([]);
    expect(requested()).toEqual(['GET /recipe-groups', 'GET /recipes']);
  });

  const change = {id: 7, added: [2, 3], removed: [1]};
  const withRecipes = async (answers: Record<string, unknown>) => {
    answering({'/recipe-collections': [{id: 7, recipeIds: [1, 2]}, {id: 8, recipeIds: [1]}], ...answers});
    const store = createStore();
    await store.dispatch(collectionEndpoints.getCollections.initiate()).unwrap();
    const recipes = () => collectionEndpoints.getCollections.select()(store.getState()).data?.map(({recipeIds}) => recipeIds);
    return {store, recipes};
  };

  it('show at once which recipes were added and removed', async () => {
    const {store, recipes} = await withRecipes({'/recipe-collections/7/recipes': ''});

    const saving = store.dispatch(collectionEndpoints.changeCollectionRecipes.initiate(change)).unwrap();
    expect(recipes()).toEqual([[2, 3], [1]]);
    await saving;

    expect(request).toHaveBeenCalledWith(expect.objectContaining({method: 'POST', data: {added: [2, 3], removed: [1]}}));
  });

  it('go back to what they were when the change fails', async () => {
    const {store, recipes} = await withRecipes({});

    await expect(store.dispatch(collectionEndpoints.changeCollectionRecipes.initiate(change)).unwrap())
        .rejects.toBeDefined();

    expect(recipes()).toEqual([[1, 2], [1]]);
  });

  it('keep a recipe put into one just created, though a listing from before arrives later', async () => {
    let onServer: number[] = [];
    let listings = 0;
    const store = createStore();
    request.mockImplementation(async ({url, method, data}: AxiosRequestConfig) => {
      if (method === 'GET') {
        const listed = [{id: 9, title: 'New', recipeIds: onServer}];
        // The one its creation starts takes longer than what follows.
        await new Promise((resolve) => setTimeout(resolve, ++listings === 2 ? 20 : 0));
        return {data: listings === 1 ? [] : listed};
      }
      if (url!.endsWith('/recipes')) {
        onServer = (data as {added: number[]}).added;
        return {data: ''};
      }
      return {data: {id: 9}};
    });
    const listing = store.dispatch(collectionEndpoints.getCollections.initiate());
    await listing.unwrap();
    const recipeIds = () => collectionEndpoints.getCollections.select()(store.getState()).data?.[0]?.recipeIds;

    await store.dispatch(collectionEndpoints.createCollection.initiate(
        {title: 'New', onStartPage: true, rule: null, hiddenInHouseholdIds: []})).unwrap();
    await vi.waitFor(() => expect(recipeIds()).toEqual([]));
    await store.dispatch(collectionEndpoints.changeCollectionRecipes.initiate({id: 9, added: [5], removed: []})).unwrap();

    expect(recipeIds()).toEqual([5]);
    await vi.waitFor(() => expect(listings).toBe(3));
    await vi.waitFor(() => expect(recipeIds()).toEqual([5]));
  });
});
