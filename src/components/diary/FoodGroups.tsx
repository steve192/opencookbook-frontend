import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {FoodOrProduct, DiaryFoodSearch} from '../../api/types/diary';
import {ListGroup} from '../ListGroup';
import {ListRow} from '../ListRow';
import {FoodRow} from './FoodRow';
import {OpenFoodFactsGroup} from './OpenFoodFactsGroup';

interface Props {
  found: DiaryFoodSearch;
  onPress: (food: FoodOrProduct) => void;
}

/** More would push the plain foods off the page. */
const FIRST_OF_OPEN_FOOD_FACTS = 5;

// What comes in packages, each source for itself, then plain foods.
export const FoodGroups = ({found, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const {products, openFoodFacts = [], plainFoods} = found;
  const [shownWhole, setShownWhole] = useState<DiaryFoodSearch>();
  const showsAll = shownWhole === found;
  const rows = (foods: FoodOrProduct[]) => foods.map((food) => (
    <FoodRow key={food.diaryFoodId ?? food.catalogueFoodId ?? food.barcode} food={food} onPress={() => onPress(food)} />
  ));
  return (
    <>
      {products.length > 0 &&
        <ListGroup title={t(openFoodFacts.length > 0 ? 'diary.add.productsOfCookPal' : 'diary.add.products')}>{rows(products)}</ListGroup>}
      {openFoodFacts.length > 0 &&
        <OpenFoodFactsGroup>
          {rows(showsAll ? openFoodFacts : openFoodFacts.slice(0, FIRST_OF_OPEN_FOOD_FACTS))}
          {!showsAll && openFoodFacts.length > FIRST_OF_OPEN_FOOD_FACTS &&
            <ListRow testID='more-open-food-facts' icon="chevron-down" tone="accent" title={t('diary.openFoodFacts.more')}
              onPress={() => setShownWhole(found)} />}
        </OpenFoodFactsGroup>}
      {plainFoods.length > 0 && <ListGroup title={t('diary.add.plainFoods')}>{rows(plainFoods)}</ListGroup>}
    </>
  );
};
