import {AxiosError, AxiosResponse} from 'axios';

/** For the one kind of request that wants a web page; its failures are still json. */
export const ACCEPT_HTML = 'text/html, application/json';

const isWebPage = (response: AxiosResponse) =>
  String(response.headers['content-type'] ?? '').startsWith('text/html');

/**
 * Refuses a web page nobody asked for: a proxy, a maintenance page or a wifi login answered instead of the server.
 *
 * @param {AxiosResponse} response what was answered
 * @return {AxiosResponse} the same answer
 */
export const refuseWebPage = (response: AxiosResponse): AxiosResponse => {
  if (isWebPage(response) && response.config.headers.Accept !== ACCEPT_HTML) {
    throw new AxiosError('Answered with a web page', AxiosError.ERR_BAD_RESPONSE, response.config, response.request,
        response);
  }
  return response;
};

// Without TextDecoder, which React Native does not promise. The server's codes are ASCII, so bytes are characters.
const asText = (bytes: ArrayBuffer): string =>
  Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join('');

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/**
 * Reads the failure of a download, whose body arrives as binary like the file that was asked for.
 *
 * @param {AxiosError} error what the request failed with
 * @return {Promise<never>} rejects with the same failure
 */
export const readBinaryFailure = async (error: AxiosError): Promise<never> => {
  const {response} = error;
  if (response?.data instanceof ArrayBuffer) {
    response.data = parsed(asText(response.data));
  } else if (response?.data instanceof Blob) {
    response.data = parsed(await response.data.text());
  }
  throw error;
};
