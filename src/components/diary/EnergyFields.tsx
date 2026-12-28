import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {EnergyAndMacros, MACROS} from '../../helper/diary/macros';
import {typedAmount} from '../../helper/typedNumber';
import {AmountField} from './AmountField';

const FIELDS = [
  {key: 'energyKcal', label: 'diary.calories.label', unit: 'kcal'},
  ...MACROS.map((macro) => ({...macro, unit: 'g'} as const)),
] as const;

export type TypedEnergy = Record<keyof EnergyAndMacros, string>;

export const typedEnergyOf = (values: EnergyAndMacros | undefined): TypedEnergy => {
  const text = (value: number | null | undefined) => value == null ? '' : String(Math.round(value));
  return {energyKcal: text(values?.energyKcal), protein: text(values?.protein), fat: text(values?.fat),
    carbohydrates: text(values?.carbohydrates)};
};

/**
 * @param {TypedEnergy} typed what stands in the fields
 * @return {EnergyAndMacros | undefined} the values, undefined without calories
 */
export const energyFrom = (typed: TypedEnergy): EnergyAndMacros & {energyKcal: number} | undefined => {
  const energyKcal = typedAmount(typed.energyKcal);
  const grams = (text: string) => typedAmount(text) ?? null;
  return energyKcal ?
    {energyKcal, protein: grams(typed.protein), fat: grams(typed.fat), carbohydrates: grams(typed.carbohydrates)} :
    undefined;
};

interface Props {
  typed: TypedEnergy;
  onChange: (typed: TypedEnergy) => void;
  autoFocus?: boolean;
}

// Calories, and what they consist of for whoever knows it.
export const EnergyFields = ({typed, onChange, autoFocus}: Props) => {
  const {t} = useTranslation('translation');
  return (
    <View style={styles.fields}>
      {FIELDS.map(({key, label, unit}) => (
        <AmountField key={key} testID={`energy-${key}`} autoFocus={autoFocus && key === 'energyKcal'} label={t(label)} unit={unit}
          value={typed[key]} onChange={(text) => onChange({...typed, [key]: text})} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
});
