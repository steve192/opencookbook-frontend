import {useFoodDiary} from './useFoodDiary';
import {useServerWithFirstDiary} from './useServerWithFirstDiary';

/**
 * @return {boolean} whether this account may track what goes into a dish, which takes a connection as well
 */
export const useTracksCooking = (): boolean => {
  const {on} = useFoodDiary();
  const serverWithoutTracking = useServerWithFirstDiary();
  return on && !serverWithoutTracking;
};
