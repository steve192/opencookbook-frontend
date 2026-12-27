import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Checkbox, Text, TouchableRipple} from 'react-native-paper';
import {RecipeRow} from '../helper/recipeListRows';
import {useAppTheme} from '../styles/CentralStyles';
import {FavouriteHeart} from './FavouriteHeart';
import {RecipeImageComponent} from './RecipeImageComponent';

interface Props {
  recipe: RecipeRow;
  onPress: () => void;
  /** Whether it is ticked, where recipes are picked rather than opened. */
  chosen?: boolean;
  /** Whether it stays ticked. */
  fixed?: boolean;
}

// One recipe of a list to read down, such as what a search found.
export const RecipeResultRow = ({recipe, onPress, chosen, fixed}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const picking = chosen !== undefined;
  return (
    <TouchableRipple testID='recipeResult' style={styles.fill} onPress={onPress} disabled={fixed}
      accessibilityRole={picking ? 'checkbox' : 'button'} aria-checked={chosen}>
      <View style={styles.row}>
        <View style={styles.photo}><RecipeImageComponent useThumbnail uuid={recipe.coverImageUuid} /></View>
        <View style={styles.fill}>
          <Text numberOfLines={1} style={styles.title}>{recipe.title}</Text>
          {recipe.detail !== undefined &&
            <Text variant="bodySmall" numberOfLines={1} style={{color: colors.onSurfaceVariant}}>{recipe.detail}</Text>}
        </View>
        {recipe.favourite && !picking &&
          <View accessibilityLabel={t('screens.collections.isFavourite')}><FavouriteHeart size={18} /></View>}
        {picking && <Checkbox.Android status={chosen ? 'checked' : 'unchecked'} disabled={fixed} />}
      </View>
    </TouchableRipple>
  );
};

const styles = StyleSheet.create({
  fill: {flex: 1},
  row: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16},
  photo: {width: 56, height: 56, borderRadius: 12, overflow: 'hidden'},
  title: {fontWeight: 'bold'},
});
