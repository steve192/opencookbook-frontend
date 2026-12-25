// @vitest-environment happy-dom
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {act, cleanup, render} from '@testing-library/react';
import {AxiosError, AxiosResponse} from 'axios';
import {createElement} from 'react';
import {Provider, ProviderProps} from 'react-redux';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {api} from '../../api/api';
import {client} from '../../api/client';
import {useGetUserInfoQuery} from '../../api/endpoints/account';
import connectivity, {wentOnline} from '../../offline/connectivitySlice';
import auth, {login} from '../../redux/features/authSlice';
import {useOnboarding} from './useOnboarding';

vi.mock('../../api/client');
vi.mock('../../api/secureStorage');

const request = vi.mocked(client.request);

const gatewayAnswer = (status: number) => new AxiosError('failed', undefined, undefined, undefined,
    {status, data: '<html><h1>Bad Gateway</h1></html>'} as AxiosResponse);

// Like the main screens, reads the account itself once it is shown.
const Main = () => {
  useGetUserInfoQuery();
  return 'main';
};

const shown: string[] = [];
const Start = () => {
  const onboarded = useOnboarding();
  const screen = onboarded === undefined ? 'splash' : onboarded ? 'main' : 'onboarding';
  if (shown.at(-1) !== screen) {
    shown.push(screen);
  }
  return onboarded ? createElement(Main) : screen;
};

const start = async () => {
  const store = configureStore({
    reducer: combineReducers({auth, connectivity, [api.reducerPath]: api.reducer}),
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
  store.dispatch(login());
  render(createElement(Provider, {store} as ProviderProps, createElement(Start)));
  await act(() => vi.advanceTimersByTimeAsync(1_000));
  return store;
};

describe('useOnboarding', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    request.mockReset();
    shown.length = 0;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it.each([502, 503, 504])('starts the app offline when nothing is cached and a proxy answers %i', async (status) => {
    request.mockRejectedValue(gatewayAnswer(status));

    const store = await start();

    expect(shown).toEqual(['splash', 'main']);
    expect(store.getState().connectivity).toMatchObject({online: false, reason: 'unreachable'});
    expect(store.getState().auth.loggedIn).toBe(true);
    expect(request).toHaveBeenCalledOnce();
  });

  it('starts the app when the server fails, without asking it over and over', async () => {
    request.mockRejectedValue(gatewayAnswer(500));

    await start();

    expect(shown).toEqual(['splash', 'main']);
    expect(request.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it('asks a new account for its name once the server is back', async () => {
    request.mockRejectedValueOnce(gatewayAnswer(502)).mockResolvedValue({data: {onboarded: false}});
    const store = await start();

    store.dispatch(wentOnline());
    await act(async () => {
      await store.dispatch(api.util.invalidateTags(['UserInfo']));
      await vi.advanceTimersByTimeAsync(1_000);
    });

    expect(shown).toEqual(['splash', 'main', 'onboarding']);
  });
});
