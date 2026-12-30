import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {FoodOrProduct, DiaryMeal} from '../../api/types/diary';
import {foodEntry} from '../../helper/diary/entries';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {withPortal} from '../../helper/withPortal';
import {Popup, PopupButton} from '../Popup';
import {FoodAmountForm, useFoodAmount} from './FoodAmountForm';
import {MealChips} from './MealChips';
import {OpenFoodFactsSource} from './OpenFoodFactsSource';

interface Props {
  food: FoodOrProduct;
  day: string;
  meal: DiaryMeal;
  /** Hidden while the sizes of the product are on the screen. */
  visible: boolean;
  onSizes?: () => void;
  onClose: () => void;
}

export const FoodAmountDialog = withPortal(function FoodAmountDialog(props: Props) {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {add} = useDiaryChanges();
  const [meal, setMeal] = useState(props.meal);
  const amount = useFoodAmount(props.food);

  const addIt = () => {
    add([foodEntry(props.food, amount.counted!, amount.nutrients!, props.day, meal)], 'told');
    props.onClose();
  };

  return (
    <Popup testID='food-amount' visible={props.visible} title={t('diary.portion.howMuch')} onDismiss={props.onClose}
      actions={
        <PopupButton testID='food-amount-add' mode="contained" disabled={!amount.savable} onPress={addIt}>
          {texts.addTo(meal)}
        </PopupButton>}>
      <FoodAmountForm food={props.food} amount={amount} day={props.day} meal={meal} onSizes={props.onSizes} />
      <MealChips meal={meal} onChange={setMeal} />
      {props.food.origin === 'OPEN_FOOD_FACTS' && <OpenFoodFactsSource />}
    </Popup>
  );
});
