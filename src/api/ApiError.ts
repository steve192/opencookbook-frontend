import {AxiosError, isAxiosError} from 'axios';

/**
 * A failure, reduced to the one thing worth branching on.
 *
 * The server names what went wrong with a stable code rather than leaving the app to guess from
 * an http status, and never sends a description of its own internals - so everything the reader
 * sees is written here, in their language.
 */
export interface ApiError {
  code: string;
  /** Absent when the request never reached a server. */
  status?: number;
  /** Whether sending the very same request again could succeed. */
  retryable: boolean;
  /** Where the reader can go instead, as with IMPORT_NO_RECIPE. */
  link?: string;
}

/** The one failure no server can report, because none was reached. */
export const NETWORK_UNREACHABLE = 'NETWORK_UNREACHABLE';

/** What the server sends. Anything else in the body is none of the app's business. */
interface ErrorBody {
  code?: unknown;
  retryable?: unknown;
  link?: unknown;
}

export const UNREACHABLE: ApiError = {code: NETWORK_UNREACHABLE, retryable: true};

// The server names every failure it sends, so an unnamed one comes from something in front of it, such as a proxy
// that does not find the server. Only these say something about the request itself.
const UNNAMED: Record<number, ApiError> = {
  413: {code: 'FILE_TOO_LARGE', status: 413, retryable: false},
  429: {code: 'RATE_LIMITED', status: 429, retryable: true},
  500: {code: 'INTERNAL_ERROR', status: 500, retryable: true},
};

const isApiError = (error: unknown): error is ApiError =>
  typeof (error as ApiError)?.code === 'string' && typeof (error as ApiError)?.retryable === 'boolean';

/**
 * Reads whatever a failed request threw as an {@link ApiError}.
 *
 * Written to survive answers it does not recognise: a proxy answering in the server's place, or a failure
 * that never was a request at all.
 *
 * @param {unknown} error what the call rejected with
 * @return {ApiError} what to tell the reader, as a code
 */
export const toApiError = (error: unknown): ApiError => {
  if (isApiError(error)) {
    return error;
  }
  const response = (error as AxiosError<ErrorBody>)?.response;
  if (!response) {
    return UNREACHABLE;
  }

  const body = response.data;
  if (typeof body?.code !== 'string') {
    return UNNAMED[response.status] ?? UNREACHABLE;
  }
  const link = typeof body.link === 'string' ? body.link : undefined;

  return {code: body.code, status: response.status, retryable: body.retryable === true, link};
};

// What to log of a failure, never the error itself: an AxiosError carries the request and with it the token.
export const failureName = (error: unknown): string =>
  error instanceof Error && !isAxiosError(error) ? error.name : toApiError(error).code;

// A request that reached no server, as opposed to a failure that never was a request.
export const wasUnreachable = (error: unknown): boolean =>
  isAxiosError(error) && toApiError(error).code === NETWORK_UNREACHABLE;
