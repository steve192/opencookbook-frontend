import React from 'react';
import {useTranslation} from 'react-i18next';
import {DiaryMeal} from '../../api/types/diary';
import {DIARY_MEALS} from '../../helper/diary/entries';
import {mealTypeLabel} from '../../helper/mealTypes';
import {ChoiceChips} from '../ChoiceChips';

interface Props {
  meal: DiaryMeal;
  onChange: (meal: DiaryMeal) => void;
}

export const MealChips = ({meal, onChange}: Props) => {
  const {t} = useTranslation('translation');
  return (
    <ChoiceChips compact values={DIARY_MEALS} isChosen={(each) => each === meal} label={(each) => mealTypeLabel(t, each)}
      onToggle={onChange} />
  );
};
