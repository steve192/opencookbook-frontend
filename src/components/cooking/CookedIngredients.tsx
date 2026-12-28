import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Divider, Icon, Text, TouchableRipple} from 'react-native-paper';
import {CookedIngredient} from '../../api/types/diaryCooking';
import {CalorieSource, calorieSourceOf, isDifferent, shownName, writtenInstead} from '../../helper/diary/cooking';
import {amountLabel} from '../../helper/servings';
import {CheckedIngredients} from '../../helper/useCheckedIngredients';
import {shownLanguage} from '../../i18n/languages';
import {useAppTheme} from '../../styles/CentralStyles';
import {IngredientNote} from '../IngredientNote';

const SOURCE_TEXTS = {
  PRODUCT: 'diary.cooking.product',
  AVERAGE: 'diary.cooking.averageValue',
  UNKNOWN_FOOD: 'diary.cooking.noCalories',
  UNKNOWN_AMOUNT: 'diary.cooking.amountUnclear',
} as const satisfies Record<CalorieSource, string>;

// Says at a glance whether the calories are those of a package or an average.
export const SourceLine = ({source, more}: {source: CalorieSource | undefined, more?: string}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const missing = source === 'UNKNOWN_FOOD' || source === 'UNKNOWN_AMOUNT';
  const color = missing ? colors.tertiary : colors.onSurfaceVariant;
  const text = [...(source ? [t(SOURCE_TEXTS[source])] : []), ...(more ? [more] : [])].join(' · ');
  return text !== '' && (
    <View style={styles.source}>
      {source === 'PRODUCT' && <Icon source="barcode" size={14} color={color} />}
      {missing && <Icon source="alert-circle-outline" size={14} color={color} />}
      <Text variant="bodySmall" style={[styles.sourceText, {color}]}>{text}</Text>
    </View>
  );
};

interface Props {
  ingredients: CookedIngredient[];
  /** Without a recipe, everything was added. */
  hasRecipe: boolean;
  onChange: (ingredient: CookedIngredient) => void;
  /** Left out where nothing is ticked off. */
  checklist?: CheckedIngredients<string>;
}

// What goes into a dish. Its amounts can be tapped, and the rest of a row ticks it off.
export const CookedIngredients = ({ingredients, hasRecipe, onChange, checklist}: Props) => {
  const {t, i18n} = useTranslation('translation');
  const {colors} = useAppTheme();
  const locale = shownLanguage(i18n);

  return (
    <View>
      {ingredients.map((ingredient, index) => {
        const {id, leftOut, note, written} = ingredient;
        const checked = checklist?.checked.has(id) ?? false;
        const instead = writtenInstead(ingredient, locale);
        const recipeSays = instead && t('diary.cooking.recipeSays', {written: instead});
        const hint = hasRecipe && written === null ? t('diary.cooking.added') : recipeSays;
        const amount = amountLabel(ingredient, locale) || t('diary.cooking.howMuch');
        const name = shownName(ingredient);
        const dimmed = leftOut || checked;
        const marked = !leftOut && written !== null && isDifferent(ingredient);
        return (
          <React.Fragment key={id}>
            {index > 0 && <Divider />}
            <TouchableRipple testID='cooked-ingredient' onPress={() => checklist ? checklist.toggle(id) : onChange(ingredient)}>
              <View style={styles.row}>
                {checklist &&
                  <Icon source={checked ? 'checkbox-marked' : 'checkbox-blank-outline'} size={20}
                    color={checked ? colors.primary : colors.onSurfaceVariant} />}
                <View style={styles.texts}>
                  <Text style={[dimmed && {color: colors.onSurfaceDisabled}, dimmed && styles.struck]}>
                    {name}
                    <IngredientNote note={note} color={dimmed ? colors.onSurfaceDisabled : undefined} />
                  </Text>
                  {!leftOut && <SourceLine source={calorieSourceOf(ingredient)} more={hint} />}
                </View>
                <TouchableRipple borderless testID='change-ingredient' accessibilityRole="button"
                  accessibilityLabel={t('diary.cooking.change', {name})} onPress={() => onChange(ingredient)}
                  style={[styles.amount, {backgroundColor: marked ? colors.primaryContainer : colors.surfaceVariant}]}>
                  <Text variant="labelLarge" style={{color: marked ? colors.onPrimaryContainer : colors.onSurfaceVariant}}>
                    {leftOut ? t('diary.cooking.leftOut') : amount}
                  </Text>
                </TouchableRipple>
              </View>
            </TouchableRipple>
          </React.Fragment>
        );
      })}
    </View>
  );
};

export const AddIngredientButton = ({onPress, first}: {onPress: () => void, first?: boolean}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return (
    <Button compact testID='add-ingredient' icon="plus" mode={first ? 'contained-tonal' : 'text'} textColor={colors.primaryText}
      style={!first && styles.add} onPress={onPress}>
      {t(first ? 'diary.cooking.addFirst' : 'diary.cooking.addAnother')}
    </Button>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8},
  texts: {flex: 1, gap: 2},
  struck: {textDecorationLine: 'line-through'},
  source: {flexDirection: 'row', alignItems: 'center', gap: 4},
  sourceText: {flexShrink: 1},
  amount: {borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, minWidth: 56, alignItems: 'center'},
  add: {alignSelf: 'flex-start'},
});
