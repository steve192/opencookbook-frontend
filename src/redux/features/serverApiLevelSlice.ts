import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {APP_API_LEVEL, Mismatch, mismatchWith, ServerLevel} from '../../api/apiLevel';
import {ServerApiLevel} from '../../api/types/account';
import {logout} from './authSlice';

export interface ServerApiLevelState {
  /** Null until read; it is read while signing in. */
  server: ServerApiLevel | null;
  /** Whether this run of the app has warned about a mismatch since signing in. Not persisted. */
  warned: boolean;
}

const initialState: ServerApiLevelState = {server: null, warned: false};

export const serverApiLevelSlice = createSlice({
  name: 'serverApiLevel',
  initialState,
  reducers: {
    serverApiLevelRead: (state, action: PayloadAction<ServerApiLevel>) => {
      state.server = action.payload;
    },
    apiLevelMismatchShown: (state) => {
      state.warned = true;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const {serverApiLevelRead, apiLevelMismatchShown} = serverApiLevelSlice.actions;

type WithServerApiLevel = {serverApiLevel: ServerApiLevelState};

/**
 * For a branch serving old servers. It names the newest level it serves, so deleting that level from
 * SERVER_API_LEVELS makes the branch a type error. An unknown server counts as speaking the app's level.
 *
 * @param {ServerLevel} level the newest server level the branch serves
 * @return {Function} a selector, for useAppSelector or getState
 */
export const selectServerAtMost = (level: ServerLevel) => (state: WithServerApiLevel) =>
  (state.serverApiLevel.server?.level ?? APP_API_LEVEL) <= level;

export const selectUnshownMismatch = (state: WithServerApiLevel): Mismatch | undefined => {
  const {server, warned} = state.serverApiLevel;
  return server && !warned ? mismatchWith(server) : undefined;
};

export default serverApiLevelSlice.reducer;
