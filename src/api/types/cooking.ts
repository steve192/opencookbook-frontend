/** Whether a recipe was cooked on a day (yyyy-MM-dd). */
export interface CookedDay {
  recipeId: number;
  day: string;
  cooked: boolean;
}
