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
import connectivity, {wentOffline, wentOnline} from '../../offline/connectivitySlice';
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
let answer: ReturnType<typeof useOnboarding>['answered'];
const Start = () => {
  const {question, answered} = useOnboarding();
  answer = answered;
  const screen = question === undefined ? 'splash' : question === 'none' ? 'main' : question;
  if (shown.at(-1) !== screen) {
    shown.push(screen);
  }
  return question === 'none' ? createElement(Main) : screen;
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

    expect(shown).toEqual(['splash', 'main', 'name']);
  });

  describe('about the food diary', () => {
    const account = (changed: object) => ({data: {onboarded: true, features: ['FOOD_DIARY'], foodDiary: null, ...changed}});
    const reload = async (store: Awaited<ReturnType<typeof start>>, changed: object) => {
      request.mockResolvedValue(account(changed));
      await act(async () => {
        await store.dispatch(api.util.invalidateTags(['UserInfo']));
        await vi.advanceTimersByTimeAsync(1_000);
      });
    };
    const say = (...said: Parameters<typeof answer>) => act(() => answer(...said));

    it.each([[true], [false]])('asks nothing without the feature, onboarded: %s', async (onboarded) => {
      request.mockResolvedValue(account({onboarded, features: []}));
      const store = await start();
      await reload(store, {onboarded: true, features: []});

      expect(shown).toEqual(onboarded ? ['splash', 'main'] : ['splash', 'name', 'main']);
    });

    it('asks somebody new for the start page, the diary and the target', async () => {
      request.mockResolvedValue(account({onboarded: false}));
      const store = await start();
      await reload(store, {});
      say('startPage');
      await reload(store, {foodDiary: true});
      say('diary');
      say('target');

      expect(shown).toEqual(['splash', 'name', 'startPage', 'diary', 'target', 'main']);
    });

    it('asks others for the diary only, and takes no for an answer', async () => {
      request.mockResolvedValue(account({}));
      await start();
      say('diary', false);

      expect(shown).toEqual(['splash', 'diary', 'main']);
    });

    it.each([[true], [false]])('does not ask again after the answer %s', async (foodDiary) => {
      request.mockResolvedValue(account({foodDiary}));
      await start();

      expect(shown).toEqual(['splash', 'main']);
    });

    it('waits for the next start when the feature arrives later', async () => {
      request.mockResolvedValue(account({features: []}));
      const store = await start();
      await reload(store, {});

      expect(shown).toEqual(['splash', 'main']);
    });

    it('waits when the connection is lost', async () => {
      request.mockResolvedValue(account({}));
      const store = await start();
      act(() => {
        store.dispatch(wentOffline('unreachable'));
      });

      expect(shown).toEqual(['splash', 'diary', 'main']);
    });
  });
});
