import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {api} from '../api/api';
import {client} from '../api/client';
import {collectionEndpoints} from '../api/endpoints/collections';
import connectivity, {probeRequested} from '../offline/connectivitySlice';
import auth, {login, logout, sessionRestored} from './features/authSlice';
import serverApiLevel, {serverApiLevelRead} from './features/serverApiLevelSlice';
import {listenerMiddleware} from './listenerMiddleware';
import {registerServerApiLevelListeners} from './serverApiLevelListeners';

vi.mock('../api/client');
vi.mock('../api/secureStorage');

const request = vi.mocked(client.request);

const store = () => configureStore({
  reducer: combineReducers({auth, connectivity, serverApiLevel, [api.reducerPath]: api.reducer}),
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(listenerMiddleware.middleware).concat(api.middleware),
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('keeping the server API level fresh', () => {
  beforeEach(() => {
    request.mockReset();
    listenerMiddleware.clearListeners();
    registerServerApiLevelListeners();
  });

  it('reads it again on start and on every return to the app', async () => {
    request.mockResolvedValueOnce({data: {level: 2, minClientLevel: 1}})
        .mockResolvedValueOnce({data: {level: 3, minClientLevel: 1}});
    const app = store();

    app.dispatch(sessionRestored(true));
    await settled();
    expect(app.getState().serverApiLevel.server?.level).toBe(2);

    app.dispatch(probeRequested());
    await settled();
    expect(app.getState().serverApiLevel.server?.level).toBe(3);
  });

  it('reads nothing while signed out', async () => {
    const app = store();

    app.dispatch(sessionRestored(false));
    app.dispatch(probeRequested());
    await settled();

    expect(request).not.toHaveBeenCalled();
  });

  it('drops an answer that arrives after signing out', async () => {
    let answer: (value: unknown) => void = () => undefined;
    request.mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const app = store();
    app.dispatch(login());
    app.dispatch(probeRequested());

    app.dispatch(logout());
    answer({data: {level: 2, minClientLevel: 1}});
    await settled();

    expect(app.getState().serverApiLevel.server).toBeNull();
  });

  it('reads everything again from a server updated meanwhile, also what was on its way', async () => {
    const answers: Record<string, unknown> = {
      '/instance/api-level': {level: 6, minClientLevel: 1},
      '/recipe-groups': [{id: 7, title: 'Desserts'}],
      '/recipes': [],
      '/recipe-collections': [{id: 7, title: 'Desserts', mine: true}],
    };
    request.mockImplementation(async ({url}) => ({data: answers[url!.split('/v1')[1]]}));
    const app = store();
    app.dispatch(serverApiLevelRead({level: 5, minClientLevel: 1}));

    app.dispatch(sessionRestored(true));
    void app.dispatch(collectionEndpoints.getCollections.initiate());

    await vi.waitFor(() =>
      expect(collectionEndpoints.getCollections.select()(app.getState() as never).data).toMatchObject([{mine: true}]));
  });
});
