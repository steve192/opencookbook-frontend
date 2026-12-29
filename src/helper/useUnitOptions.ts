import {useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {useGetUnitsQuery} from '../api/endpoints/catalogue';
import {shownLanguage} from '../i18n/languages';
import {selectServerAtMost} from '../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../redux/hooks';

const NO_UNITS: string[] = [];

// The unit words to choose from. Servers before level 3 know none; a unit can still be typed.
export const useUnitOptions = () => {
  const {i18n} = useTranslation('translation');
  const serverWithoutUnits = useAppSelector(selectServerAtMost(2));
  const units = useGetUnitsQuery({lang: shownLanguage(i18n)}, {skip: serverWithoutUnits}).data ?? NO_UNITS;
  return useMemo(() => units.map((unit) => ({key: unit, value: unit})), [units]);
};
