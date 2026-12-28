import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon} from 'react-native-paper';
import {useRecipe} from '../../api/endpoints/recipes';
import {FoodPicture} from '../../api/types/diary';
import {titleImageUuid} from '../../helper/recipeImages';
import {useAppTheme} from '../../styles/CentralStyles';
import {RecipeImageComponent} from '../RecipeImageComponent';
import {ShoppingIcon} from '../shopping/ShoppingIcon';

interface Props {
  recipeId?: number | null;
  picture?: FoodPicture | null;
  size?: number;
}

export const RecipePhoto = ({recipeId}: {recipeId: number}) => {
  const {data: recipe} = useRecipe(recipeId);
  return <RecipeImageComponent useThumbnail uuid={recipe && titleImageUuid(recipe)} />;
};

// What something in the diary looks like: the recipe's photo, the food's icon, or a sign for neither.
export const FoodThumbnail = ({recipeId, picture, size = 44}: Props) => {
  const {colors} = useAppTheme();
  return (
    <View style={[styles.frame, {width: size, height: size, backgroundColor: colors.surfaceVariant}]}>
      {recipeId != null ?
        <RecipePhoto recipeId={recipeId} /> :
        picture ?
          <ShoppingIcon icon={picture.icon} aisle={picture.aisle} size={size * 0.62} /> :
          <Icon source="silverware-fork-knife" size={size * 0.5} color={colors.onSurfaceVariant} />}
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center'},
});
