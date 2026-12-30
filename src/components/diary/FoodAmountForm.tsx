import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {DiaryMeal, FoodOrProduct} from '../../api/types/diary';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {fullName, isSavable} from '../../helper/diary/entries';
import {ChosenAmount, countedAmount, lastWeighed, sizesOf, startingAmount} from '../../helper/diary/portionSizes';
import {scaleNutrients} from '../../helper/nutrition';
import {formatAmount} from '../../helper/servings';
import {typedAmount} from '../../helper/typedNumber';
import {useAppTheme} from '../../styles/CentralStyles';
import {AmountChips, AmountChoice} from './AmountChips';
import {AmountCounter} from './AmountCounter';
import {EnergyLine} from './EnergyLine';
import {FoodThumbnail} from './FoodThumbnail';
import {MealTargetBar} from './MealTargetBar';
import {PortionSizeLink} from './PortionSizeLink';

const PER = 100;

/**
 * How much of a food somebody had. Starts over once the food has other sizes.
 *
 * @param {FoodOrProduct} food the food
 * @return {object} what was chosen, the amount that is, undefined unless it is one, what it has, whether it can be
 *   added, and the way to change it
 */
export const useFoodAmount = (food: FoodOrProduct) => {
  const {locale} = useDiaryTexts();
  const sizes = sizesOf(food);
  const known = JSON.stringify([food.packageSize, food.portion]);
  const [changed, setChanged] = useState<{of: string, chosen: ChosenAmount}>();
  const chosen = changed?.of === known ? changed.chosen : startingAmount(food, locale);
  const counted = countedAmount(chosen, sizes);
  const nutrients = counted && scaleNutrients(food.nutrients, counted.amount / PER);
  return {
    sizes, chosen, counted, nutrients,
    setChosen: (changedTo: ChosenAmount) => setChanged({of: known, chosen: changedTo}),
    savable: !!counted && !!nutrients && isSavable({amount: counted.amount, nutrients}),
  };
};

interface Props {
  food: FoodOrProduct;
  amount: ReturnType<typeof useFoodAmount>;
  day: string;
  meal: DiaryMeal;
  /** Opens the sizes of a product, where they can be changed. */
  onSizes?: () => void;
}

export const FoodAmountForm = ({food, amount, day, meal, onSizes}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();

  const {sizes, chosen, setChosen} = amount;
  const last = lastWeighed(food);
  const lastTime: AmountChoice[] = last === undefined ? [] : [{
    label: t('diary.size.lastTime', {amount: texts.exact(last, food.unit)}),
    isChosen: chosen.kind === null && typedAmount(chosen.typed) === last,
    onChoose: () => setChosen({kind: null, typed: formatAmount(last, texts.locale)}),
  }];

  return (
    <View style={styles.form}>
      <View style={styles.food}>
        <FoodThumbnail picture={food.picture} size={56} />
        <View style={styles.name}>
          <Text variant="titleMedium">{fullName(food)}</Text>
          <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>
            {t('diary.food.per100', {energy: texts.kcal(food.nutrients.energyKcal ?? 0), unit: unitSymbol(food.unit)})}
          </Text>
        </View>
      </View>
      <AmountCounter testID='diary-food-amount' autoFocus amount={chosen} sizes={sizes} unit={food.unit} onChange={setChosen} />
      <View style={styles.ways}>
        <AmountChips amount={chosen} sizes={sizes} unit={food.unit} onChange={setChosen} first={lastTime} />
        {onSizes && <PortionSizeLink portion={food.portion} unit={food.unit} onPress={onSizes} />}
      </View>
      <EnergyLine nutrients={amount.nutrients}>
        <MealTargetBar day={day} meal={meal} energyKcal={amount.nutrients?.energyKcal ?? 0} />
      </EnergyLine>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {gap: 14},
  food: {flexDirection: 'row', alignItems: 'center', gap: 14},
  name: {flex: 1, gap: 2},
  ways: {gap: 8},
});
