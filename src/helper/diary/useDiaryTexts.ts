import {useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import XDate from 'xdate';
import {CountedKind, DiaryEntry, FoodOrProduct, DiaryMeal, Dish} from '../../api/types/diary';
import {shownLanguage} from '../../i18n/languages';
import {formatNutrient} from '../nutrition';
import {EnergyAndMacros} from './macros';
import {formatAmount} from '../servings';
import {formatWeekdayAndDate} from '../weekplan';

const QUARTERS = ['', '¼', '½', '¾'];

/**
 * @param {number} servings how many
 * @param {string} locale how a decimal is written
 * @return {string} "1¼", or "1.1" where it is no quarter
 */
const formatServings = (servings: number, locale: string): string => {
  const quarters = servings * 4;
  if (!Number.isInteger(quarters)) {
    return formatAmount(servings, locale);
  }
  const whole = Math.floor(servings);
  const fraction = QUARTERS[quarters % 4];
  return whole === 0 && fraction !== '' ? fraction : `${whole}${fraction}`;
};

const UNITS = {GRAM: 'g', MILLILITRE: 'ml'} as const;

export const unitSymbol = (unit: FoodOrProduct['unit']): string => UNITS[unit];

const PIECE_KEYS = {
  PIECE: 'diary.size.piece',
  SLICE: 'diary.size.slice',
  BAR: 'diary.size.bar',
  PORTION: 'diary.size.portion',
  PACKAGE: 'diary.size.package',
} as const satisfies Record<CountedKind, string>;

const ADD_TO_KEYS = {
  BREAKFAST: 'diary.addTo.breakfast',
  LUNCH: 'diary.addTo.lunch',
  DINNER: 'diary.addTo.dinner',
  SNACK: 'diary.addTo.snack',
} as const satisfies Record<DiaryMeal, string>;

// How the diary writes its amounts, everywhere the same.
export const useDiaryTexts = () => {
  const {t, i18n} = useTranslation('translation');
  const locale = shownLanguage(i18n);
  return useMemo(() => {
    const kcal = (value: number) => formatNutrient(value, 'kcal', locale);
    // Up to one serving is singular: "¾ serving".
    const servings = (amount: number) =>
      t('diary.portion.servings', {count: Math.max(1, amount), amount: formatServings(amount, locale)});
    const measured = (amount: number, unit: FoodOrProduct['unit']) =>
      `${Math.round(amount).toLocaleString(locale)} ${unitSymbol(unit)}`;
    // Up to one of them is singular, too.
    const pieceWord = (kind: CountedKind, count: number) => t(PIECE_KEYS[kind], {count: Math.max(1, count)});
    const portionOf = ({amount, unit, count, countedAs, recipeId, dishId}:
        Pick<DiaryEntry, 'amount' | 'unit' | 'count' | 'countedAs' | 'recipeId' | 'dishId'>) => {
      if (amount === null || unit === null) {
        return t('diary.calories.just');
      }
      if (count && countedAs) {
        return `${formatAmount(count, locale)} ${pieceWord(countedAs, count)}`;
      }
      if (unit === 'SERVING') {
        return t('diary.portion.about', {amount: servings(amount)});
      }
      const cooked = recipeId !== null || dishId != null;
      return cooked ? t('diary.portion.weighed', {amount: measured(amount, unit)}) : measured(amount, unit);
    };
    const grams = (value: number) => measured(value, 'GRAM');
    const macros = (values: EnergyAndMacros) => t('diary.settings.macros', {
      protein: grams(values.protein ?? 0), carbohydrates: grams(values.carbohydrates ?? 0), fat: grams(values.fat ?? 0)});
    return {
      locale,
      kcal,
      number: (value: number) => Math.round(value).toLocaleString(locale),
      grams,
      macros,
      energyAndMacros: (values: EnergyAndMacros) => `${kcal(values.energyKcal ?? 0)} · ${macros(values)}`,
      // To the nearest ten: more would look measured.
      roughGrams: (value: number) => measured(Math.round(value / 10) * 10, 'GRAM'),
      servingsShort: (amount: number) => formatServings(amount, locale),
      measured,
      // Sizes of pieces, where half a gram matters.
      exact: (amount: number, unit: FoodOrProduct['unit']) => `${formatAmount(amount, locale)} ${unitSymbol(unit)}`,
      pieceWord,
      portionOf,
      addTo: (meal: DiaryMeal) => t(ADD_TO_KEYS[meal]),
      // Nobody has to name what they cook.
      dishName: ({title, cookedOn}: Pick<Dish, 'title' | 'cookedOn'>) =>
        title || t('diary.cooking.unnamed', {day: formatWeekdayAndDate(new XDate(cookedOn), locale)}),
    };
  }, [t, locale]);
};
