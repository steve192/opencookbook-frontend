import {useGetCountUnitsQuery} from '../api/endpoints/catalogue';
import {CountUnit} from '../api/types/catalogue';
import {selectServerAtMost} from '../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../redux/hooks';

const NONE: CountUnit[] = [];

// Units whose weight depends on the food. Servers before level 11 know none, so every unit fits.
export const useCountUnits = (): CountUnit[] => {
  const serverWithoutCountUnits = useAppSelector(selectServerAtMost(10));
  return useGetCountUnitsQuery(undefined, {skip: serverWithoutCountUnits}).data ?? NONE;
};
