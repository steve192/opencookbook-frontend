import {MacroStyle} from './planning';
import {MealType, RecipeDiet} from './recipes';

/** What a recipe has to meet, all of it: while searching, and to be in a collection that fills itself. */
export interface RecipeFilters {
  maxMinutes: number | null;
  /** A recipe has to be marked for one of them. */
  mealTypes: MealType[];
  diet: RecipeDiet | null;
  /** Words the ingredients have to contain. */
  ingredients: string[];
  favourite: boolean;
  /** Not cooked for a long time, or never. */
  longNotCooked: boolean;
  /** Per serving, in kcal. */
  maxCalories: number | null;
  macroStyle: MacroStyle | null;
  /** Collections filled by hand. */
  collectionIds: number[];
  /** Whether a recipe has to be in all of them, or in any. */
  inEveryCollection: boolean;
}

export interface CollectionSettings {
  title: string;
  onStartPage: boolean;
  /** Null for a collection filled by hand. */
  rule: RecipeFilters | null;
  /** Your households not to show it in. */
  hiddenInHouseholdIds: string[];
}

export interface RecipeCollection extends Omit<CollectionSettings, 'hiddenInHouseholdIds'> {
  id: number;
  /** Those you can read; empty with a rule. */
  recipeIds: number[];
  /** Whether you may change it. */
  mine: boolean;
  /** Null for your own. */
  ownerDisplayName: string | null;
  /** Your households showing it. */
  householdIds: string[];
  /** Null unless it is yours. */
  hiddenInHouseholdIds: string[] | null;
}

/** Ingredients that are all the same food, and everything it is called. */
export interface IngredientNames {
  ingredientIds: number[];
  names: string[];
}
