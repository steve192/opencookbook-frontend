import React from 'react';
import {useTranslation} from 'react-i18next';
import {FoodOrProduct, DiaryFoodSearch} from '../../api/types/diary';
import {ListGroup} from '../ListGroup';
import {FoodRow} from './FoodRow';

interface Props {
  found: DiaryFoodSearch;
  onPress: (food: FoodOrProduct) => void;
}

// What comes in packages, then plain foods.
export const FoodGroups = ({found, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const rows = (foods: FoodOrProduct[]) => foods.map((food) => (
    <FoodRow key={`${food.diaryFoodId}-${food.catalogueFoodId}`} food={food} onPress={() => onPress(food)} />
  ));
  return (
    <>
      {found.products.length > 0 && <ListGroup title={t('diary.add.products')}>{rows(found.products)}</ListGroup>}
      {found.plainFoods.length > 0 && <ListGroup title={t('diary.add.plainFoods')}>{rows(found.plainFoods)}</ListGroup>}
    </>
  );
};
