import React from 'react';
import {useTranslation} from 'react-i18next';
import {Text} from 'react-native-paper';
import {Dish} from '../../api/types/diary';
import {needsWeight, total} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  dish: Dish;
  onPress: () => void;
}

// How heavy a dish is, within the line that names it. Pressing it leads to the scale.
export const DishWeightLink = ({dish, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const pots = dish.pots.filter(needsWeight);
  if (pots.length === 0) {
    return null;
  }
  const isWeighed = pots.every(({source}) => source === 'WEIGHED');
  const grams = pots.every((pot) => pot.grams !== null) ? total(pots.map((pot) => pot.grams ?? 0)) : undefined;
  const estimated = grams === undefined ? t('diary.portion.weighFood') : t('diary.portion.foodEstimated', {weight: texts.roughGrams(grams)});
  return (
    <>
      {' · '}
      <Text testID='weigh-dish' accessibilityRole="link" onPress={online ? onPress : undefined}
        style={{color: online ? colors.primaryText : colors.onSurfaceVariant, textDecorationLine: online ? 'underline' : 'none'}}>
        {isWeighed && grams !== undefined ? t('diary.portion.foodWeighed', {weight: texts.grams(grams)}) : estimated}
      </Text>
    </>
  );
};
