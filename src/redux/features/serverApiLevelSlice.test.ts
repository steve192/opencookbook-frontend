import {describe, expect, it} from 'vitest';
import {APP_API_LEVEL} from '../../api/apiLevel';
import {logout} from './authSlice';
import reducer, {
  apiLevelMismatchShown, selectServerAtMost, selectUnshownMismatch, serverApiLevelRead, ServerApiLevelState,
} from './serverApiLevelSlice';

const read = (level: number, minClientLevel = 1) => reducer(undefined, serverApiLevelRead({level, minClientLevel}));
const atMostOne = (serverApiLevel: ServerApiLevelState) => selectServerAtMost(1)({serverApiLevel});
const unshownMismatch = (serverApiLevel: ServerApiLevelState) => selectUnshownMismatch({serverApiLevel});

describe('serverApiLevelSlice', () => {
  it('counts an unknown server as speaking the app\'s level', () => {
    expect(atMostOne(reducer(undefined, {type: '@@INIT'}))).toBe(APP_API_LEVEL <= 1);
  });

  it('serves a branch for the level it names and older servers', () => {
    expect(atMostOne(read(1))).toBe(true);
    expect(atMostOne(read(2))).toBe(false);
  });

  it('names a mismatch until it was shown', () => {
    const tooOld = read(APP_API_LEVEL + 6, APP_API_LEVEL + 1);

    expect(unshownMismatch(tooOld)).toBe('appOutdated');
    expect(unshownMismatch(reducer(tooOld, apiLevelMismatchShown()))).toBeUndefined();
    expect(unshownMismatch(read(APP_API_LEVEL))).toBeUndefined();
  });

  it('forgets everything on signing out, as the next sign in may be to another server', () => {
    const shown = reducer(read(APP_API_LEVEL + 6, APP_API_LEVEL + 1), apiLevelMismatchShown());

    expect(reducer(shown, logout())).toEqual({server: null, warned: false});
  });
});
