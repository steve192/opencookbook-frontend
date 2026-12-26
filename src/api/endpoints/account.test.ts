import {configureStore} from '@reduxjs/toolkit';
import {AxiosRequestConfig} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import serverApiLevel from '../../redux/features/serverApiLevelSlice';
import {secrets} from '../__mocks__/secureStorage';
import {api} from '../api';
import {client} from '../client';
import {accountEndpoints} from './account';

vi.mock('../client');
vi.mock('../secureStorage');

const request = vi.mocked(client.request);

const storeWith = (auth: {loggedIn: boolean}) => configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    serverApiLevel,
    connectivity: () => ({online: true}),
    auth: () => auth,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});

describe('signing in', () => {
  beforeEach(() => {
    request.mockReset();
    secrets.clear();
  });

  it('reads the server\'s API level with the new sign in before it resolves', async () => {
    request.mockImplementation(async (config: AxiosRequestConfig) => config.url?.endsWith('/instance/api-level') ?
      {data: {level: config.headers?.Authorization === 'Bearer new-access' ? 4 : 0, minClientLevel: 1}} :
      {data: {token: 'new-access', refreshToken: 'session.new-refresh'}});
    const store = storeWith({loggedIn: false});

    await store.dispatch(accountEndpoints.signIn.initiate({emailAddress: 'a@cookpal.invalid', password: 'x'}))
        .unwrap();

    expect(store.getState().serverApiLevel.server?.level).toBe(4);
  });

  it('still signs in when the level cannot be read', async () => {
    request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url?.endsWith('/instance/api-level')) {
        throw new Error('unreachable');
      }
      return {data: {token: 'new-access', refreshToken: 'session.new-refresh'}};
    });
    const store = storeWith({loggedIn: false});

    await store.dispatch(accountEndpoints.signIn.initiate({emailAddress: 'a@cookpal.invalid', password: 'x'}))
        .unwrap();

    expect(store.getState().serverApiLevel.server).toBeNull();
    expect(secrets.get('authToken')).toBe('new-access');
  });
});

describe('deleting the account', () => {
  it('says whether the donated scans stay', async () => {
    request.mockReset();
    secrets.set('authToken', 'access');
    request.mockResolvedValue({data: null});

    await storeWith({loggedIn: true}).dispatch(accountEndpoints.deleteAccount.initiate({keepDonatedScans: true})).unwrap();

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'DELETE', url: expect.stringMatching(/\/users\/self\?keepDonatedScans=true$/),
    }));
  });
});
