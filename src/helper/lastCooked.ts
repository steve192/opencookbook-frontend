import {TFunction} from 'i18next';
import XDate from 'xdate';

const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;

/**
 * When something was cooked, as precisely as anybody remembers it.
 *
 * @param {TFunction} t the translation function
 * @param {string} day the day (yyyy-MM-dd) it was cooked
 * @param {string} today today's day
 * @return {string} "yesterday", "3 weeks ago"
 */
const daysAgoText = (t: TFunction, day: string, today: string): string => {
  const days = Math.round(new XDate(day).diffDays(new XDate(today)));
  if (days <= 0) {
    return t('cooked.today');
  }
  if (days === 1) {
    return t('cooked.yesterday');
  }
  if (days < 2 * DAYS_PER_WEEK) {
    return t('cooked.daysAgo', {count: days});
  }
  if (days < 2 * DAYS_PER_MONTH) {
    return t('cooked.weeksAgo', {count: Math.floor(days / DAYS_PER_WEEK)});
  }
  return days < 2 * DAYS_PER_YEAR ?
    t('cooked.monthsAgo', {count: Math.floor(days / DAYS_PER_MONTH)}) :
    t('cooked.yearsAgo', {count: Math.floor(days / DAYS_PER_YEAR)});
};

/**
 * @param {TFunction} t the translation function
 * @param {string | null | undefined} day the last day (yyyy-MM-dd) it was cooked, if ever
 * @param {string} today today's day
 * @return {string} "Last cooked 3 weeks ago", or that it never was
 */
export const lastCookedText = (t: TFunction, day: string | null | undefined, today: string): string =>
  day ? t('cooked.last', {when: daysAgoText(t, day, today)}) : t('cooked.never');

/**
 * @param {TFunction} t the translation function
 * @param {string} day the last day (yyyy-MM-dd) it was cooked
 * @param {string} today today's day
 * @return {string} "Cooked 3 weeks ago"
 */
export const lastCookedShort = (t: TFunction, day: string, today: string): string =>
  t('cooked.lastShort', {when: daysAgoText(t, day, today)});
