import React from 'react';
import {useTranslation} from 'react-i18next';
import {DiaryTarget} from '../../api/types/diary';
import {isAllowedKcal, LOWEST_KCAL} from '../../helper/diary/energyNeed';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {HintText} from '../QuestionSection';
import {EnergyFields, energyFrom, TypedEnergy} from './EnergyFields';

/**
 * @param {TypedEnergy} typed what stands in the fields
 * @return {DiaryTarget | undefined} the target, unless its calories are too few or too many
 */
export const targetFrom = (typed: TypedEnergy): DiaryTarget | undefined => {
  const values = energyFrom(typed);
  return values && isAllowedKcal(values.energyKcal) ? values : undefined;
};

interface Props {
  typed: TypedEnergy;
  onChange: (typed: TypedEnergy) => void;
}

// Somebody's own numbers. Only the calories have to be there.
export const TargetFields = (props: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  return (
    <>
      <EnergyFields {...props} />
      <HintText>{t('diary.target.limits', {lowest: texts.number(LOWEST_KCAL)})}</HintText>
    </>
  );
};
