// @vitest-environment happy-dom
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {act, cleanup, renderHook} from '@testing-library/react';
import {AxiosError, AxiosRequestConfig, AxiosResponse} from 'axios';
import {createElement, ReactNode} from 'react';
import {Provider, ProviderProps} from 'react-redux';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {api} from '../../api/api';
import {client} from '../../api/client';
import connectivity from '../../offline/connectivitySlice';
import auth, {login} from '../../redux/features/authSlice';
import {useInviteToHousehold} from './useInviteToHousehold';
import {useStartHousehold} from './useStartHousehold';

vi.mock('../../api/client');
vi.mock('../../api/secureStorage');
vi.mock('react-i18next', () => ({
  useTranslation: () => ({t: (key: string, values?: {name: string}) => values ? `${key} ${values.name}` : key}),
}));
const askName = vi.fn((_options: {initialValue: string, onConfirm: (name: string) => void}) => undefined);
vi.mock('../../helper/TextPrompt', () => ({TextPromptUtil: {show: (options: never) => askName(options)}}));
const say = vi.fn((_options: {message: string}) => undefined);
vi.mock('../../helper/GlobalSnackbar', () => ({SnackbarUtil: {show: (options: never) => say(options)}}));
const shareLink = vi.fn(async (_title: string, _url: string) => 'shared');
vi.mock('../../helper/shareLink', () => ({shareLink: (title: string, url: string) => shareLink(title, url)}));

const request = vi.mocked(client.request);

const serve = (answers: Record<string, unknown>) => request.mockImplementation(async ({method, url}: AxiosRequestConfig) => {
  const asked = `${method ?? 'GET'} ${url!.split('/api/v1')[1]}`;
  if (asked in answers) {
    return {data: answers[asked]};
  }
  throw new AxiosError('failed', undefined, undefined, undefined, {status: 500, data: {}} as AxiosResponse);
});

const settled = () => act(() => new Promise<void>((resolve) => {
  setTimeout(resolve, 10);
}));

const render = async <T, >(hook: () => T) => {
  const store = configureStore({
    reducer: combineReducers({auth, connectivity, [api.reducerPath]: api.reducer}),
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
  store.dispatch(login());
  const {result} = renderHook(hook, {
    wrapper: ({children}: {children: ReactNode}) => createElement(Provider, {store} as ProviderProps, children),
  });
  await settled();
  return result;
};

beforeEach(() => {
  request.mockReset();
  [askName, say, shareLink].forEach((mock) => mock.mockClear());
});
afterEach(cleanup);

describe('useStartHousehold', () => {
  const onStarted = vi.fn();

  const startNamed = async (name: string) => {
    const result = await render(() => useStartHousehold(onStarted));
    act(() => result.current.start());
    act(() => askName.mock.lastCall![0].onConfirm(name));
    await settled();
  };

  beforeEach(() => onStarted.mockClear());

  it('suggests a name built from your own and opens the new household', async () => {
    serve({'GET /users/self': {email: 'anna@example.test', displayName: 'Anna'}, 'POST /households': {id: 'h1'}});

    await startNamed('Bergers');

    expect(askName.mock.lastCall![0].initialValue).toBe('screens.households.defaultName Anna');
    expect(request).toHaveBeenCalledWith(expect.objectContaining(
        {method: 'POST', data: {name: 'Bergers', shareRecipes: true}}));
    expect(onStarted).toHaveBeenCalledWith('h1');
  });

  it('suggests no name without a name of your own, and says when it failed', async () => {
    serve({'GET /users/self': {email: 'anna@example.test'}});

    await startNamed('Bergers');

    expect(askName.mock.lastCall![0].initialValue).toBe('');
    expect(onStarted).not.toHaveBeenCalled();
    expect(say).toHaveBeenCalledOnce();
  });
});

describe('useInviteToHousehold', () => {
  const inviteToBergers = async () => {
    const result = await render(() => useInviteToHousehold({id: 'h1', name: 'Bergers'}));
    act(() => result.current.invite());
    await settled();
  };

  it('shares the link of a new invitation', async () => {
    serve({'POST /households/h1/invites': {token: 'x', link: 'https://cookpal.test/x', expiresAt: ''}});

    await inviteToBergers();

    expect(shareLink).toHaveBeenCalledWith('Bergers', 'https://cookpal.test/x');
  });

  it('says when no invitation could be created', async () => {
    serve({});

    await inviteToBergers();

    expect(shareLink).not.toHaveBeenCalled();
    expect(say).toHaveBeenCalledOnce();
  });
});
