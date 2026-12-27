import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {setupListeners} from '@reduxjs/toolkit/query';
import {AxiosError, AxiosRequestConfig, AxiosResponse} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {client} from '../api/client';
import type {ImageRequest} from './imageRequest';

// The real endpoints and baseQuery; only the network and the device storage are faked.
vi.mock('../api/client');
vi.mock('../api/secureStorage');
const prefetchImage = vi.fn(async (_image: ImageRequest) => undefined);
vi.mock('./imageCache', () => ({prefetchImage: (image: ImageRequest) => prefetchImage(image)}));

// Before the imports, as XDate keeps the Date it finds when it loads.
const NOW = new Date('2026-06-03T12:00:00');
vi.useFakeTimers({now: NOW, toFake: ['Date']});

const {api} = await import('../api/api');
const {syncThumbnails, syncForOffline, SYNCED_WEEKS} = await import('./sync');
const {default: connectivity, wentOffline} = await import('./connectivitySlice');
const {default: serverApiLevel} = await import('../redux/features/serverApiLevelSlice');
const {default: auth, login, logout} = await import('../redux/features/authSlice');

const request = vi.mocked(client.request);

const SERVER: Record<string, unknown> = {
  '/users/self': {email: 'anna@example.test'},
  '/instance': {sharingEnabled: true, householdsEnabled: true, ocrImportEnabled: false,
    apiKeysEnabled: false},
  '/recipes': [
    {id: 1, title: 'Lasagne', images: [{uuid: 'lasagne-cover'}, {uuid: 'lasagne-step'}], mine: true},
    {id: 2, title: 'Salat', images: [], mine: false},
    {id: 3, title: 'Pizza', images: [{uuid: 'pizza-cover'}], mine: true},
  ],
  '/recipe-collections': [],
  '/ingredients/other-names': [],
  '/households': [],
  '/recipes/nutrition': [],
};

const pathOf = (config: AxiosRequestConfig) => config.url!.replace('https://cookpal.test/api/v1', '');
const requested = () => request.mock.calls.map(([config]) => pathOf(config));

const serve = async (config: AxiosRequestConfig) => {
  const path = pathOf(config);
  if (path.startsWith('/weekplan/')) {
    return {data: []};
  }
  if (path in SERVER) {
    return {data: SERVER[path]};
  }
  throw new Error('unexpected request for ' + path);
};

const prefetched = () => prefetchImage.mock.calls.map(([{uuid}]) => uuid);

const unreachable = () => new AxiosError('Network Error');
const refused = (status: number) =>
  new AxiosError('Request failed', undefined, undefined, undefined, {status, data: {}} as AxiosResponse);

// More recipes than one batch of thumbnail downloads holds.
const cookbookOfSix = Array.from({length: 6}, (_, index) =>
  ({id: index + 1, title: 'Recipe ' + (index + 1), images: [{uuid: 'cover-' + (index + 1)}], mine: true}));

const serveCookbookOfSix = () => request.mockImplementation(async (config) =>
  pathOf(config) === '/recipes' ? {data: cookbookOfSix} : serve(config));

const signedInStore = () => {
  const store = configureStore({
    reducer: combineReducers({auth, connectivity, serverApiLevel, [api.reducerPath]: api.reducer}),
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
  store.dispatch(login());
  return store;
};

const cachedQueries = (store: ReturnType<typeof signedInStore>) =>
  Object.keys(store.getState()[api.reducerPath].queries).sort();

const sync = (store: ReturnType<typeof signedInStore>) => store.dispatch(syncForOffline() as never) as Promise<void>;

describe('syncForOffline', () => {
  const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);

  beforeEach(() => {
    vi.setSystemTime(NOW);
    request.mockReset();
    request.mockImplementation(serve);
    prefetchImage.mockReset();
    info.mockClear();
  });

  it('reads everything the app shows offline, then the thumbnails', async () => {
    const store = signedInStore();

    await sync(store);

    expect(requested()).toEqual(expect.arrayContaining(
        ['/users/self', '/instance', '/recipes', '/recipe-collections', '/ingredients/other-names',
          '/households', '/recipes/nutrition']));
    expect(requested().filter((path) => path.startsWith('/weekplan/'))).toHaveLength(SYNCED_WEEKS.length);
    expect(store.getState().connectivity.lastSyncedAt).not.toBeNull();
    expect(prefetched()).toEqual(['lasagne-cover', 'pizza-cover', 'lasagne-step']);
  });

  it('stops at the first failure and does not call the data synced', async () => {
    request.mockImplementation(async (config) => {
      if (pathOf(config) === '/recipes') {
        throw unreachable();
      }
      return serve(config);
    });
    const store = signedInStore();

    await sync(store);

    expect(store.getState().connectivity.lastSyncedAt).toBeNull();
    expect(store.getState().connectivity.online).toBe(false);
    expect(requested()).not.toContain('/recipes/nutrition');
    expect(prefetchImage).not.toHaveBeenCalled();
    // Only the code: the error itself carries the request, and with it the access token.
    expect(info).toHaveBeenCalledWith('Sync for offline use stopped', 'NETWORK_UNREACHABLE');
  });

  it('goes on with the next thumbnail when the server refuses one', async () => {
    serveCookbookOfSix();
    prefetchImage.mockRejectedValueOnce(refused(404));

    await sync(signedInStore());

    expect(prefetchImage).toHaveBeenCalledTimes(6);
    expect(info).not.toHaveBeenCalled();
  });

  it('neither stops nor goes offline for one thumbnail that never arrives', async () => {
    serveCookbookOfSix();
    prefetchImage.mockImplementation(async ({uuid}) => {
      if (uuid === 'cover-1') {
        throw unreachable();
      }
    });
    const store = signedInStore();

    await sync(store);

    expect(prefetchImage).toHaveBeenCalledTimes(6);
    expect(store.getState().connectivity.online).toBe(true);
  });

  it('stops prefetching thumbnails when a whole batch reaches no server', async () => {
    serveCookbookOfSix();
    prefetchImage.mockRejectedValue(unreachable());

    await sync(signedInStore());

    expect(prefetchImage).toHaveBeenCalledTimes(4);
    expect(info).toHaveBeenCalledWith('Sync for offline use stopped', 'NETWORK_UNREACHABLE');
  });

  it('stops prefetching thumbnails when the device cannot store them', async () => {
    serveCookbookOfSix();
    prefetchImage.mockRejectedValueOnce(new DOMException('full', 'QuotaExceededError'));

    await sync(signedInStore());

    expect(prefetchImage).toHaveBeenCalledTimes(4);
    expect(info).toHaveBeenCalledWith('Sync for offline use stopped', 'QuotaExceededError');
  });

  it('reads the data again while thumbnails are still downloading', async () => {
    let finishDownload = () => undefined as void;
    prefetchImage.mockImplementationOnce(() => new Promise((resolve) => {
      finishDownload = () => resolve(undefined);
    }));
    const store = signedInStore();
    const first = sync(store);
    await vi.waitFor(() => expect(prefetchImage).toHaveBeenCalled());
    request.mockClear();

    const second = sync(store);
    await vi.waitFor(() => expect(requested()).toContain('/recipes/nutrition'));

    finishDownload();
    await Promise.all([first, second]);
  });

  it('keeps what it read through a reconnect, without asking for it again', async () => {
    const store = signedInStore();
    const stopListening = setupListeners(store.dispatch, () => () => undefined);
    await sync(store);
    const cached = cachedQueries(store);
    request.mockClear();

    store.dispatch(api.internalActions.onOffline());
    store.dispatch(api.internalActions.onOnline());
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(cachedQueries(store)).toEqual(cached);
    expect(request).not.toHaveBeenCalled();
    stopListening();
  });

  it.each(['/users/self', '/recipes', '/recipes/nutrition'])('keeps %s when a second sync starts meanwhile', async (path) => {
    let answer = () => undefined as void;
    request.mockImplementation(async (config) => {
      if (pathOf(config) === path) {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
      }
      return serve(config);
    });
    const store = signedInStore();
    const first = sync(store);
    await vi.waitFor(() => expect(requested()).toContain(path));

    const second = sync(store);
    answer();
    await Promise.all([first, second]);
    const cached = cachedQueries(store);
    store.dispatch(api.internalActions.onOnline());

    expect(cached).toHaveLength(7 + SYNCED_WEEKS.length);
    expect(cachedQueries(store)).toEqual(cached);
  });

  it('keeps what an earlier sync read when a later one fails', async () => {
    const store = signedInStore();
    await sync(store);
    const cached = cachedQueries(store);
    request.mockRejectedValue(unreachable());

    await sync(store);
    store.dispatch(api.internalActions.onOnline());

    expect(cachedQueries(store)).toEqual(cached);
  });

  it('lets go of the weeks that are over', async () => {
    const store = signedInStore();
    await sync(store);
    const before = cachedQueries(store);

    vi.setSystemTime(new Date('2026-06-10T12:00:00'));
    await sync(store);
    store.dispatch(api.internalActions.onOnline());

    const after = cachedQueries(store);
    expect(before.filter((key) => !after.includes(key))).toEqual(['getWeekplanWeek("2026-05-25")']);
    expect(after).toHaveLength(before.length);
  });

  it('stops prefetching thumbnails once the sign in ended', async () => {
    serveCookbookOfSix();
    const store = signedInStore();
    prefetchImage.mockImplementationOnce(async () => {
      store.dispatch(logout());
      throw refused(401);
    });

    await sync(store);

    // The rest of the first batch was already on its way.
    expect(prefetchImage).toHaveBeenCalledTimes(4);
  });

  it('resumes with the thumbnails of the recipes it already read', async () => {
    const store = signedInStore();
    await sync(store);
    prefetchImage.mockClear();
    request.mockClear();

    await (store.dispatch(syncThumbnails() as never) as Promise<void>);

    expect(prefetched()).toEqual(['lasagne-cover', 'pizza-cover', 'lasagne-step']);
    expect(request).not.toHaveBeenCalled();
  });

  it('asks nothing while offline', async () => {
    const store = signedInStore();
    store.dispatch(wentOffline('no-network'));

    await sync(store);

    expect(request).not.toHaveBeenCalled();
  });
});
