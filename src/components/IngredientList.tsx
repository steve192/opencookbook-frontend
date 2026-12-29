import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text} from 'react-native-paper';
import {Recipe} from '../api/types/recipes';
import {CheckedIngredients} from '../helper/useCheckedIngredients';
import {IngredientChecklist} from './IngredientChecklist';

interface Props {
  recipe: Pick<Recipe, 'neededIngredients' | 'servings'>;
  checklist: CheckedIngredients;
  scaledServings: number;
  onScaledServingsChange: (servings: number) => void;
}

// Everything a recipe needs, for as many servings as somebody chooses.
export const IngredientList = ({recipe, checklist, scaledServings, onScaledServingsChange}: Props) => {
  const {t} = useTranslation('translation');
  return (
    <>
      <IngredientChecklist dense recipe={recipe} indexes={[...recipe.neededIngredients.keys()]} scaledServings={scaledServings}
        checklist={checklist} />
      <View style={styles.servings}>
        <IconButton animated size={28} icon="minus-circle-outline" accessibilityLabel={t('screens.recipe.servings')}
          onPress={() => scaledServings > 1 && onScaledServingsChange(scaledServings - 1)} />
        <Text variant="titleSmall">{t('screens.recipe.servingsCount', {count: scaledServings})}</Text>
        <IconButton animated size={28} icon="plus-circle-outline" accessibilityLabel={t('screens.recipe.servings')}
          onPress={() => onScaledServingsChange(scaledServings + 1)} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  servings: {justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 4, paddingTop: 8},
});
