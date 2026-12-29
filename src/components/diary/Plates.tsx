import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {Dish} from '../../api/types/diary';
import {plateNutrients, potName} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {typedAmount} from '../../helper/typedNumber';
import {useIsOnline} from '../../offline/useIsOnline';
import {HintText} from '../QuestionSection';
import {AmountField} from './AmountField';

export const amountsOf = (typed: string[]): number[] => typed.map((text) => typedAmount(text) ?? 0);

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

// What the scale says for their own plate.
export const OwnPlate = (props: Omit<PlateFieldsProps, 'label'>) => {
  const {t} = useTranslation('translation');
  return <PlateFields {...props} label={(pot) => pot ? t('diary.portion.onYourPlateOf', {pot}) : t('diary.portion.onYourPlate')} />;
};

/** What was typed for each pot, by the household member whose plate it is. */
export type TypedPlates = Record<number, string[]>;

interface Props {
  dish: Dish;
  plates: TypedPlates;
  onChange: (plates: TypedPlates) => void;
}

// The plates of the others at home, for whoever fills them too.
export const PlatesOfOthers = ({dish, plates, onChange}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  return dish.members.map(({id, name}) => plates[id] ?
    <View key={id} style={styles.other}>
      <PlateFields dish={dish} typed={plates[id]} onChange={(typed) => onChange({...plates, [id]: typed})}
        label={(pot) => pot ? t('diary.portion.onPlateOfOf', {name, pot}) : t('diary.portion.onPlateOf', {name})} />
      <PlateEnergy dish={dish} grams={amountsOf(plates[id])} />
      <HintText>{t('diary.portion.waitsForThem', {name})}</HintText>
    </View> :
    <Button key={id} compact icon="plus" style={styles.addOther} disabled={!online} onPress={() => onChange({...plates, [id]: []})}>
      {t('diary.portion.addPlateOf', {name})}
    </Button>);
};

const PlateEnergy = ({dish, grams}: {dish: Dish, grams: number[]}) => {
  const texts = useDiaryTexts();
  const nutrients = plateNutrients(dish.pots, grams);
  return nutrients && <HintText>{texts.energyAndMacros(nutrients)}</HintText>;
};

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  other: {gap: 4},
  addOther: {alignSelf: 'flex-start'},
});
