import axios, {AxiosHeaders, AxiosRequestConfig} from 'axios';
import {describe, expect, it} from 'vitest';
import {ACCEPT_HTML, readBinaryFailure, refuseWebPage} from './answers';
import {toApiError} from './ApiError';

const NOT_FOUND = JSON.stringify({code: 'RESOURCE_NOT_FOUND', retryable: false});

// A client whose server answers what the test says.
const asking = (status: number, contentType: string, data: unknown, config: AxiosRequestConfig = {}) => {
  const client = axios.create({adapter: async (sent) => {
    const response = {status, data, statusText: '', headers: new AxiosHeaders({'content-type': contentType}), config: sent};
    if (status >= 400) {
      throw new axios.AxiosError('failed', undefined, sent, undefined, response);
    }
    return response;
  }});
  client.interceptors.response.use(refuseWebPage, readBinaryFailure);
  return client.get('/x', config);
};

const failureOf = (request: Promise<unknown>) => request.then(() => undefined, toApiError);

describe('answers', () => {
  it('takes a web page in the place of data for an unreachable server', async () => {
    expect(await failureOf(asking(200, 'text/html; charset=utf-8', '<html></html>')))
        .toMatchObject({code: 'NETWORK_UNREACHABLE'});
  });

  it('passes on a web page that was asked for', async () => {
    expect((await asking(200, 'text/html', '<p>Terms</p>', {headers: {Accept: ACCEPT_HTML}})).data).toBe('<p>Terms</p>');
  });

  it('passes on data', async () => {
    expect((await asking(200, 'application/json', '[1]')).data).toEqual([1]);
  });

  it.each([
    ['an array buffer', new TextEncoder().encode(NOT_FOUND).buffer],
    ['a blob', new Blob([NOT_FOUND])],
  ])('reads why a download failed from %s', async (_kind, body) => {
    expect(await failureOf(asking(404, 'application/json', body))).toMatchObject({code: 'RESOURCE_NOT_FOUND', status: 404});
  });

  it('takes a proxy failing a download for an unreachable server', async () => {
    expect(await failureOf(asking(404, 'text/plain', new Blob(['404 page not found']))))
        .toMatchObject({code: 'NETWORK_UNREACHABLE'});
  });
});
