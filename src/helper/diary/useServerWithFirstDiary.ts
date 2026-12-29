import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../../redux/hooks';

/**
 * @return {boolean} whether the server knows nothing yet of tracking while cooking, brands, divided days and meals to leave out
 */
export const useServerWithFirstDiary = (): boolean => useAppSelector(selectServerAtMost(8));
