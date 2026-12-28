import type {UnknownAction} from '@reduxjs/toolkit';
import {toApiError} from '../api/ApiError';
import {selectIsOnline, wentOnline} from '../offline/connectivitySlice';
import {selectLoggedIn, sessionRestored} from './features/authSlice';
import {startAppListening} from './listenerMiddleware';
import type {AppDispatch, RootState} from './store';

interface Outbox<Change> {
  /** Whether an action put something in it. */
  isFilledBy: (action: UnknownAction) => boolean;
  oldest: (state: RootState) => Change | undefined;
  send: (change: Change, dispatch: AppDispatch) => PromiseLike<{error?: unknown}>;
  /** Takes the oldest out. */
  sent: () => UnknownAction;
}

/**
 * Sends changes made on the device one after the other, now or once the server can be reached again.
 *
 * @param {Outbox} outbox where they wait and how to send one
 */
export const registerOutbox = <Change>({isFilledBy, oldest, send, sent}: Outbox<Change>) => {
  let sending = false;
  startAppListening({
    predicate: (action) => isFilledBy(action) || wentOnline.match(action) || sessionRestored.match(action),
    effect: async (_action, {dispatch, getState}) => {
      if (sending || !selectLoggedIn(getState()) || !selectIsOnline(getState())) {
        return;
      }
      sending = true;
      try {
        for (let next = oldest(getState()); next; next = oldest(getState())) {
          const {error} = await send(next, dispatch);
          // Kept for when the server is back. One it refuses, such as for a deleted recipe, is given up.
          const signedOutMeanwhile = oldest(getState()) !== next;
          if (signedOutMeanwhile || (error && toApiError(error).retryable)) {
            return;
          }
          dispatch(sent());
        }
      } finally {
        sending = false;
      }
    },
  });
};
