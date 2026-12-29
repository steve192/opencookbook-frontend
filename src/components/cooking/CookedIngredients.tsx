import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Divider, Icon, IconButton, Text, TouchableRipple} from 'react-native-paper';
import {CookedIngredient} from '../../api/types/diaryCooking';
import {isDifferent, missingOf, writtenInstead} from '../../helper/diary/cooking';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {amountLabel} from '../../helper/servings';
import {CheckedIngredients} from '../../helper/useCheckedIngredients';
import {useAppTheme} from '../../styles/CentralStyles';
import {IngredientNote} from '../IngredientNote';
import {CalorieLines} from './CalorieLines';
import {CookingHint} from './CookingHint';

interface Actions {
  onChange: (ingredient: CookedIngredient) => void;
  onScan: (ingredient: CookedIngredient) => void;
}

interface RowProps extends Actions {
  ingredient: CookedIngredient;
  hasRecipe: boolean;
  /** Left out where nothing is ticked off. */
  tick?: {checked: boolean, onToggle: () => void};
}

const Row = ({ingredient, hasRecipe, tick, onChange, onScan}: RowProps) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {name, leftOut, note, product, written, energyKcal, worthScanning} = ingredient;
  const instead = writtenInstead(ingredient, texts.locale);
  const recipeSays = instead && t('diary.cooking.recipeSays', {written: instead});
  const isAdded = hasRecipe && written === null;
  const checked = tick?.checked ?? false;
  const dimmed = leftOut || checked;
  const marked = !leftOut && written !== null && isDifferent(ingredient);
  const energy = energyKcal === null ? undefined : texts.kcal(energyKcal);
  const change = () => onChange(ingredient);

  return (
    <View testID='cooked-ingredient' style={styles.row}>
      {tick &&
        <>
          <TouchableRipple borderless testID='tick-ingredient' accessibilityRole="checkbox" aria-checked={checked}
            accessibilityLabel={name} style={styles.tick} onPress={tick.onToggle}>
            <Icon source={checked ? 'check-circle' : 'circle-outline'} size={26} color={checked ? colors.primary : colors.onSurfaceVariant} />
          </TouchableRipple>
          <View style={[styles.line, {backgroundColor: colors.outlineVariant}]} />
        </>}
      <TouchableRipple testID='ingredient-name' accessibilityRole="button" style={styles.name} onPress={change}>
        <View style={styles.texts}>
          <Text variant="bodyLarge" style={[dimmed && {color: colors.onSurfaceDisabled}, dimmed && styles.struck]}>
            {name}
            <IngredientNote note={note} color={dimmed ? colors.onSurfaceDisabled : undefined} />
          </Text>
          {!leftOut &&
            <CalorieLines done={checked} product={product?.name} missing={missingOf(ingredient)}
              energy={energy && worthScanning ? t('diary.cooking.aboutEnergy', {energy}) : energy}
              more={isAdded ? t('diary.cooking.added') : recipeSays} />}
        </View>
      </TouchableRipple>
      {!leftOut && (product || worthScanning) &&
        <IconButton testID='scan-row' icon="barcode-scan" mode="contained-tonal" size={20} style={styles.scan}
          accessibilityLabel={t('diary.cooking.scanFor', {name})} onPress={() => onScan(ingredient)} />}
      <TouchableRipple borderless testID='change-ingredient' accessibilityRole="button"
        accessibilityLabel={t('diary.cooking.change', {name})} onPress={change}
        style={[styles.amount, {borderColor: marked ? colors.primary : colors.outline},
          marked && {backgroundColor: colors.primaryContainer}]}>
        <View style={styles.amountContent}>
          <Text variant="labelLarge" style={[styles.amountText, marked && {color: colors.onPrimaryContainer}]}>
            {leftOut ? t('diary.cooking.leftOut') : amountLabel(ingredient, texts.locale) || t('diary.cooking.howMuch')}
          </Text>
          <Icon source="pencil-outline" size={16} color={marked ? colors.onPrimaryContainer : colors.primaryText} />
        </View>
      </TouchableRipple>
    </View>
  );
};

interface Props extends Actions {
  ingredients: CookedIngredient[];
  /** Without a recipe, everything was added. */
  hasRecipe: boolean;
  /** Left out where nothing is ticked off. */
  checklist?: CheckedIngredients<string>;
  /** Whether to say how they can be changed. */
  explained?: boolean;
}

// What goes into a dish. The circle ticks one off, everything else in a row changes it.
export const CookedIngredients = ({ingredients, checklist, explained, ...props}: Props) => (
  <View>
    {explained && <CookingHint hasRecipe={props.hasRecipe} />}
    {ingredients.map((ingredient, index) => (
      <React.Fragment key={ingredient.id}>
        {index > 0 && <Divider />}
        <Row {...props} ingredient={ingredient}
          tick={checklist && {checked: checklist.checked.has(ingredient.id), onToggle: () => checklist.toggle(ingredient.id)}} />
      </React.Fragment>
    ))}
  </View>
);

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
  row: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56},
  tick: {width: 44, height: 44, marginLeft: -9, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  line: {width: StyleSheet.hairlineWidth, alignSelf: 'stretch', marginVertical: 10},
  name: {flex: 1},
  texts: {gap: 2, paddingVertical: 10},
  struck: {textDecorationLine: 'line-through'},
  scan: {margin: 0},
  amount: {borderRadius: 20, borderWidth: 1},
  amountContent: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 38, paddingHorizontal: 14},
  amountText: {flexShrink: 1},
  add: {alignSelf: 'flex-start'},
});
