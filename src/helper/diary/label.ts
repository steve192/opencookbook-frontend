import {ProductDraft} from '../../api/types/diary';
import {Nutrients} from '../../api/types/nutrition';
import {KCAL_PER_GRAM, NUTRIENT_ROWS} from '../nutrition';
import {textOfNumber} from '../typedNumber';
import {NO_NUTRIENTS} from './entries';

export type LabelKey = Exclude<keyof Nutrients, 'energyKj'>;

export type LabelValues = Partial<Record<LabelKey, number>>;

export type LabelTexts = Partial<Record<LabelKey, string>>;

/** Fibre is the only value a label may leave out. */
const MANDATORY: LabelKey[] = ['energyKcal', 'fat', 'saturatedFat', 'carbohydrates', 'sugar', 'protein', 'salt'];

const PURE_FAT_KCAL = 900;

/** Alcohol and sweeteners count differently, so this only asks. */
const TOLERATED_DIFFERENCE = 0.2;

export type LabelProblem = 'tooMuchEnergy' | 'saturatedAboveFat' | 'sugarAboveCarbohydrates' | 'tooMuchAltogether';

/**
 * @param {LabelTexts} typed what somebody typed, which counts more than anything read
 * @param {Nutrients | undefined} nutrients the values of a photo or of the product so far
 * @param {string} locale for the decimal mark
 * @return {LabelTexts} what the fields show
 */
export const labelTexts = (typed: LabelTexts, nutrients: Nutrients | undefined, locale: string): LabelTexts => ({
  ...Object.fromEntries(NUTRIENT_ROWS.map(({key}) => {
    const value = nutrients?.[key] ?? null;
    return [key, value === null ? '' : textOfNumber(value, locale)];
  })),
  ...typed,
});

/**
 * @param {object} typed what somebody typed into some fields
 * @return {object} the same without the fields emptied again, for a new photo to fill them
 */
export const withoutEmptied = <T extends Record<string, string>>(typed: T): Partial<T> =>
  Object.fromEntries(Object.entries(typed).filter(([, text]) => text.trim() !== '')) as Partial<T>;

export const isComplete = (values: LabelValues): boolean => MANDATORY.every((key) => values[key] !== undefined);

/**
 * @param {LabelValues} values what was typed so far, per 100
 * @param {string} unit g or ml; 100 ml may weigh more than 100 g
 * @return {LabelProblem | undefined} what no label can say, if there is something
 */
export const labelProblem = (values: LabelValues, unit: ProductDraft['unit']): LabelProblem | undefined => {
  const {energyKcal = 0, fat, saturatedFat = 0, carbohydrates, sugar = 0, protein = 0, salt = 0, fibre = 0} = values;
  if (energyKcal > PURE_FAT_KCAL) {
    return 'tooMuchEnergy';
  }
  if (fat !== undefined && saturatedFat > fat) {
    return 'saturatedAboveFat';
  }
  if (carbohydrates !== undefined && sugar > carbohydrates) {
    return 'sugarAboveCarbohydrates';
  }
  return unit === 'GRAM' && (fat ?? 0) + (carbohydrates ?? 0) + protein + salt + fibre > 100 ?
    'tooMuchAltogether' : undefined;
};

/**
 * @param {LabelValues} values a complete label
 * @return {boolean} whether its energy is about what the rest of it adds up to
 */
export const addsUp = ({energyKcal = 0, fat = 0, carbohydrates = 0, protein = 0, fibre = 0}: LabelValues): boolean => {
  const expected = fat * KCAL_PER_GRAM.fat + carbohydrates * KCAL_PER_GRAM.carbohydrates +
    protein * KCAL_PER_GRAM.protein + fibre * KCAL_PER_GRAM.fibre;
  // Rounding alone makes a large difference between small numbers.
  return Math.abs(energyKcal - expected) <= Math.max(10, expected * TOLERATED_DIFFERENCE);
};

export const toNutrients = (values: LabelValues): Nutrients => ({...NO_NUTRIENTS, ...values});
