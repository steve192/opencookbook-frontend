import {toApiError} from '../api/ApiError';
import {recipeEndpoints, updateRecipeInListing} from '../api/endpoints/recipes';
import {todayKey} from '../helper/weekplan';
import {selectIsOnline, wentOnline} from '../offline/connectivitySlice';
import {selectLoggedIn, sessionRestored} from './features/authSlice';
import {cookedAnswered, cookingSlice, oldestAnswerSent, recipePageLeft} from './features/cookingSlice';
import {startAppListening} from './listenerMiddleware';
import {isRehydrationOf} from './rehydration';

export const registerCookingListeners = () => {
  startAppListening({
    predicate: (action) => isRehydrationOf(action, cookingSlice.name),
    effect: (_action, {dispatch}) => {
      dispatch(recipePageLeft({today: todayKey()}));
    },
  });

  startAppListening({
    actionCreator: cookedAnswered,
    effect: ({payload: {recipeId, lastCookedOn}}, {dispatch}) => {
      dispatch(updateRecipeInListing(recipeId, {lastCookedOn}));
    },
  });

  // One after the other, so taking an answer back arrives after the answer.
  let sending = false;
  startAppListening({
    predicate: (action) => cookedAnswered.match(action) || wentOnline.match(action) || sessionRestored.match(action),
    effect: async (_action, {dispatch, getState}) => {
      if (sending || !selectLoggedIn(getState()) || !selectIsOnline(getState())) {
        return;
      }
      sending = true;
      try {
        for (let [next] = getState().cooking.unsent; next; [next] = getState().cooking.unsent) {
          const {error} = await dispatch(recipeEndpoints.setCooked.initiate(next));
          // Kept for when the server is back. One it refuses, such as for a deleted recipe, is given up.
          const signedOutMeanwhile = getState().cooking.unsent[0] !== next;
          if (signedOutMeanwhile || (error && toApiError(error).retryable)) {
            return;
          }
          dispatch(oldestAnswerSent());
        }
      } finally {
        sending = false;
      }
    },
  });
};
