import {api, TAG_TYPES} from '../api/api';
import {readServerApiLevel} from '../api/session';
import {probeRequested, selectIsOnline, wentOnline} from '../offline/connectivitySlice';
import {logout, selectLoggedIn, sessionRestored} from './features/authSlice';
import {serverApiLevelRead} from './features/serverApiLevelSlice';
import {startAppListening} from './listenerMiddleware';

export const registerServerApiLevelListeners = () => {
  // Signing in reads it; this keeps it fresh on every start and return to the app, as servers update meanwhile.
  startAppListening({
    predicate: (action, state) => logout.match(action) || (selectLoggedIn(state) && selectIsOnline(state) &&
      (sessionRestored.match(action) || wentOnline.match(action) || probeRequested.match(action))),
    effect: async (action, listenerApi) => {
      // Signing out drops a read still on its way, so its answer cannot fill the emptied slice or the next sign in.
      listenerApi.cancelActiveListeners();
      if (logout.match(action)) {
        return;
      }
      const server = await listenerApi.pause(readServerApiLevel()).catch(() => null);
      if (!server) {
        return;
      }
      const known = listenerApi.getState().serverApiLevel.server;
      listenerApi.dispatch(serverApiLevelRead(server));
      if (known && known.level !== server.level) {
        // What was read so far was asked for and understood the way the old server needed it.
        listenerApi.dispatch(api.util.invalidateTags([...TAG_TYPES]));
      }
    },
  });
};
