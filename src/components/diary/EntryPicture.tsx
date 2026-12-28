import React from 'react';
import {Image, ImageSourcePropType, StyleSheet, View} from 'react-native';
import {DiaryEntry} from '../../api/types/diary';
import {useAppTheme} from '../../styles/CentralStyles';
import {ShoppingIcon} from '../shopping/ShoppingIcon';
import {RecipePhoto} from './FoodThumbnail';

// Generated when Metro starts (see metro.config.js), so it is required rather than imported.
export const DIARY_PICTURES: Record<'disappointed_face' | 'fork_and_knife_with_plate', ImageSourcePropType> =
  require('./diaryPictures.generated');

const ICON_SHARE = 0.56;

interface Props {
  entry: DiaryEntry;
  size: number;
}

// Something in the diary, large and round: the recipe's photo, the food's icon, or a plate for what has neither.
export const EntryPicture = ({entry: {recipeId, picture}, size}: Props) => {
  const {colors} = useAppTheme();
  const iconSize = size * ICON_SHARE;
  return (
    <View style={[styles.disc, {width: size, height: size, borderRadius: size / 2, borderColor: colors.primary,
      backgroundColor: colors.primaryContainer}]}>
      {recipeId !== null ?
        <RecipePhoto recipeId={recipeId} /> :
        picture ?
          <ShoppingIcon icon={picture.icon} aisle={picture.aisle} size={iconSize} /> :
          <Image source={DIARY_PICTURES.fork_and_knife_with_plate} style={{width: iconSize, height: iconSize}} />}
    </View>
  );
};

const styles = StyleSheet.create({
  disc: {overflow: 'hidden', borderWidth: 4, alignItems: 'center', justifyContent: 'center'},
});
