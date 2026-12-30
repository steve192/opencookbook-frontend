import {FoodPicture, FoodUnit, UsualPortion} from './diary';
import {NutritionLineStatus, Nutrients} from './nutrition';

/** KEPT was cooked for later; FINISHED once somebody ate from it. */
export type DishState = 'COOKING' | 'KEPT' | 'FINISHED';

export interface CookedProduct {
  /** Null for one of Open Food Facts, which has its barcode instead. */
  id: number | null;
  /** Servers before level 11 leave it out. */
  openFoodFactsBarcode?: string | null;
  name: string;
  packageSize: number | null;
  /** Null where nobody said; servers before level 11 leave it out. */
  portion?: UsualPortion | null;
  unit: FoodUnit;
}

export interface WrittenIngredient {
  /** Of the recipe's ingredients. */
  index: number;
  name: string;
  amount: number | null;
  unit: string | null;
  /** What that weighs of the recipe's ingredient; null where nobody knows. Servers before level 11 leave it out. */
  grams?: number | null;
}

/** What went into a dish. */
export interface CookedIngredient {
  /** Chosen by the app, so sending one again is harmless. */
  id: string;
  name: string;
  amount: number | null;
  unit: string | null;
  note: string;
  leftOut: boolean;
  /** The step it was added in, from 0; null for one of the recipe. */
  step: number | null;
  /** Null where the average values of the ingredient count. */
  product: CookedProduct | null;
  /** Null where no calories are known. */
  per100: {energyKcal: number | null, unit: FoodUnit} | null;
  /** Of all that is used of it; null where nobody knows. */
  energyKcal: number | null;
  /** Whether its package may say something else than the average that counts. */
  worthScanning: boolean;
  /** Null for one left out. */
  status: NutritionLineStatus | null;
  /** Whether something noticeable is not counted. */
  warns: boolean;
  /** What the recipe says for these servings; null for an added one. */
  written: WrittenIngredient | null;
}

/** A dish as it is cooked. */
export interface CookedDish {
  id: number;
  /** Null for a dish without a recipe. */
  recipeId: number | null;
  /** Empty for a dish nobody named. */
  title: string;
  /** yyyy-MM-dd */
  cookedOn: string;
  servings: number;
  state: DishState;
  /** For the recipe's next time, or as a recipe where there was none. */
  remembered: boolean;
  potId: number | null;
  /** Of the whole dish, as far as they are known. */
  nutrients: Nutrients;
  ingredients: CookedIngredient[];
}

export interface RecipeDishes {
  /** What is tracked that day already. */
  current: CookedDish | null;
  /** How it was cooked the last time somebody wanted that remembered. */
  remembered: CookedDish | null;
}

export interface NewDish {
  recipeId?: number;
  /** Only without a recipe. */
  title?: string;
  servings: number;
  cookedOn: string;
  likeLastTime?: boolean;
  /** The meal of the week plan it is, only without a recipe. */
  plannedMealId?: string;
}

/** Only what somebody changed, as others at home may change the rest. */
export interface CookedDishChange extends Partial<Pick<CookedDish, 'title' | 'servings' | 'remembered'>> {
  /** Offers it every day until somebody eats from it. */
  notEatingYet?: boolean;
}

export interface CookedIngredientChange extends Pick<CookedIngredient, 'name' | 'amount' | 'unit' | 'leftOut'> {
  diaryFoodId: number | null;
  openFoodFactsBarcode: string | null;
  /** Only counts for a new one. */
  step: number | null;
}

/** Something cooked at home on an earlier day. */
export interface EarlierDish {
  /** Null for a recipe somebody only marked as cooked. */
  dishId: number | null;
  recipeId: number | null;
  title: string;
  cookedOn: string;
  picture: FoodPicture | null;
}

export interface KitchenPot {
  id: number;
  name: string;
  /** Empty. */
  grams: number;
}
