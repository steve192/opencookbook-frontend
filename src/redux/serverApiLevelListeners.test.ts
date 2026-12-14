import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {client} from '../api/client';
import connectivity, {probeRequested} from '../offline/connectivitySlice';
import auth, {login, logout, sessionRestored} from './features/authSlice';
import serverApiLevel from './features/serverApiLevelSlice';
import {listenerMiddleware} from './listenerMiddleware';
import {registerServerApiLevelListeners} from './serverApiLevelListeners';

vi.mock('../api/client');
vi.mock('../api/secureStorage');

const request = vi.mocked(client.request);

const store = () => configureStore({
  reducer: combineReducers({auth, connectivity, serverApiLevel}),
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware),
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
});
