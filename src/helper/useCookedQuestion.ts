import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useEffect} from 'react';
import {AppState} from 'react-native';
import {cookingFinished, recipePageLeft, recipeViewed} from '../redux/features/cookingSlice';
import {useAppDispatch} from '../redux/hooks';
import {useServerWithoutCollections} from './useCookbook';
import {todayKey} from './weekplan';

/** Often enough for a page the app is closed on. */
const COUNT_EVERY_MILLIS = 30_000;

// Counts how long a recipe is on screen, which tells whether it is probably being cooked.
const useCountTimeOnScreen = (recipeId: number) => {
  const dispatch = useAppDispatch();
  const cannotAsk = useServerWithoutCollections();

  useFocusEffect(useCallback(() => {
    if (cannotAsk) {
      return;
    }
    let countedUntil = Date.now();
    let inFront = AppState.currentState !== 'background';
    const count = () => {
      const now = Date.now();
      if (inFront) {
        // Longer than that, the device was asleep.
        dispatch(recipeViewed({recipeId, day: todayKey(), millis: Math.min(now - countedUntil, COUNT_EVERY_MILLIS)}));
      }
      countedUntil = now;
    };
    const timer = setInterval(count, COUNT_EVERY_MILLIS);
    const subscription = AppState.addEventListener('change', (state) => {
      count();
      inFront = state !== 'background';
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
      count();
    };
  }, [recipeId, cannotAsk, dispatch]));
};

/**
 * Asks on leaving a recipe's page whether it was cooked, if it was on screen for long.
 *
 * @param {number} recipeId the recipe the page shows
 */
export const useAskWhetherCookedOnLeaving = (recipeId: number) => {
  const dispatch = useAppDispatch();
  useCountTimeOnScreen(recipeId);
  // After the count above, whose cleanup runs first.
  useEffect(() => () => {
    dispatch(recipePageLeft({today: todayKey()}));
  }, [recipeId, dispatch]);
};

/**
 * For cooking step by step, which counts as looking at the recipe.
 *
 * @param {number} recipeId the recipe being cooked
 * @return {Function} to call at the end of cooking, which asks whether it was cooked
 */
export const useAskWhetherCooked = (recipeId: number) => {
  const dispatch = useAppDispatch();
  const cannotAsk = useServerWithoutCollections();
  useCountTimeOnScreen(recipeId);
  return useCallback(() => {
    if (!cannotAsk) {
      dispatch(cookingFinished({recipeId, day: todayKey()}));
    }
  }, [recipeId, cannotAsk, dispatch]);
};
