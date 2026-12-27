import {AxiosError, AxiosResponse} from 'axios';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {secrets} from './__mocks__/secureStorage';
import {ApiRequest, baseQuery} from './baseQuery';
import {client} from './client';
import {onSessionRejected} from './session';

vi.mock('./client');
vi.mock('./secureStorage');

const request = vi.mocked(client.request);
const post = vi.mocked(client.post);

const answer = (data: unknown) => ({data});
// Named, as the server names every failure it sends.
const failure = (status?: number, data: unknown = {code: 'NAMED'}) => new AxiosError('failed', undefined, undefined, undefined,
    status === undefined ? undefined : {status, data} as AxiosResponse);

const run = async (state: {online?: boolean, loggedIn?: boolean} = {}, sent: Partial<ApiRequest> = {},
    type: 'query' | 'mutation' = 'query') => {
  const dispatch = vi.fn();
  const result = await baseQuery({url: '/recipes', ...sent}, {
    getState: () => ({connectivity: {online: state.online ?? true}, auth: {loggedIn: state.loggedIn ?? true}}),
    dispatch,
    type,
  } as never, {});
  return {result, dispatch};
};

describe('baseQuery', () => {
  const rejected = vi.fn();

  beforeEach(() => {
    request.mockReset();
    post.mockReset();
    rejected.mockReset();
    secrets.clear();
    secrets.set('authToken', 'old-access');
    secrets.set('refreshToken', 'session.old-refresh');
    onSessionRejected(rejected);
  });

  it('sends nothing while offline, so the cache is shown at once', async () => {
    const {result} = await run({online: false});
    expect(result.error).toMatchObject({code: 'NETWORK_UNREACHABLE'});
    expect(request).not.toHaveBeenCalled();
  });

  describe('something submitted signed out while offline', () => {
    const submit = () => run({online: false, loggedIn: false}, {url: '/users/login', method: 'POST', anonymous: true},
        'mutation');

    it('is still sent, and an answer brings the app back online', async () => {
      request.mockResolvedValue(answer({}));
      const {result, dispatch} = await submit();
      expect(result.data).toEqual({});
      expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({type: 'connectivity/wentOnline'}));
    });

    it('brings the app back online when the server refuses it', async () => {
      request.mockRejectedValue(failure(401));
      const {result, dispatch} = await submit();
      expect(result.error).toMatchObject({code: 'NAMED'});
      expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({type: 'connectivity/wentOnline'}));
    });

    it('leaves the app offline when nothing answers', async () => {
      request.mockRejectedValue(failure());
      const {result, dispatch} = await submit();
      expect(result.error).toMatchObject({code: 'NETWORK_UNREACHABLE'});
      expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({type: 'connectivity/wentOnline'}));
    });
  });

  it('reads nothing as an account that signed out', async () => {
    const {result} = await run({loggedIn: false});
    expect(result.error).toMatchObject({code: 'AUTHENTICATION_REQUIRED'});
    expect(request).not.toHaveBeenCalled();
  });

  it('still sends public requests while signed out', async () => {
    request.mockResolvedValue(answer({sharingEnabled: true}));
    const {result} = await run({loggedIn: false}, {url: '/instance', anonymous: true});
    expect(result.data).toEqual({sharingEnabled: true});
    expect(request.mock.calls[0][0].headers?.Authorization).toBeUndefined();
  });

  it('sends requests that also serve visitors without the token while signed out', async () => {
    request.mockResolvedValue(answer([]));
    const {result} = await run({loggedIn: false}, {url: '/catalogue/seasons', signInOptional: true});
    expect(result.data).toEqual([]);
    expect(request.mock.calls[0][0].headers?.Authorization).toBeUndefined();
  });

  it('sends requests that also serve visitors with the token while signed in', async () => {
    request.mockResolvedValue(answer([]));
    await run({loggedIn: true}, {url: '/catalogue/search', signInOptional: true});
    expect(request.mock.calls[0][0].headers).toEqual({Authorization: 'Bearer old-access'});
  });

  it('takes a request that timed out or never arrived for being offline', async () => {
    request.mockRejectedValue(failure());
    const {result, dispatch} = await run();
    expect(result.error).toMatchObject({code: 'NETWORK_UNREACHABLE'});
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({type: 'connectivity/wentOffline'}));
  });

  it.each([401, 404, 502, 522])('takes a proxy that does not reach the server for being offline (%i)', async (status) => {
    request.mockRejectedValue(failure(status, 'page not found'));
    const {result, dispatch} = await run();
    expect(result.error).toMatchObject({code: 'NETWORK_UNREACHABLE'});
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({type: 'connectivity/wentOffline'}));
  });

  it('stays online for a failure that never was a request', async () => {
    request.mockRejectedValue(new Error('disk full'));
    const {dispatch} = await run();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('gives reads less time than writes', async () => {
    request.mockResolvedValue(answer([]));
    await run();
    expect(request.mock.calls[0][0].timeout).toBe(8_000);
  });

  it('renews an expired access token once and sends the request again', async () => {
    request.mockRejectedValueOnce(failure(401)).mockResolvedValue(answer(['recipe']));
    post.mockResolvedValue(answer({token: 'new-access', refreshToken: 'session.new-refresh'}));

    const {result} = await run();

    expect(result.data).toEqual(['recipe']);
    expect(request.mock.calls[1][0].headers).toEqual({Authorization: 'Bearer new-access'});
    expect(secrets.get('refreshToken')).toBe('session.new-refresh');
  });

  it('renews once for requests that all found the token expired', async () => {
    request.mockImplementation(async (config) => {
      if (config.headers?.Authorization === 'Bearer old-access') {
        throw failure(401);
      }
      return answer([]);
    });
    post.mockResolvedValue(answer({token: 'new-access', refreshToken: 'session.new-refresh'}));

    await Promise.all([run(), run(), run()]);

    expect(post).toHaveBeenCalledOnce();
  });

  it('ends the sign in only when the server refuses the refresh token', async () => {
    request.mockRejectedValue(failure(401));
    post.mockRejectedValue(failure(401));

    const {result} = await run();

    expect(result.error).toMatchObject({code: 'NAMED', status: 401});
    expect(rejected).toHaveBeenCalledOnce();
  });

  it('keeps the sign in when the renewal cannot reach the server', async () => {
    request.mockRejectedValue(failure(401));
    post.mockRejectedValue(failure());

    const {result} = await run();

    expect(result.error).toMatchObject({code: 'NETWORK_UNREACHABLE'});
    expect(rejected).not.toHaveBeenCalled();
    expect(secrets.get('refreshToken')).toBe('session.old-refresh');
  });

  it.each([400, 401])('keeps the sign in when a proxy refuses the renewal (%i)', async (status) => {
    request.mockRejectedValue(failure(401));
    post.mockRejectedValue(failure(status, 'Unauthorized'));

    const {result} = await run();

    expect(result.error).toMatchObject({code: 'NETWORK_UNREACHABLE'});
    expect(rejected).not.toHaveBeenCalled();
  });

  it('keeps the sign in when the server fails while renewing', async () => {
    request.mockRejectedValue(failure(401));
    post.mockRejectedValue(failure(503));

    await run();

    expect(rejected).not.toHaveBeenCalled();
  });

  it('leaves a failure that is not about the token as the server said it', async () => {
    request.mockRejectedValue(failure(404));
    const {result} = await run();
    expect(result.error).toMatchObject({code: 'NAMED', status: 404});
    expect(post).not.toHaveBeenCalled();
  });
});
