import axios from 'axios';
import AppPersistence from '../AppPersistence';
import {deviceLanguage} from '../i18n/locale';
import {readBinaryFailure, refuseWebPage} from './answers';
import {APP_API_LEVEL} from './apiLevel';

export const READ_TIMEOUT_MILLIS = 8_000;
export const WRITE_TIMEOUT_MILLIS = 15_000;
export const TRANSFER_TIMEOUT_MILLIS = 60_000;
export const PROBE_TIMEOUT_MILLIS = 5_000;

/** Tells the server which API level the app speaks; for requests made outside this client. */
export const apiLevelHeader = {'CookPal-Api-Level': String(APP_API_LEVEL)};

// Sent on every request, signed in or not, so the server answers in the user's language and API level.
export const client = axios.create({
  headers: {'Accept-Language': deviceLanguage, ...apiLevelHeader},
});

client.interceptors.response.use(refuseWebPage, readBinaryFailure);

/** @param {string} language what the server answers in from now on */
export const askServerIn = (language: string) => {
  client.defaults.headers['Accept-Language'] = language;
};

export const apiUrl = async (path: string): Promise<string> =>
  await AppPersistence.getBackendURL() + '/api/v1' + path;

export const bearer = (token: string | null): Record<string, string> =>
  token ? {Authorization: 'Bearer ' + token} : {};
