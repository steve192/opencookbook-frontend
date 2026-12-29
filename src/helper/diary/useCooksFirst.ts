import {Recipe} from '../../api/types/recipes';
import {useIsOnline} from '../../offline/useIsOnline';
import {todayKey} from '../weekplan';
import {useTracksCooking} from './useTracksCooking';

/**
 * @return {Function} whether a planned meal is still to be cooked today, so its calories are tracked while cooking instead
 *   of asking for a portion of the recipe; takes the day it is cooked on, which is earlier for leftovers
 */
export const useCooksFirst = () => {
  const tracksCooking = useTracksCooking();
  const online = useIsOnline();
  return (recipe: Pick<Recipe, 'lastCookedOn'> | undefined, cookedOn: string): boolean => {
    const today = todayKey();
    return tracksCooking && online && cookedOn === today && recipe !== undefined && recipe.lastCookedOn !== today;
  };
};
