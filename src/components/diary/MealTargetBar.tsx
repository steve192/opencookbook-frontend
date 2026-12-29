import React from 'react';
import {useTranslation} from 'react-i18next';
import {DiaryMeal} from '../../api/types/diary';
import {energyOf} from '../../helper/diary/entries';
import {mealTargetOf, targetOn} from '../../helper/diary/targets';
import {useDiaryDay} from '../../helper/diary/useDiary';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {mealTypeLabel} from '../../helper/mealTypes';
import {NutrientBar} from './NutrientBar';

interface Props {
  day: string;
  meal: DiaryMeal;
  /** What would be added, or is changed to. */
  energyKcal: number;
  /** The entry that is changed, which must not count twice. */
  changedId?: string;
}

// What a meal comes to with this, against its share of the day. Nothing where the day isn't divided.
export const MealTargetBar = ({day, meal, energyKcal, changedId}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const meals = useDiaryMeals();
  const {entries, targets} = useDiaryDay(day);
  const target = mealTargetOf(targetOn(targets, day), meal, meals)?.energyKcal;
  if (!target || !entries) {
    return null;
  }
  const eaten = energyOf(entries.filter((entry) => entry.meal === meal && entry.id !== changedId)) + energyKcal;
  return <NutrientBar label={mealTypeLabel(t, meal)} progress={eaten / target}
    value={t('diary.day.of', {eaten: texts.number(eaten), target: texts.kcal(target)})} />;
};
