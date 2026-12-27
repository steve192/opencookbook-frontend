import {configureStore} from '@reduxjs/toolkit';
import {AxiosRequestConfig} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import serverApiLevel from '../../redux/features/serverApiLevelSlice';
import {api} from '../api';
import {client} from '../client';
import {recipeEndpoints} from './recipes';

vi.mock('../client');
vi.mock('../secureStorage');

const request = vi.mocked(client.request);

const storeWithCookbook = async () => {
  const store = configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      serverApiLevel,
      connectivity: () => ({online: true}),
      auth: () => ({loggedIn: true}),
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
  await store.dispatch(recipeEndpoints.getRecipes.initiate()).unwrap();
  const notes = () => recipeEndpoints.getRecipes.select()(store.getState()).data?.map((recipe) => recipe.note);
  return {store, notes};
};

const answering = (savingNote: () => Promise<unknown>) =>
  request.mockImplementation(async (config: AxiosRequestConfig) => config.method === 'PUT' ?
    savingNote() :
    {data: [{id: 1, title: 'Soup', note: null}, {id: 2, title: 'Curry', note: 'More lime'}]});

const note = {recipeId: 1, note: 'Less salt'};

describe('saving a recipe\'s note', () => {
  beforeEach(() => {
    request.mockReset();
  });

  it('shows it on its recipe without fetching the cookbook again', async () => {
    answering(async () => ({data: ''}));
    const {store, notes} = await storeWithCookbook();

    await store.dispatch(recipeEndpoints.saveRecipeNote.initiate(note)).unwrap();

    expect(notes()).toEqual(['Less salt', 'More lime']);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.lastCall?.[0]).toMatchObject({method: 'PUT', data: {note: 'Less salt'}});
  });

  it('leaves the recipe as it was when saving fails', async () => {
    answering(async () => {
      throw new Error('Network Error');
    });
    const {store, notes} = await storeWithCookbook();

    await expect(store.dispatch(recipeEndpoints.saveRecipeNote.initiate(note)).unwrap()).rejects.toBeDefined();

    expect(notes()).toEqual([null, 'More lime']);
  });
});

describe('a favourite', () => {
  it('is taken back on its own recipe when saving fails, wherever that is by then', async () => {
    let listings = 0;
    request.mockImplementation(async ({method}: AxiosRequestConfig) => {
      if (method === 'GET') {
        return {data: ++listings === 1 ? [{id: 1}, {id: 2}] : [{id: 2}, {id: 1}]};
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
      throw new Error('Network Error');
    });
    const {store} = await storeWithCookbook();
    const favourites = () => recipeEndpoints.getRecipes.select()(store.getState()).data
        ?.filter(({favourite}) => favourite).map(({id}) => id);

    const saving = store.dispatch(recipeEndpoints.setFavourite.initiate({recipeId: 1, favourite: true})).unwrap();
    expect(favourites()).toEqual([1]);
    await store.dispatch(recipeEndpoints.getRecipes.initiate(undefined, {forceRefetch: true}));
    await expect(saving).rejects.toBeDefined();

    expect(favourites()).toEqual([]);
  });
});
