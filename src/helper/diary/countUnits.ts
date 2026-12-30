import {CountUnit} from '../../api/types/catalogue';
import {FoodOrProduct} from '../../api/types/diary';
import {WrittenIngredient} from '../../api/types/diaryCooking';
import {comparableText} from '../ingredientMatching';
import {SizedFood} from './portionSizes';

export interface Amount {
  amount: number | null;
  unit: string | null;
}

/** As it is written in a line of a recipe, where no unit counts pieces. */
const PIECE = 'piece';

const comparableUnit = (word: string): string => comparableText(word).replace(/[./()]/g, '').trim();

const countUnitOf = (unit: string | null, units: CountUnit[]): CountUnit | undefined => {
  if (!unit?.trim()) {
    return units.find(({key}) => key === PIECE);
  }
  // "sticks" are stalks, unlike the pieces of "Stick(s)".
  return [comparableText, comparableUnit].map((comparable) =>
    units.find(({words}) => words.some((word) => comparable(word) === comparable(unit)))).find((found) => found !== undefined);
};

const hasSizeOf = ({key, sizeOf}: CountUnit, {portion, portions = []}: SizedFood): boolean =>
  portion?.kind.toLowerCase() === key || portions.some(({unitKey}) => unitKey === key || unitKey === sizeOf);

const isWholePackage = ({isPackage}: CountUnit, {packageSize}: SizedFood): boolean => isPackage && !!packageSize;

/**
 * @param {string | null} unit a unit of a recipe
 * @param {SizedFood} food the food that is used
 * @param {CountUnit[]} units those whose weight depends on the food
 * @return {boolean} whether that much of the food can be weighed: a gram always, a can only where its size is known
 */
export const fitsFood = (unit: string | null, food: SizedFood, units: CountUnit[]): boolean => {
  const counted = countUnitOf(unit, units);
  return !counted || hasSizeOf(counted, food) || isWholePackage(counted, food);
};

/**
 * @param {WrittenIngredient} written what the recipe says
 * @param {SizedFood} food what is used instead, by weight
 * @param {CountUnit[]} units those whose weight depends on the food
 * @return {Amount | undefined} the same amount of that food: its package may be another size than the recipe's can
 */
export const amountInFood = (written: WrittenIngredient, food: SizedFood & Pick<FoodOrProduct, 'unit'>, units: CountUnit[]): Amount | undefined => {
  const {amount, unit, grams} = written;
  const counted = countUnitOf(unit, units);
  if (!counted || hasSizeOf(counted, food)) {
    return {amount, unit};
  }
  if (grams && food.unit === 'GRAM') {
    return {amount: Math.max(1, Math.round(grams)), unit: 'g'};
  }
  return isWholePackage(counted, food) ? {amount, unit} : undefined;
};
