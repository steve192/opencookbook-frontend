import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Divider, Text} from 'react-native-paper';
import {IngredientUse, Recipe} from '../api/types/recipes';
import {amountLabel, servingFactor} from '../helper/servings';
import {CheckedIngredients} from '../helper/useCheckedIngredients';
import {shownLanguage} from '../i18n/languages';
import {useAppTheme} from '../styles/CentralStyles';
import {IngredientRow} from './IngredientRow';

interface Props {
  recipe: Pick<Recipe, 'neededIngredients' | 'servings'>;
  /** Which of its ingredients to show. */
  indexes: number[];
  scaledServings: number;
  checklist: CheckedIngredients<number>;
  greyedOut?: boolean;
  dense?: boolean;
}

// Ingredients of a recipe with their amounts, to tick off while cooking.
export const IngredientChecklist = ({recipe, indexes, scaledServings, checklist, greyedOut, dense}: Props) => {
  const {i18n} = useTranslation('translation');
  const {colors} = useAppTheme();
  const factor = servingFactor(recipe.servings, scaledServings);
  const row = (index: number, {ingredient, note, ...use}: IngredientUse) => {
    const checked = checklist.checked.has(index);
    return (
      <IngredientRow name={ingredient.name} note={note} greyedOut={greyedOut} dense={dense}
        tick={{checked, onToggle: () => checklist.toggle(index)}}
        right={
          <Text variant="labelLarge"
            style={[styles.amount, {color: checked || greyedOut ? colors.onSurfaceDisabled : colors.primaryText}, checked && styles.struck]}>
            {amountLabel(use, shownLanguage(i18n), factor)}
          </Text>} />
    );
  };
  return (
    <View>
      {indexes.map((index, position) => (
        <React.Fragment key={index}>
          {position > 0 && <Divider />}
          {row(index, recipe.neededIngredients[index])}
        </React.Fragment>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  amount: {maxWidth: '40%', textAlign: 'right', fontVariant: ['tabular-nums']},
  struck: {textDecorationLine: 'line-through'},
});
