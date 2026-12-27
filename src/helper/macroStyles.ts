import {ParseKeys, TFunction} from 'i18next';
import {Nutrients} from '../api/types/nutrition';
import {MacroStyle} from '../api/types/planning';

/** The styles a cook can ask for; balanced is what asking for none means. */
export const MACRO_STYLES: MacroStyle[] = ['LOW_CARB', 'LOW_FAT', 'HIGH_PROTEIN'];

const MACRO_STYLE_LABEL_KEYS: Record<MacroStyle, ParseKeys> = {
  BALANCED: 'screens.suggestion.macroBalanced',
  LOW_CARB: 'screens.suggestion.macroLowCarb',
  LOW_FAT: 'screens.suggestion.macroLowFat',
  HIGH_PROTEIN: 'screens.suggestion.macroHighProtein',
};

/**
 * What to call a macro style on screen, the same wherever it is asked for.
 *
 * @param {TFunction} t the translation function of the calling screen
 * @param {MacroStyle} macroStyle the style
 * @return {string} the label
 */
export const macroStyleLabel = (t: TFunction, macroStyle: MacroStyle): string =>
  t(MACRO_STYLE_LABEL_KEYS[macroStyle]);

const KCAL_PER_GRAM = {carbohydrates: 4, fat: 9, protein: 4};

/**
 * @param {Nutrients} nutrients what a recipe has, complete or it would mislead
 * @return {MacroStyle[]} the styles it is of, by the share of its energy, as the server judges it
 */
export const macroStylesOf = ({carbohydrates, fat, protein}: Nutrients): MacroStyle[] => {
  const energy = {
    carbohydrates: (carbohydrates ?? 0) * KCAL_PER_GRAM.carbohydrates,
    fat: (fat ?? 0) * KCAL_PER_GRAM.fat,
    protein: (protein ?? 0) * KCAL_PER_GRAM.protein,
  };
  const total = energy.carbohydrates + energy.fat + energy.protein;
  if (total <= 0) {
    return [];
  }
  const isOf: Partial<Record<MacroStyle, boolean>> = {
    LOW_CARB: energy.carbohydrates <= 0.26 * total,
    LOW_FAT: energy.fat <= 0.3 * total,
    HIGH_PROTEIN: energy.protein >= 0.2 * total,
  };
  return MACRO_STYLES.filter((style) => isOf[style]);
};
