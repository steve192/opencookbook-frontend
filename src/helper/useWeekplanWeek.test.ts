// @vitest-environment happy-dom
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {cleanup, renderHook, waitFor} from '@testing-library/react';
import {AxiosError, AxiosResponse} from 'axios';
import {createElement, ReactNode} from 'react';
import {Provider, ProviderProps} from 'react-redux';
import {afterEach, expect, it, vi} from 'vitest';
import {api} from '../api/api';
import {client} from '../api/client';
import connectivity from '../offline/connectivitySlice';
import auth, {login} from '../redux/features/authSlice';
import {toDayKey} from './weekplan';
import {useWeekplanWeek} from './useWeekplanWeek';

vi.mock('../api/client');
vi.mock('../api/secureStorage');

afterEach(cleanup);

it('does not take the week shown before for one that could not be read', async () => {
  const store = configureStore({
    reducer: combineReducers({auth, connectivity, [api.reducerPath]: api.reducer}),
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
  store.dispatch(login());
  const wrapper = ({children}: {children: ReactNode}) => createElement(Provider, {store} as ProviderProps, children);
  let failing = '';
  vi.mocked(client.request).mockImplementation(async ({url}) => {
    if (failing && url!.includes(`/weekplan/${failing}/`)) {
      throw new AxiosError('failed', undefined, undefined, undefined,
          {status: 500, data: {code: 'INTERNAL_ERROR'}} as AxiosResponse);
    }
    return {data: []};
  });
  const {result, rerender} = renderHook(({offset}) => useWeekplanWeek(offset), {wrapper, initialProps: {offset: 0}});
  await waitFor(() => expect(result.current.known).toBe(true));

  failing = toDayKey(result.current.weekStart.clone().addDays(35));
  rerender({offset: 5});
  await waitFor(() => expect(result.current.error).toMatchObject({code: 'INTERNAL_ERROR'}));

  expect(result.current.known).toBe(false);
});
