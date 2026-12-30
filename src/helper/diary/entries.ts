import {CountedKind, DiaryEntry, DiaryMeal, FoodOrProduct} from '../../api/types/diary';
import {Nutrients} from '../../api/types/nutrition';
import {DiaryChange} from '../../redux/features/diarySlice';
import {mealTypeAt} from '../mealTypes';
import {scaleNutrients} from '../nutrition';
import {todayKey} from '../weekplan';
import {EnergyAndMacros} from './macros';

export const DIARY_MEALS: DiaryMeal[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];

export const NO_NUTRIENTS: Nutrients = {
  energyKcal: null, energyKj: null, fat: null, saturatedFat: null, carbohydrates: null, sugar: null, fibre: null,
  protein: null, salt: null,
};

const NUTRIENT_KEYS = Object.keys(NO_NUTRIENTS) as (keyof Nutrients)[];

export const withoutEntry = (entries: DiaryEntry[], id: string): DiaryEntry[] =>
  entries.filter((entry) => entry.id !== id);

/**
 * @param {DiaryEntry[]} entries the entries so far
 * @param {DiaryEntry} saved a new entry, or a changed one
 * @return {DiaryEntry[]} the entries with it, a changed one at its old place
 */
export const withEntry = (entries: DiaryEntry[], saved: DiaryEntry): DiaryEntry[] =>
  entries.some(({id}) => id === saved.id) ?
    entries.map((entry) => entry.id === saved.id ? saved : entry) :
    [...entries, saved];

/**
 * @param {DiaryEntry[]} entries what the server knows
 * @param {DiaryChange[]} unsent what it doesn't know yet, oldest first
 * @return {DiaryEntry[]} the diary as its owner left it
 */
export const withUnsent = (entries: DiaryEntry[], unsent: DiaryChange[]): DiaryEntry[] =>
  unsent.reduce((changed, change) =>
    change.kind === 'SAVE' ? withEntry(changed, change.entry) : withoutEntry(changed, change.id), entries);

/**
 * @param {Nutrients[]} all what to add up
 * @return {Nutrients} the sums, each over those that know it; null where none does
 */
export const sumOf = (all: Nutrients[]): Nutrients => {
  const sums = {...NO_NUTRIENTS};
  for (const nutrients of all) {
    for (const key of NUTRIENT_KEYS) {
      const value = nutrients[key];
      if (value !== null) {
        sums[key] = (sums[key] ?? 0) + value;
      }
    }
  }
  return sums;
};

export const energyOf = (entries: DiaryEntry[]): number =>
  sumOf(entries.map(({nutrients}) => nutrients)).energyKcal ?? 0;

/** An entry before it has an id. */
export type NewDiaryEntry = Omit<DiaryEntry, 'id'>;

/** An amount to save, in grams or millilitres unless it is servings. Weighed without a count. */
export interface CountedAmount {
  amount: number;
  count?: number | null;
  countedAs?: CountedKind | null;
}

export const withAmount = <T extends NewDiaryEntry>(entry: T, {amount, count = null, countedAs = null}: CountedAmount): T =>
  entry.amount === null ? entry :
    {...entry, amount, count, countedAs, nutrients: scaleNutrients(entry.nutrients, amount / entry.amount)};

// For an entry whose values were typed.
export const withValues = <T extends NewDiaryEntry>(entry: T, values: EnergyAndMacros): T =>
  ({...entry, nutrients: {...entry.nutrients, ...values}});

const NOTHING = {
  amount: null, unit: null, count: null, countedAs: null, nutrients: NO_NUTRIENTS, recipeId: null, catalogueFoodId: null, diaryFoodId: null,
  openFoodFactsBarcode: null,
  plannedMealId: null, dishId: null, picture: null,
};

export const caloriesEntry = (name: string, values: EnergyAndMacros, day: string, meal: DiaryMeal): NewDiaryEntry =>
  ({...NOTHING, name, day, meal, nutrients: {...NO_NUTRIENTS, ...values}});

/**
 * @param {FoodOrProduct} food the food
 * @return {string | null} its barcode where it is from Open Food Facts, whose products have no other id
 */
export const openFoodFactsBarcode = ({origin, barcode}: Pick<FoodOrProduct, 'origin' | 'barcode'>): string | null =>
  origin === 'OPEN_FOOD_FACTS' ? barcode : null;

// With its brand, for where there is only one line.
export const fullName = ({brand, name}: Pick<FoodOrProduct, 'brand' | 'name'>): string => brand ? `${brand} ${name}` : name;

export const foodEntry = (food: FoodOrProduct, {amount, count = null, countedAs = null}: CountedAmount, nutrients: Nutrients, day: string, meal: DiaryMeal):
    NewDiaryEntry => ({
  ...NOTHING, name: fullName(food), day, meal, amount, count, countedAs, unit: food.unit, nutrients, picture: food.picture,
  // A product linked to a plain food is still that product.
  catalogueFoodId: food.diaryFoodId === null ? food.catalogueFoodId : null, diaryFoodId: food.diaryFoodId,
  openFoodFactsBarcode: openFoodFactsBarcode(food),
});

/** Something cooked that is eaten. */
export type Eaten = Pick<DiaryEntry, 'name' | 'recipeId' | 'dishId' | 'plannedMealId'>;

export const dishEntry = (eaten: Eaten, amount: number, unit: 'SERVING' | 'GRAM', nutrients: Nutrients, day: string,
    meal: DiaryMeal): NewDiaryEntry => ({...NOTHING, ...eaten, amount, unit, nutrients, day, meal});

/**
 * @param {DiaryEntry} entry something eaten before
 * @param {string} day when it is eaten again
 * @param {DiaryMeal} meal at which meal
 * @return {DiaryEntry} the same again, no longer tied to a planned meal, nor to a dish whose recipe may have been cooked since
 */
export const hadAgain = ({id: _id, ...entry}: DiaryEntry, day: string, meal: DiaryMeal): NewDiaryEntry =>
  ({...entry, day, meal, plannedMealId: null, dishId: entry.recipeId === null ? entry.dishId : null});

const SNACK_FROM_HOUR = 15;
const SNACK_UNTIL_HOUR = 17;

export const mealAt = (hour: number): DiaryMeal =>
  hour >= SNACK_FROM_HOUR && hour < SNACK_UNTIL_HOUR ? 'SNACK' : mealTypeAt(hour);

// The snack is between lunch and dinner, though it is listed last.
const IN_DAY_ORDER: DiaryMeal[] = ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'];

// The meal itself, or the next one somebody eats.
const nextOf = (meals: DiaryMeal[], meal: DiaryMeal): DiaryMeal => {
  const from = IN_DAY_ORDER.indexOf(meal);
  return IN_DAY_ORDER.slice(from).find((each) => meals.includes(each)) ??
    IN_DAY_ORDER.findLast((each) => meals.includes(each))!;
};

/**
 * @param {string} day the day something is added to
 * @param {DiaryMeal[]} meals the ones somebody eats
 * @return {DiaryMeal} the meal it probably was; for another day than today, the one with the most to add
 */
export const usualMeal = (day: string, meals: DiaryMeal[]): DiaryMeal =>
  nextOf(meals, day === todayKey() ? mealAt(new Date().getHours()) : 'DINNER');

/** The server's limits. */
export const MOST_KCAL = 20_000;
export const MOST_AMOUNT = 100_000;

/**
 * @param {object} entry the amount and values of a new or changed entry
 * @return {boolean} whether the server takes it, which it only says once nobody waits for it any more
 */
export const isSavable = ({amount, nutrients: {energyKcal}}: Pick<DiaryEntry, 'amount' | 'nutrients'>): boolean =>
  (amount === null || (amount > 0 && amount <= MOST_AMOUNT)) && energyKcal !== null && energyKcal <= MOST_KCAL;
