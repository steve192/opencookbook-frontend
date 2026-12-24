import {useCallback} from 'react';
import {useTranslation} from 'react-i18next';
import XDate from 'xdate';
import {formatShortWeekday} from './weekplan';
import {shownLanguage} from '../i18n/languages';

export const LEFTOVERS_ICON = 'food-takeout-box-outline';
export const LEFTOVERS_ICON_ACTIVE = 'food-takeout-box';

/**
 * Names the day a meal of leftovers was cooked.
 *
 * @return {Function} "Leftovers from <weekday>" for a yyyy-MM-dd day
 */
export const useLeftoversLabel = () => {
  const {t, i18n} = useTranslation('translation');
  return useCallback((cookedOn: string): string =>
    t('common.leftoversFrom', {day: formatShortWeekday(new XDate(cookedOn), shownLanguage(i18n))}), [t, i18n]);
};
