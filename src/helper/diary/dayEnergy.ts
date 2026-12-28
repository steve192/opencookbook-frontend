import {DiaryEntry} from '../../api/types/diary';
import {energyOf} from './entries';
import {isInDiary} from './dishes';

export interface PlannedMeal {
  plannedMealId: string | null;
  recipeId: number | null;
}

export interface DayEnergy {
  eaten: number;
  /** One serving of each planned meal that is not in the diary, as far as its calories are known. */
  stillPlanned: number;
  /** Whether a planned meal is left out because its calories are not known. */
  incomplete: boolean;
}

/**
 * What a day of the week plan adds up to for one person.
 *
 * @param {DiaryEntry[]} entries what they ate that day
 * @param {PlannedMeal[]} meals what is planned
 * @param {Function} servingKcal the calories of one serving of a recipe, if known
 * @return {DayEnergy} the sums
 */
export const dayEnergy = (entries: DiaryEntry[], meals: PlannedMeal[],
    servingKcal: (recipeId: number) => number | undefined): DayEnergy => {
  const open = meals.filter((meal) => !isInDiary(entries, meal));
  const known = open.map(({recipeId}) => recipeId === null ? undefined : servingKcal(recipeId));
  return {
    eaten: energyOf(entries),
    stillPlanned: known.reduce<number>((sum, kcal) => sum + (kcal ?? 0), 0),
    incomplete: known.some((kcal) => kcal === undefined),
  };
};
