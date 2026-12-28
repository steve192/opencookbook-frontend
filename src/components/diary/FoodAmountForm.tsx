import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {DiaryFood} from '../../api/types/diary';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {uniqueBy} from '../../helper/arrays';
import {isSavable} from '../../helper/diary/entries';
import {scaleNutrients} from '../../helper/nutrition';
import {typedAmount} from '../../helper/typedNumber';
import {useAppTheme} from '../../styles/CentralStyles';
import {ChoiceChips} from '../ChoiceChips';
import {AmountField} from './AmountField';
import {EnergyLine} from './EnergyLine';
import {FoodThumbnail} from './FoodThumbnail';

const USUAL_AMOUNT = 100;

const PER = 100;

/** What people count rather than weigh. */
const PIECES = {
  piece: 'diary.food.piece',
  slice: 'diary.food.slice',
  portion: 'diary.food.portion',
} as const;

/**
 * How much of a food somebody had.
 *
 * @param {DiaryFood} food the food
 * @return {object} the typed amount, undefined unless it is one, what it has, whether it can be
 *   added, and the way to change it
 */
export const useFoodAmount = (food: DiaryFood) => {
  const [typed, setTyped] = useState(String(USUAL_AMOUNT));
  const amount = typedAmount(typed) || undefined;
  const nutrients = amount ? scaleNutrients(food.nutrients, amount / PER) : undefined;
  return {typed, setTyped, amount, nutrients, savable: !!amount && !!nutrients && isSavable({amount, nutrients})};
};

interface Props {
  food: DiaryFood;
  amount: ReturnType<typeof useFoodAmount>;
}

export const FoodAmountForm = ({food, amount}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();

  const pieces = food.portions.flatMap(({unitKey, grams}) =>
    unitKey in PIECES ? [{grams, label: `${t(PIECES[unitKey as keyof typeof PIECES])} (${texts.grams(grams)})`}] : []);
  // A package may be a single piece.
  const shortcuts = uniqueBy([
    ...pieces,
    ...(food.packageSize ? [{grams: food.packageSize,
      label: `${t('diary.food.wholePackage')} (${texts.measured(food.packageSize, food.unit)})`}] : []),
  ], ({grams}) => String(grams));

  return (
    <View style={styles.form}>
      <View style={styles.food}>
        <FoodThumbnail picture={food.picture} size={56} />
        <View style={styles.name}>
          <Text variant="titleMedium">{food.name}</Text>
          <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>
            {t('diary.food.per100', {energy: texts.kcal(food.nutrients.energyKcal ?? 0), unit: unitSymbol(food.unit)})}
          </Text>
        </View>
      </View>
      <View style={styles.amount}>
        <AmountField testID='diary-food-amount' autoFocus label={t('diary.portion.howMuch')} unit={unitSymbol(food.unit)}
          value={amount.typed} onChange={amount.setTyped} />
      </View>
      {shortcuts.length > 0 &&
        <ChoiceChips compact values={shortcuts.map(({grams}) => grams)} isChosen={(grams) => grams === amount.amount}
          label={(grams) => shortcuts.find((shortcut) => shortcut.grams === grams)!.label}
          onToggle={(grams) => amount.setTyped(String(grams))} />}
      <EnergyLine nutrients={amount.nutrients} />
    </View>
  );
};

const styles = StyleSheet.create({
  form: {gap: 14},
  food: {flexDirection: 'row', alignItems: 'center', gap: 14},
  name: {flex: 1, gap: 2},
  // The field grows along a row.
  amount: {flexDirection: 'row'},
});
