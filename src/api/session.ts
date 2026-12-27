import {AxiosRequestConfig, AxiosResponse} from 'axios';
import {withTabLock} from '../helper/tabLock';
import {toApiError} from './ApiError';
import {PRE_HANDSHAKE_SERVER} from './apiLevel';
import {apiUrl, bearer, client, READ_TIMEOUT_MILLIS, WRITE_TIMEOUT_MILLIS} from './client';
import {readSecure, removeSecure, writeSecure} from './secureStorage';
import {ServerApiLevel} from './types/account';

export interface IssuedTokens {
  token: string;
  refreshToken: string;
}

let renewal: Promise<void> | null = null;
let rejected: () => void = () => undefined;

/**
 * Tells the app when the server refused the refresh token, the one failure that ends a sign in.
 *
 * @param {Function} listener called once per refusal
 */
export const onSessionRejected = (listener: () => void) => {
  rejected = listener;
};

export const hasStoredSignIn = async (): Promise<boolean> => !!await readSecure('refreshToken');

export const storeTokens = async (tokens: IssuedTokens) => {
  // The refresh token first: an access token without it would be renewed with the replaced one.
  await writeSecure('refreshToken', tokens.refreshToken);
  await writeSecure('authToken', tokens.token);
};

export const clearTokens = async () => {
  await removeSecure('authToken');
  await removeSecure('refreshToken');
};

// 400 is a token the server cannot read, 401 one it will not accept: both are final. A proxy's have no status here.
const isRefusal = (error: unknown) => [400, 401].includes(toApiError(error).status ?? 0);

const renewOnce = async () => {
  const presented = await readSecure('refreshToken');
  // Tabs renewing with the same refresh token at once would end the sign in by reuse detection.
  await withTabLock('cookpal-token-renewal', async () => {
    const current = await readSecure('refreshToken');
    if (current !== presented) {
      return;
    }
    try {
      const response = await client.post<IssuedTokens>(await apiUrl('/users/refreshToken'),
          {refreshToken: current}, {timeout: WRITE_TIMEOUT_MILLIS});
      await storeTokens(response.data);
    } catch (error) {
      if (isRefusal(error)) {
        rejected();
      }
      throw error;
    }
  });
};

/**
 * Renews the access token. Requests that all find their token expired at once share one renewal,
 * and a renewal another tab made meanwhile is taken instead of spending the refresh token again.
 *
 * @return {Promise<void>} when the new tokens are stored
 */
export const renewTokens = (): Promise<void> => {
  renewal ??= renewOnce().finally(() => {
    renewal = null;
  });
  return renewal;
};

// An expired access token is renewed once, then the request is sent again.
const sendAuthorized = async <T>(config: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
  const send = async () =>
    client.request<T>({...config, headers: {...config.headers, ...bearer(await readSecure('authToken'))}});
  try {
    return await send();
  } catch (error) {
    if (toApiError(error).status !== 401) {
      throw error;
    }
    await renewTokens();
    return send();
  }
};

/**
 * Sends a request as the signed in account, or without the access token when anonymous.
 *
 * @param {AxiosRequestConfig} config the request
 * @param {boolean} anonymous whether to leave out the access token
 * @return {Promise} what the request answered
 */
export const sendRequest = <T>(config: AxiosRequestConfig, anonymous = false): Promise<AxiosResponse<T>> =>
  anonymous ? client.request<T>(config) : sendAuthorized<T>(config);

export const currentAccessToken = (): Promise<string | null> => readSecure('authToken');

/** Which API levels the server serves; signed in only. A server from before API levels has no endpoint for it. */
export const readServerApiLevel = async (): Promise<ServerApiLevel> => {
  try {
    return (await sendRequest<ServerApiLevel>({url: await apiUrl('/instance/api-level'),
      timeout: READ_TIMEOUT_MILLIS})).data;
  } catch (error) {
    if (toApiError(error).status === 404) {
      return PRE_HANDSHAKE_SERVER;
    }
    throw error;
  }
};

/** Ends the sign in on the server too. Not waited for: an unreachable server lets it run out on its own. */
export const endSignInOnServer = async () => {
  const refreshToken = await readSecure('refreshToken');
  if (refreshToken) {
    client.post(await apiUrl('/users/logout'), {refreshToken}, {timeout: WRITE_TIMEOUT_MILLIS})
        .catch(() => undefined);
  }
};
