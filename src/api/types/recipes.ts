import {NutritionSummary} from './nutrition';

export interface Ingredient {
    id?: number
    name: string
}

export interface IngredientUse {
    ingredient: Ingredient
    amount: number | null
    unit: string
    /** What the line says beside its food ("weich"), shown after the name; empty where it says nothing. */
    note: string
}

export interface RecipeImage {
    uuid: string
}

export type RecipeDiet = 'VEGAN' | 'VEGETARIAN' | 'MEAT';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK' | 'DESSERT';

/** What a recipe is when it is not a dish of its own; neither is planned or suggested as a meal. */
export type DishRole = 'SIDE' | 'COMPONENT';

export interface Recipe {
    id?: number
    title: string;
    neededIngredients: IngredientUse[];
    preparationSteps: string[];
    images: RecipeImage[];
    servings: number;
    /** Only from a server without collections, which stores them with the recipe: saving hands them back. */
    recipeGroups?: RecipeGroup[];
    recipeSource?: string;
    /** One for everybody who reads the recipe; saved on its own, never with the recipe. */
    note?: string | null;
    // The server stores these and accepts them back on every write. Leaving them off the
    // client type meant the app sent null for all three, so saving a recipe erased the
    // times an import had found for it.
    preparationTime?: number | null;
    totalTime?: number | null;
    recipeType?: RecipeDiet | null;
    /** Empty while nobody has said which meals this suits, which keeps it eligible for all but breakfast. */
    mealTypes?: MealType[];
    /** Null for a dish. */
    dishRole?: DishRole | null;
    /** Absent where the instance does not estimate nutrition. */
    nutrition?: NutritionSummary | null;
    /** Whether you may edit it; absent where nobody in particular is reading, as in a share. */
    mine?: boolean | null;
    /** Who wrote it, for a recipe read through a household. Absent for your own. */
    ownerDisplayName?: string | null;
    /** Your households whose cookbook shows it; only in the cookbook listing. */
    householdIds?: string[];
    /** Whether it is one of your favourites, also when it is somebody else's. */
    favourite?: boolean;
    /** The last day (yyyy-MM-dd) you or somebody you cook with cooked it. */
    lastCookedOn?: string | null;
}

/** A recipe as written back; only the editor says how its ingredients were typed. */
export interface RecipeWrite extends Recipe {
  ingredientEntry?: 'TEXT' | 'FIELDS';
}

/** A recipe website is saved; text and Instagram posts come back as an unsaved draft. */
export interface RecipeImport {
    recipe: Recipe;
    saved: boolean;
}

export interface RecipeGroup {
    id: number;
    title: string;
}

/** What deleting a recipe would take with it. */
export interface RecipeDeletionImpact {
  households: number;
  plannedMeals: number;
}
