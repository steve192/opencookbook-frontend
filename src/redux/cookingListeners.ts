import {recipeEndpoints, updateRecipeInListing} from '../api/endpoints/recipes';
import {todayKey} from '../helper/weekplan';
import {cookedAnswered, cookingSlice, oldestAnswerSent, recipePageLeft} from './features/cookingSlice';
import {startAppListening} from './listenerMiddleware';
import {registerOutbox} from './outbox';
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
  registerOutbox({
    isFilledBy: cookedAnswered.match,
    oldest: ({cooking}) => cooking.unsent[0],
    send: (answer, dispatch) => dispatch(recipeEndpoints.setCooked.initiate(answer)),
    sent: oldestAnswerSent,
  });
};
