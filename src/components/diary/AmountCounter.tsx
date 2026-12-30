import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text, TextInput} from 'react-native-paper';
import {FoodUnit} from '../../api/types/diary';
import {capitalised} from '../../helper/capitalised';
import {ChosenAmount, countedAmount, Size} from '../../helper/diary/portionSizes';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatAmount} from '../../helper/servings';
import {typedAmount} from '../../helper/typedNumber';
import {useAppTheme} from '../../styles/CentralStyles';
import {AmountField} from './AmountField';

interface Props {
  amount: ChosenAmount;
  sizes: Size[];
  unit: FoodUnit;
  onChange: (amount: ChosenAmount) => void;
  /** Opens the keyboard for something to weigh; pieces are counted by tapping. */
  autoFocus?: boolean;
  testID?: string;
}

// So many pieces of something, one more or less at a tap, or its weight.
export const AmountCounter = ({amount, sizes, unit, onChange, autoFocus, testID}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {typed, kind} = amount;
  const change = (text: string) => onChange({kind, typed: text});
  if (kind === null) {
    return (
      <View style={styles.row}>
        <AmountField testID={testID} autoFocus={autoFocus} label={t('diary.portion.howMuch')} unit={unitSymbol(unit)} value={typed} onChange={change} />
      </View>
    );
  }
  const count = typedAmount(typed) ?? 0;
  const counted = countedAmount(amount, sizes);
  const step = (steps: number) => () => change(formatAmount(Math.max(1, count + steps), texts.locale));
  return (
    <View>
      <View style={styles.row}>
        <IconButton testID='count-less' icon="minus" mode="contained-tonal" size={26} disabled={count <= 1} accessibilityLabel={t('diary.size.fewer')}
          onPress={step(-1)} />
        <TextInput testID={testID} mode="outlined" style={styles.field} contentStyle={styles.count} label={capitalised(texts.pieceWord(kind, 2))}
          value={typed} onChangeText={change} keyboardType="decimal-pad" selectTextOnFocus />
        <IconButton testID='count-more' icon="plus" mode="contained-tonal" size={26} accessibilityLabel={t('diary.size.more')} onPress={step(1)} />
      </View>
      <Text variant="bodySmall" style={[styles.equals, {color: colors.onSurfaceVariant}]}>
        {counted ? t('diary.size.equals', {amount: texts.exact(counted.amount, unit)}) : ' '}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 4},
  field: {flex: 1},
  count: {textAlign: 'center', fontSize: 22},
  equals: {textAlign: 'center', marginTop: 6},
});
