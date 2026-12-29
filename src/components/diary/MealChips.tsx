import React from 'react';
import {useTranslation} from 'react-i18next';
import {DiaryMeal} from '../../api/types/diary';
import {DIARY_MEALS} from '../../helper/diary/entries';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {mealTypeLabel} from '../../helper/mealTypes';
import {ChoiceChips} from '../ChoiceChips';

interface Props {
  meal: DiaryMeal;
  onChange: (meal: DiaryMeal) => void;
}

export const MealChips = ({meal, onChange}: Props) => {
  const {t} = useTranslation('translation');
  const meals = useDiaryMeals();
  return (
    <ChoiceChips compact values={DIARY_MEALS.filter((each) => each === meal || meals.includes(each))} isChosen={(each) => each === meal} label={(each) => mealTypeLabel(t, each)}
      onToggle={onChange} />
  );
};
