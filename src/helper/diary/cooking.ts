import {CountUnit} from '../../api/types/catalogue';
import {FoodOrProduct, FoodUnit, OpenDish} from '../../api/types/diary';
import {CookedIngredient, CookedIngredientChange, CookedProduct, CookedDish, WrittenIngredient} from '../../api/types/diaryCooking';
import {amountLabel} from '../servings';
import {Amount, amountInFood, fitsFood} from './countUnits';
import {fullName, openFoodFactsBarcode} from './entries';
import {kindOfUnit, PieceWord, SizedFood, sizesOf} from './portionSizes';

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

export const sameAmount = ({amount, unit}: Amount, written: Amount): boolean =>
  (unit ?? '') === (written.unit ?? '') &&
  (amount === null || written.amount === null ?
    amount === written.amount :
    Math.abs(amount - written.amount) <= SAME_AMOUNT * Math.max(amount, written.amount));

/**
 * @param {Amount} used how much went in
 * @param {string} locale how a decimal is written
 * @return {string} "400 g" or "Prise"; empty where only a gram or millilitre waits for its amount
 */
export const usedAmountLabel = (used: Amount, locale: string): string =>
  used.amount === null && (used.unit === 'g' || used.unit === 'ml') ? '' : amountLabel(used, locale);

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
  /** What pieces of a plain food weigh that was just chosen. */
  portions?: FoodOrProduct['portions'];
}

/** How units are written, and which depend on the food. */
export interface UnitTexts {
  symbol: (unit: FoodUnit) => string;
  pieceWord: PieceWord;
  countUnits: CountUnit[];
}

export const asWritten = ({name, amount, unit}: WrittenIngredient): IngredientDraft =>
  ({name, amount, unit, product: null});

const productOf = (food: FoodOrProduct): CookedProduct | null => food.origin === null ? null :
  {id: food.diaryFoodId, openFoodFactsBarcode: openFoodFactsBarcode(food), name: fullName(food), packageSize: food.packageSize,
    portion: food.portion, unit: food.unit};

/**
 * @param {IngredientDraft} draft an ingredient
 * @return {SizedFood | undefined} what was chosen for it; undefined for what only the server knows
 */
export const chosenFood = ({product, portions, per100}: IngredientDraft): SizedFood & Pick<FoodOrProduct, 'unit'> | undefined =>
  product ?? (portions && per100 ? {packageSize: null, portions, unit: per100.unit} : undefined);

// What it was, as long as the food can be counted like that; else what it weighed in the recipe, or no amount.
const amountFor = (draft: IngredientDraft, food: FoodOrProduct, written: WrittenIngredient | null | undefined, units: UnitTexts): Amount => {
  const isUnmeasured = draft.amount === null && !draft.unit;
  if (isUnmeasured || fitsFood(draft.unit, food, units.countUnits)) {
    return {amount: draft.amount, unit: draft.unit};
  }
  const times = written?.amount && draft.amount && draft.unit === written.unit ? draft.amount / written.amount : 1;
  return (written && amountInFood({...written, grams: written.grams && written.grams * times}, food, units.countUnits)) ??
    {amount: null, unit: units.symbol(food.unit)};
};

/**
 * @param {IngredientDraft | undefined} draft what it was so far, whose amount stays unless a package says how much it holds
 * @param {FoodOrProduct} food what was chosen instead
 * @param {WrittenIngredient | null | undefined} written what the recipe says, if it does
 * @param {UnitTexts} units the words for units
 * @return {IngredientDraft} the food in its place; a product is a kind of the ingredient it is used for
 */
export const withFood = (draft: IngredientDraft | undefined, food: FoodOrProduct,
    written: WrittenIngredient | null | undefined, units: UnitTexts): IngredientDraft => {
  const product = productOf(food);
  const whole = product && sizesOf(product).find(({amount}) => amount === product.packageSize);
  return {
    name: product && draft ? draft.name : fullName(food),
    product,
    per100: {energyKcal: food.nutrients.energyKcal, unit: food.unit},
    ...(product ? {} : {portions: food.portions}),
    ...(whole ? {amount: 1, unit: units.pieceWord(whole.kind, 1)} :
      draft ? amountFor(draft, food, written, units) : {amount: null, unit: units.symbol(food.unit)}),
  };
};

/**
 * @param {IngredientDraft} draft what goes in
 * @param {FoodOrProduct} food its product, whose sizes were just changed
 * @param {WrittenIngredient | null | undefined} written what the recipe says, if it does
 * @param {UnitTexts} units the words for units
 * @return {IngredientDraft} one of its new pieces, or the amount it was where it counts them already or has none
 */
export const withSizes = (draft: IngredientDraft, food: FoodOrProduct,
    written: WrittenIngredient | null | undefined, units: UnitTexts): IngredientDraft => {
  const kind = food.portion?.kind;
  const isNew = kind && kind !== 'WEIGHED' && kind !== kindOfUnit(draft.unit, sizesOf(food), units.pieceWord);
  return {...draft, product: productOf(food), ...(isNew ? {amount: 1, unit: units.pieceWord(kind, 1)} : amountFor(draft, food, written, units))};
};

export const ingredientChange = ({name, product, amount, unit}: IngredientDraft, step: number | null,
    leftOut = false): CookedIngredientChange => ({name, amount, unit, diaryFoodId: product?.id ?? null,
  openFoodFactsBarcode: product?.openFoodFactsBarcode ?? null, step, leftOut});
