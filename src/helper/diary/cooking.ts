import {CountedKind, FoodOrProduct, OpenDish} from '../../api/types/diary';
import {CookedIngredient, CookedIngredientChange, CookedProduct, CookedDish} from '../../api/types/diaryCooking';
import {amountLabel} from '../servings';
import {fullName, openFoodFactsBarcode} from './entries';
import {sizesOf} from './portionSizes';

/** Amounts of a recipe are scaled, so equal ones may differ in the last digit. */
const SAME_AMOUNT = 0.001;

/** How people cook who don't say for how many. */
export const USUAL_SERVINGS = 2;

export const MOST_COOKED_SERVINGS = 100;

/**
 * @param {OpenDish[] | undefined} dishes what there is to eat on a day, once known
 * @param {Function} isWanted whether a dish is of the recipe or the planned meal
 * @return {number | undefined} the one somebody is still cooking; one that is done is over
 */
export const beingCooked = (dishes: OpenDish[] | undefined, isWanted: (dish: OpenDish) => boolean): number | undefined =>
  dishes?.find((dish) => dish.state === 'COOKING' && isWanted(dish))?.dishId ?? undefined;

/**
 * @param {CookedDish} dish the dish
 * @param {number[]} indexes places in the recipe's ingredients
 * @return {CookedIngredient[]} what became of those ingredients
 */
export const cookedAt = (dish: CookedDish, indexes: number[]): CookedIngredient[] =>
  indexes.flatMap((index) => dish.ingredients.filter(({written}) => written?.index === index));

export const addedIn = (dish: CookedDish, step: number): CookedIngredient[] =>
  dish.ingredients.filter((ingredient) => ingredient.step === step);

export const usedIngredients = (dish: CookedDish): CookedIngredient[] => dish.ingredients.filter(({leftOut}) => !leftOut);

export const sameAmount = ({amount, unit}: Pick<CookedIngredient, 'amount' | 'unit'>, written: NonNullable<CookedIngredient['written']>): boolean =>
  (unit ?? '') === (written.unit ?? '') &&
  (amount === null || written.amount === null ?
    amount === written.amount :
    Math.abs(amount - written.amount) <= SAME_AMOUNT * Math.max(amount, written.amount));

/**
 * @param {CookedIngredient} ingredient what went in
 * @return {boolean} whether the recipe says something else, or nothing
 */
export const isDifferent = (ingredient: CookedIngredient): boolean => {
  const {written, leftOut, product, name} = ingredient;
  return written === null || leftOut || product !== null || name !== written.name || !sameAmount(ingredient, written);
};

/**
 * @param {CookedIngredient} ingredient what went in
 * @param {string} locale how a decimal is written
 * @return {string | undefined} what the recipe says, as far as it is not the same: "400 ml", "coconut milk" or both
 */
export const writtenInstead = (ingredient: CookedIngredient, locale: string): string | undefined => {
  const {written} = ingredient;
  if (written === null) {
    return undefined;
  }
  const parts = [
    ...(sameAmount(ingredient, written) ? [] : [amountLabel(written, locale)]),
    ...(ingredient.name === written.name ? [] : [written.name]),
  ].filter((part) => part !== '');
  return parts.length > 0 ? parts.join(' ') : undefined;
};

/** Why the calories of an ingredient don't count. */
export type Missing = 'FOOD' | 'AMOUNT';

/**
 * @param {CookedIngredient} ingredient what went in
 * @return {Missing | undefined} what is not known of it; undefined where that makes no difference
 */
export const missingOf = ({status, warns}: CookedIngredient): Missing | undefined => {
  if (status === 'RESOLVED' || !warns) {
    return undefined;
  }
  return status === 'UNLINKED' ? 'FOOD' : 'AMOUNT';
};

/** More would be a list nobody reads. */
const MOST_SUGGESTED = 3;

/**
 * @param {CookedDish} dish the dish
 * @return {string[]} the names of what its calories depend on most among what is worth scanning
 */
export const scanSuggestions = (dish: CookedDish): string[] =>
  usedIngredients(dish).filter(({worthScanning, energyKcal}) => worthScanning && energyKcal !== null && energyKcal > 0)
      .sort((one, other) => other.energyKcal! - one.energyKcal!)
      .slice(0, MOST_SUGGESTED).map(({name}) => name);

export const notCounted = (dish: CookedDish): string[] =>
  usedIngredients(dish).filter((ingredient) => missingOf(ingredient) !== undefined).map(({name}) => name);

/** An ingredient while somebody says what goes in. */
export interface IngredientDraft extends Pick<CookedIngredient, 'name' | 'product' | 'amount' | 'unit'> {
  /** Left out where only the server can tell; null where no calories are known. */
  per100?: CookedIngredient['per100'];
}

export const asWritten = ({name, amount, unit}: NonNullable<CookedIngredient['written']>): IngredientDraft =>
  ({name, amount, unit, product: null});

const productOf = (food: FoodOrProduct): CookedProduct | null => food.origin === null ? null :
  {id: food.diaryFoodId, openFoodFactsBarcode: openFoodFactsBarcode(food), name: fullName(food), packageSize: food.packageSize,
    portion: food.portion, unit: food.unit};

/**
 * @param {IngredientDraft | undefined} draft what it was so far, whose amount stays unless a package says how much it holds
 * @param {FoodOrProduct} food what was chosen instead
 * @param {string} unit the unit of the food
 * @param {Function} wordOf what recipes call one of a kind
 * @return {IngredientDraft} the food in its place; a product is a kind of the ingredient it is used for
 */
export const withFood = (draft: IngredientDraft | undefined, food: FoodOrProduct, unit: string,
    wordOf: (kind: CountedKind) => string): IngredientDraft => {
  const product = productOf(food);
  const whole = product && sizesOf(product).find(({amount}) => amount === product.packageSize);
  return {
    name: product && draft ? draft.name : fullName(food),
    product,
    per100: {energyKcal: food.nutrients.energyKcal, unit: food.unit},
    ...(whole ? {amount: 1, unit: wordOf(whole.kind)} : {amount: draft?.amount ?? null, unit: draft ? draft.unit : unit}),
  };
};

/**
 * @param {IngredientDraft} draft what goes in
 * @param {FoodOrProduct} food its product, whose sizes were just changed
 * @param {Function} wordOf what recipes call one of a kind
 * @return {IngredientDraft} one of its new pieces, or the amount it was where it has none
 */
export const withSizes = (draft: IngredientDraft, food: FoodOrProduct, wordOf: (kind: CountedKind) => string): IngredientDraft => {
  const kind = food.portion?.kind;
  return {...draft, product: productOf(food), ...(kind && kind !== 'WEIGHED' ? {amount: 1, unit: wordOf(kind)} : {})};
};

export const ingredientChange = ({name, product, amount, unit}: IngredientDraft, step: number | null,
    leftOut = false): CookedIngredientChange => ({name, amount, unit, diaryFoodId: product?.id ?? null,
  openFoodFactsBarcode: product?.openFoodFactsBarcode ?? null, step, leftOut});
