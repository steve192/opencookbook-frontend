import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../../redux/hooks';
import {useFoodDiary} from './useFoodDiary';

/**
 * @return {boolean} whether this account may track what goes into a dish, which takes a connection as well
 */
export const useTracksCooking = (): boolean => {
  const {on} = useFoodDiary();
  const serverWithoutTracking = useAppSelector(selectServerAtMost(8));
  return on && !serverWithoutTracking;
};
