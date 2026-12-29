import React from 'react';
import {useTranslation} from 'react-i18next';
import {FoodOrProduct} from '../../api/types/diary';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {ListRow} from '../ListRow';
import {FoodThumbnail} from './FoodThumbnail';

interface Props {
  food: FoodOrProduct;
  onPress: () => void;
}

export const FoodRow = ({food, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  return (
    <ListRow title={food.name} left={<FoodThumbnail picture={food.picture} />} onPress={onPress}
      description={t('diary.food.per100', {energy: texts.kcal(food.nutrients.energyKcal ?? 0), unit: unitSymbol(food.unit)})} />
  );
};
