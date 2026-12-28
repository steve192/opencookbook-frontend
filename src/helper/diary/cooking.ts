import {DiaryFood} from '../../api/types/diary';
import {CookedIngredient, CookedIngredientChange, CookedProduct, Cooking} from '../../api/types/diaryCooking';
import {amountLabel} from '../servings';

/** Amounts of a recipe are scaled, so equal ones may differ in the last digit. */
const SAME_AMOUNT = 0.001;

/** How people cook who don't say for how many. */
export const USUAL_SERVINGS = 2;

export const MOST_COOKED_SERVINGS = 100;

/**
 * @param {Cooking} dish the dish
 * @param {number[]} indexes places in the recipe's ingredients
 * @return {CookedIngredient[]} what became of those ingredients
 */
export const cookedAt = (dish: Cooking, indexes: number[]): CookedIngredient[] =>
  indexes.flatMap((index) => dish.ingredients.filter(({written}) => written?.index === index));

export const addedIn = (dish: Cooking, step: number): CookedIngredient[] =>
  dish.ingredients.filter((ingredient) => ingredient.step === step);

export const usedIngredients = (dish: Cooking): CookedIngredient[] => dish.ingredients.filter(({leftOut}) => !leftOut);

export const shownName = ({product, name}: Pick<CookedIngredient, 'product' | 'name'>): string => product?.name ?? name;

const sameAmount = ({amount, unit}: CookedIngredient, written: NonNullable<CookedIngredient['written']>): boolean =>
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
    ...(shownName(ingredient) === written.name ? [] : [written.name]),
  ].filter((part) => part !== '');
  return parts.length > 0 ? parts.join(' ') : undefined;
};

/** Where the calories of an ingredient come from, or why there are none; undefined where that makes no difference. */
export type CalorieSource = 'PRODUCT' | 'AVERAGE' | 'UNKNOWN_FOOD' | 'UNKNOWN_AMOUNT';

export const calorieSourceOf = ({product, status, warns}: CookedIngredient): CalorieSource | undefined => {
  if (status === 'RESOLVED') {
    return product ? 'PRODUCT' : 'AVERAGE';
  }
  if (!warns) {
    return undefined;
  }
  return status === 'UNLINKED' ? 'UNKNOWN_FOOD' : 'UNKNOWN_AMOUNT';
};

/** What the calories of a dish are made of. */
export interface DishSources {
  products: number;
  averages: number;
  /** The names of what is not counted. */
  missing: string[];
}

export const sourcesOf = (dish: Cooking): DishSources => {
  const all = usedIngredients(dish).map((ingredient) => ({name: shownName(ingredient), source: calorieSourceOf(ingredient)}));
  const count = (wanted: CalorieSource) => all.filter(({source}) => source === wanted).length;
  return {
    products: count('PRODUCT'),
    averages: count('AVERAGE'),
    missing: all.filter(({source}) => source === 'UNKNOWN_FOOD' || source === 'UNKNOWN_AMOUNT').map(({name}) => name),
  };
};

/** An ingredient while somebody says what goes in. */
export interface IngredientDraft extends Pick<CookedIngredient, 'name' | 'product' | 'amount' | 'unit'> {
  /** Left out where only the server can tell; null where no calories are known. */
  per100?: CookedIngredient['per100'];
}

/**
 * @param {IngredientDraft} draft an ingredient that was exchanged and not saved yet
 * @return {CalorieSource | undefined} where its calories will come from, as far as that can be told
 */
export const draftSourceOf = ({product, per100}: IngredientDraft): CalorieSource | undefined => {
  if (product) {
    return 'PRODUCT';
  }
  return per100 === undefined ? undefined : per100 ? 'AVERAGE' : 'UNKNOWN_FOOD';
};

export const asWritten = ({name, amount, unit}: NonNullable<CookedIngredient['written']>): IngredientDraft =>
  ({name, amount, unit, product: null});

const productOf = ({diaryFoodId, name, packageSize, unit}: DiaryFood): CookedProduct | null =>
  diaryFoodId === null ? null : {id: diaryFoodId, name, packageSize, unit};

/**
 * @param {IngredientDraft | undefined} draft what it was so far, whose amount stays
 * @param {DiaryFood} food what was chosen instead
 * @param {string} unit the unit of something new
 * @return {IngredientDraft} the food in its place; a product is a kind of the ingredient it is used for
 */
export const withFood = (draft: IngredientDraft | undefined, food: DiaryFood, unit: string): IngredientDraft => {
  const product = productOf(food);
  return {
    name: product && draft ? draft.name : food.name,
    product,
    per100: {energyKcal: food.nutrients.energyKcal, unit: food.unit},
    amount: draft?.amount ?? null,
    unit: draft ? draft.unit : unit,
  };
};

export const ingredientChange = ({name, product, amount, unit}: IngredientDraft, step: number | null,
    leftOut = false): CookedIngredientChange => ({name, amount, unit, diaryFoodId: product?.id ?? null, step, leftOut});
