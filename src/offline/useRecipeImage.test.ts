// @vitest-environment happy-dom
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {act, cleanup, renderHook} from '@testing-library/react';
import {AxiosError} from 'axios';
import {createElement, ReactNode} from 'react';
import {Provider, ProviderProps} from 'react-redux';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import auth, {login} from '../redux/features/authSlice';
import connectivity, {wentOffline, wentOnline} from './connectivitySlice';
import type {ImageRequest} from './imageRequest';
import {useRecipeImage} from './useRecipeImage';

vi.mock('../api/client');
vi.mock('../api/secureStorage');

const nameOf = ({size, uuid}: ImageRequest) => `${size}/${uuid}`;
const onDevice = new Set<string>();
const downloadToCache = vi.fn(async (request: ImageRequest) => nameOf(request));
vi.mock('./imageCache', () => ({
  cachedImage: async (request: ImageRequest) => onDevice.has(nameOf(request)) ? nameOf(request) : undefined,
  downloadToCache: (request: ImageRequest) => downloadToCache(request),
}));

const signedInStore = () => {
  const store = configureStore({reducer: combineReducers({auth, connectivity})});
  store.dispatch(login());
  return store;
};

const showFull = async (store: ReturnType<typeof signedInStore>) => {
  const wrapper = (props: {children: ReactNode}) => createElement(Provider, {store} as ProviderProps, props.children);
  const {result} = renderHook(() => useRecipeImage('soup', 'full'), {wrapper});
  await act(async () => undefined);
  return result;
};

describe('useRecipeImage for a whole picture', () => {
  beforeEach(() => {
    onDevice.clear();
    downloadToCache.mockClear();
  });
  afterEach(cleanup);

  it('shows the small copy offline when the picture was never opened', async () => {
    onDevice.add('thumbnail/soup');
    const store = signedInStore();
    store.dispatch(wentOffline('no-network'));

    expect((await showFull(store)).current).toBe('thumbnail/soup');
    expect(downloadToCache).not.toHaveBeenCalled();
  });

  it('shows the picture itself offline when the device has it', async () => {
    onDevice.add('thumbnail/soup').add('full/soup');
    const store = signedInStore();
    store.dispatch(wentOffline('no-network'));

    expect((await showFull(store)).current).toBe('full/soup');
  });

  it('replaces the small copy once back online', async () => {
    onDevice.add('thumbnail/soup');
    const store = signedInStore();
    store.dispatch(wentOffline('no-network'));
    const shown = await showFull(store);

    await act(async () => {
      store.dispatch(wentOnline());
    });

    expect(shown.current).toBe('full/soup');
  });

  it('goes offline with the small copy when the server cannot be reached', async () => {
    onDevice.add('thumbnail/soup');
    downloadToCache.mockRejectedValueOnce(new AxiosError('Network Error'));
    const store = signedInStore();

    expect((await showFull(store)).current).toBe('thumbnail/soup');
    expect(store.getState().connectivity).toMatchObject({online: false, reason: 'unreachable'});
  });

  it('shows the small copy while the picture is loading', async () => {
    onDevice.add('thumbnail/soup');
    let arrive = () => undefined as void;
    downloadToCache.mockImplementationOnce((request) => new Promise((resolve) => {
      arrive = () => resolve(nameOf(request));
    }));
    const shown = await showFull(signedInStore());
    expect(shown.current).toBe('thumbnail/soup');

    await act(async () => arrive());

    expect(shown.current).toBe('full/soup');
  });

  it('asks only for the picture itself while online', async () => {
    onDevice.add('thumbnail/soup');

    expect((await showFull(signedInStore())).current).toBe('full/soup');
    expect(downloadToCache).toHaveBeenCalledOnce();
  });
});
