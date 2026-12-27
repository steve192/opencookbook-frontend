import {AxiosError, AxiosResponse} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {secrets} from './__mocks__/secureStorage';
import {client} from './client';
import {PRE_HANDSHAKE_SERVER} from './apiLevel';
import {readServerApiLevel, sendRequest} from './session';

vi.mock('./client');
vi.mock('./secureStorage');
// Another tab holds the lock first and renews while this one waits for it.
vi.mock('../helper/tabLock', () => ({
  withTabLock: async (_name: string, renew: () => Promise<void>) => {
    secrets.set('refreshToken', 'session.renewed-elsewhere');
    secrets.set('authToken', 'access-from-the-other-tab');
    return renew();
  },
}));

const request = vi.mocked(client.request);
const post = vi.mocked(client.post);

describe('session', () => {
  beforeEach(() => {
    request.mockReset();
    post.mockReset();
    secrets.clear();
    secrets.set('authToken', 'expired-access');
    secrets.set('refreshToken', 'session.old-refresh');
  });

  // Presenting the replaced refresh token again would end the sign in by reuse detection.
  it('takes the renewal another tab made instead of spending the refresh token again', async () => {
    request.mockImplementation(async (config) => {
      if (config.headers?.Authorization === 'Bearer expired-access') {
        throw new AxiosError('expired', undefined, undefined, undefined, {status: 401, data: {code: 'AUTHENTICATION_REQUIRED'}} as AxiosResponse);
      }
      return {data: config.headers?.Authorization};
    });

    expect((await sendRequest({url: '/x'})).data).toBe('Bearer access-from-the-other-tab');
    expect(post).not.toHaveBeenCalled();
  });
});

describe('readServerApiLevel', () => {
  beforeEach(() => {
    request.mockReset();
    secrets.clear();
    secrets.set('authToken', 'access');
  });

  it('reads the levels the server serves', async () => {
    request.mockResolvedValue({data: {level: 3, minClientLevel: 2}});

    expect(await readServerApiLevel()).toEqual({level: 3, minClientLevel: 2});
  });

  it('takes a server without the endpoint for one from before API levels', async () => {
    request.mockRejectedValue(new AxiosError('missing', undefined, undefined, undefined,
        {status: 404, data: {code: 'RESOURCE_NOT_FOUND'}} as AxiosResponse));

    expect(await readServerApiLevel()).toEqual(PRE_HANDSHAKE_SERVER);
  });

  it('does not take a proxy that does not find the server for an old server', async () => {
    request.mockRejectedValue(new AxiosError('missing', undefined, undefined, undefined,
        {status: 404, data: '404 page not found'} as AxiosResponse));

    await expect(readServerApiLevel()).rejects.toThrow('missing');
  });

  it('passes on any other failure', async () => {
    request.mockRejectedValue(new AxiosError('down', undefined, undefined, undefined, {status: 503} as AxiosResponse));

    await expect(readServerApiLevel()).rejects.toThrow('down');
  });
});
