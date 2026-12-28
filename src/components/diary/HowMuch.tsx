import React from 'react';
import {DiaryMeal} from '../../api/types/diary';
import {usualMeal} from '../../helper/diary/entries';
import {JustCaloriesDialog} from './JustCaloriesDialog';
import {PortionOf, PortionSheet} from './PortionSheet';

/** Something planned or cooked; without a recipe it is only a name. */
export interface MealToAdd extends Omit<PortionOf, 'recipeId'> {
  recipeId: number | null;
}

interface Props {
  of: MealToAdd;
  day: string;
  meal?: DiaryMeal;
  onClose: () => void;
}

// Asks how much somebody had of a meal, as far as that can be told, or for its calories.
export const HowMuch = ({of: {recipeId, ...of}, ...props}: Props) => recipeId === null ?
  <JustCaloriesDialog {...props} of={{name: of.title, plannedMealId: of.plannedMealId}} meal={props.meal ?? usualMeal(props.day)} /> :
  <PortionSheet {...props} of={{...of, recipeId}} />;
