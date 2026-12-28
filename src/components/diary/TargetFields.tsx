import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {DiaryTarget} from '../../api/types/diary';
import {isAllowedKcal, LOWEST_KCAL} from '../../helper/diary/energyNeed';
import {MACROS} from '../../helper/diary/macros';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {typedAmount} from '../../helper/typedNumber';
import {HintText} from '../QuestionSection';
import {AmountField} from './AmountField';

const FIELDS = [
  {key: 'energyKcal', label: 'diary.calories.label', unit: 'kcal'},
  ...MACROS.map((macro) => ({...macro, unit: 'g'} as const)),
] as const;

export type TypedTarget = Record<keyof DiaryTarget, string>;

export const typedTargetOf = (target: DiaryTarget | undefined): TypedTarget => {
  const text = (value: number | null | undefined) => value == null ? '' : String(Math.round(value));
  return {energyKcal: text(target?.energyKcal), protein: text(target?.protein), fat: text(target?.fat),
    carbohydrates: text(target?.carbohydrates)};
};

/**
 * @param {TypedTarget} typed what stands in the fields
 * @return {DiaryTarget | undefined} the target, unless its calories are too few or too many
 */
export const targetFrom = (typed: TypedTarget): DiaryTarget | undefined => {
  const energyKcal = typedAmount(typed.energyKcal);
  const grams = (text: string) => typedAmount(text) || null;
  return energyKcal !== undefined && isAllowedKcal(energyKcal) ?
    {energyKcal, protein: grams(typed.protein), fat: grams(typed.fat), carbohydrates: grams(typed.carbohydrates)} :
    undefined;
};

interface Props {
  typed: TypedTarget;
  onChange: (typed: TypedTarget) => void;
}

// Somebody's own numbers. Only the calories have to be there.
export const TargetFields = ({typed, onChange}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  return (
    <>
      <View style={styles.fields}>
        {FIELDS.map(({key, label, unit}) => (
          <AmountField key={key} testID={`target-${key}`} label={t(label)} unit={unit} value={typed[key]}
            onChange={(text) => onChange({...typed, [key]: text})} />
        ))}
      </View>
      <HintText>{t('diary.target.limits', {lowest: texts.number(LOWEST_KCAL)})}</HintText>
    </>
  );
};

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
});
