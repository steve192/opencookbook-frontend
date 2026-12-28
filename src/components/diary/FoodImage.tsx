import React from 'react';
import {useRecipe} from '../../api/endpoints/recipes';
import {FoodPicture} from '../../api/types/diary';
import {titleImageUuid} from '../../helper/recipeImages';
import {RecipeImageComponent} from '../RecipeImageComponent';
import {ShoppingIcon} from '../shopping/ShoppingIcon';

const RecipePhoto = ({recipeId}: {recipeId: number}) => {
  const {data: recipe} = useRecipe(recipeId);
  return <RecipeImageComponent useThumbnail uuid={recipe && titleImageUuid(recipe)} />;
};

interface Props {
  recipeId?: number | null;
  picture?: FoodPicture | null;
  iconSize: number;
  /** For what has neither. */
  fallback: React.ReactNode;
}

// What something in the diary looks like, to be framed: the recipe's photo or the food's icon.
export const FoodImage = ({recipeId, picture, iconSize, fallback}: Props) => {
  if (recipeId != null) {
    return <RecipePhoto recipeId={recipeId} />;
  }
  return picture ? <ShoppingIcon icon={picture.icon} aisle={picture.aisle} size={iconSize} /> : fallback;
};
