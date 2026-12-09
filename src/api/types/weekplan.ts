export interface WeekplanDayRecipeInfo {
    /** The meal's id, kept across edits of its day; absent until the server has saved the meal. */
    id?: string;
    /** The planned recipe; absent for a spontaneous meal. */
    recipeId?: number;
    title: string;
    type: 'SIMPLE_RECIPE' | 'NORMAL_RECIPE'
    titleImageUuid?: string;
    /** Servings cooked; null for leftovers. Sent as null, the recipe's own servings. */
    servings?: number | null;
    /** The day (yyyy-MM-dd) whose cooking this meal eats the leftovers of. */
    leftoverOf?: string | null;
}

/**
 * What the weekplan endpoint accepts when a day is written back. It is a subset
 * of what it returns: the title of a saved recipe is resolved server side, and
 * only a spontaneous meal carries one of its own.
 */
export interface WeekplanDayRecipeRequest {
    id?: string;
    type: 'SIMPLE_RECIPE' | 'NORMAL_RECIPE'
    recipeId?: number;
    title?: string;
    servings?: number | null;
    leftoverOf?: string | null;
}

export interface WeekplanDay {
    day: string,
    recipes: WeekplanDayRecipeInfo[]
    /** Which plan the day belongs to; absent for your own. */
    householdId?: string | null;
    householdName?: string | null;
}
