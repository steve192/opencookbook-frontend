import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {Dish} from '../../api/types/diary';
import {potName} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';
import {HintText} from '../QuestionSection';
import {AmountField} from './AmountField';
import {dishWeightText} from './DishWeight';

interface PlateFieldsProps {
  dish: Dish;
  /** What was typed for each pot. */
  typed: string[];
  onChange: (typed: string[]) => void;
  /** Without a pot where the dish has only one. */
  label: (pot: string | undefined) => string;
}

const PlateFields = ({dish, typed, onChange, label}: PlateFieldsProps) => {
  const change = (changed: number, text: string) =>
    onChange(dish.pots.map((_, index) => index === changed ? text : typed[index] ?? ''));
  return (
    <View style={styles.fields}>
      {dish.pots.map((_, index) => (
        <AmountField key={index} wide testID={`plate-${index}`} unit="g" value={typed[index] ?? ''}
          label={label(dish.pots.length > 1 ? potName(dish, index) : undefined)} onChange={(text) => change(index, text)} />
      ))}
    </View>
  );
};

/** What was typed for each pot, by the household member whose plate it is. */
export type PlatesOfOthers = Record<number, string[]>;

interface Props {
  dish: Dish;
  plate: string[];
  onPlateChange: (typed: string[]) => void;
  others: PlatesOfOthers;
  onOthersChange: (others: PlatesOfOthers) => void;
  onWeighDish: () => void;
}

// What the scale says for their own plate and, if they fill them too, for those of their household.
export const Plates = ({dish, plate, onPlateChange, others, onOthersChange, onWeighDish}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const online = useIsOnline();
  return (
    <>
      <PlateFields dish={dish} typed={plate} onChange={onPlateChange}
        label={(pot) => pot ? t('diary.portion.onYourPlateOf', {pot}) : t('diary.portion.onYourPlate')} />
      <View style={[styles.weight, {borderColor: colors.outlineVariant}]}>
        <Text variant="bodyMedium" style={styles.weightText}>{dishWeightText(t, texts, dish)}</Text>
        <Button compact testID='weigh-dish' disabled={!online} onPress={onWeighDish}>
          {t(dish.pots.some(({source}) => source === 'WEIGHED') ? 'common.change' : 'diary.portion.weighIt')}
        </Button>
      </View>
      {dish.members.map(({id, name}) => others[id] ?
        <View key={id} style={styles.other}>
          <PlateFields dish={dish} typed={others[id]} onChange={(typed) => onOthersChange({...others, [id]: typed})}
            label={(pot) => pot ? t('diary.portion.onPlateOfOf', {name, pot}) : t('diary.portion.onPlateOf', {name})} />
          <HintText>{t('diary.portion.waitsForThem', {name})}</HintText>
        </View> :
        <Button key={id} compact icon="plus" style={styles.addOther} disabled={!online}
          onPress={() => onOthersChange({...others, [id]: []})}>
          {t('diary.portion.addPlateOf', {name})}
        </Button>)}
    </>
  );
};

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  weight: {flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingLeft: 14,
    paddingRight: 6, paddingVertical: 6},
  weightText: {flex: 1},
  other: {gap: 4},
  addOther: {alignSelf: 'flex-start'},
});
