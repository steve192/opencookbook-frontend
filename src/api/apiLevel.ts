import {ServerApiLevel} from './types/account';

/**
 * The server API levels this app speaks, oldest first; the last is its own.
 * See docs/api-compatibility.md in the apiserver.
 */
export const SERVER_API_LEVELS = [
  {level: 1, added: '2026-12-14'},
  {level: 2, added: '2026-12-14'},
  {level: 3, added: '2026-12-19'},
  {level: 4, added: '2026-12-26'},
  {level: 5, added: '2026-12-27'},
  {level: 6, added: '2026-12-27'},
  {level: 7, added: '2026-12-27'},
  {level: 8, added: '2026-12-28'},
  {level: 9, added: '2026-12-28'},
  {level: 10, added: '2026-12-29'},
  {level: 11, added: '2026-12-29'},
] as const;

export type ServerLevel = (typeof SERVER_API_LEVELS)[number]['level'];

export const APP_API_LEVEL = SERVER_API_LEVELS[SERVER_API_LEVELS.length - 1].level;

/** A server from before the handshake: it has no endpoint to ask. */
export const PRE_HANDSHAKE_SERVER: ServerApiLevel = {level: 1, minClientLevel: 1};

export type Mismatch = 'appOutdated' | 'serverOutdated';

/**
 * @param {ServerApiLevel} server the levels the server serves
 * @return {Mismatch | undefined} which side is too old for the other, if one is
 */
export const mismatchWith = (server: ServerApiLevel): Mismatch | undefined => {
  if (APP_API_LEVEL < server.minClientLevel) {
    return 'appOutdated';
  }
  return server.level < SERVER_API_LEVELS[0].level ? 'serverOutdated' : undefined;
};
