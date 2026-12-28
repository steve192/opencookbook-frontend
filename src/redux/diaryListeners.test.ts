import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {AxiosError, AxiosResponse} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {api} from '../api/api';
import {client} from '../api/client';
import {entry} from '../helper/diary/testDiary';
import connectivity, {wentOffline, wentOnline} from '../offline/connectivitySlice';
import {registerDiaryListeners} from './diaryListeners';
import auth, {login} from './features/authSlice';
import diary, {diaryChanged} from './features/diarySlice';
import serverApiLevel from './features/serverApiLevelSlice';
import {listenerMiddleware} from './listenerMiddleware';

vi.mock('../api/client');
vi.mock('../api/secureStorage');

const request = vi.mocked(client.request);

registerDiaryListeners();

const sent = () => request.mock.calls.map(([{method, url}]) => `${method} ${url!.split('/v1')[1]}`);

const createStore = () => {
  const store = configureStore({
    reducer: combineReducers({auth, connectivity, diary, serverApiLevel, [api.reducerPath]: api.reducer}),
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware).concat(api.middleware),
  });
  store.dispatch(login());
  return store;
};

describe('changes to the diary', () => {
  beforeEach(() => {
    request.mockReset();
    request.mockResolvedValue({data: ''});
  });

  it('wait offline and are sent in their order once back online', async () => {
    const store = createStore();
    store.dispatch(wentOffline('unreachable'));
    store.dispatch(diaryChanged({kind: 'SAVE', entry: entry('oats', 200)}));
    store.dispatch(diaryChanged({kind: 'DELETE', id: 'oats', day: '2026-12-28'}));
    await Promise.resolve();
    expect(sent()).toEqual([]);

    store.dispatch(wentOnline());
    await vi.waitFor(() => expect(store.getState().diary.unsent).toEqual([]));
    expect(sent()).toEqual(['PUT /diary/entries/oats', 'DELETE /diary/entries/oats']);
  });

  it('the server refuses do not hold up the next', async () => {
    request.mockRejectedValueOnce(new AxiosError('failed', undefined, undefined, undefined,
        {status: 422, data: {code: 'VALIDATION_FAILED', retryable: false}} as AxiosResponse));
    const store = createStore();
    store.dispatch(diaryChanged({kind: 'SAVE', entry: entry('oats', 200)}));
    store.dispatch(diaryChanged({kind: 'SAVE', entry: entry('tea', 5)}));

    await vi.waitFor(() => expect(store.getState().diary.unsent).toEqual([]));
    expect(sent()).toEqual(['PUT /diary/entries/oats', 'PUT /diary/entries/tea']);
  });
});
