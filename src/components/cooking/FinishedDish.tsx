import React from 'react';
import {useTranslation} from 'react-i18next';
import {useChangeCookedDishMutation} from '../../api/endpoints/diaryCooking';
import {DiaryMeal} from '../../api/types/diary';
import {CookedDish} from '../../api/types/diaryCooking';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PortionSheet} from '../diary/PortionSheet';

interface Props {
  dish: CookedDish;
  plannedMealId?: string;
  day: string;
  /** Left out, the time of day decides. */
  meal?: DiaryMeal;
  /** Closed without an answer, so the dish stays unfinished. */
  onBack: () => void;
  /** Cooking is over, before the diary or whatever comes next is shown. */
  onDone?: () => void;
  onEatLater: () => void;
}

// Asks how much somebody had of what they just cooked, unless they eat later.
export const FinishedDish = ({dish, plannedMealId, day, meal, onBack, onDone, onEatLater}: Props) => {
  const {t} = useTranslation('translation');
  const [changeCookedDish] = useChangeCookedDishMutation();
  const {id: dishId, recipeId, title, cookedOn} = dish;
  const eatLater = () => {
    changeCookedDish({id: dishId, change: {notEatingYet: true}}).unwrap().then(() => {
      onDone?.();
      onEatLater();
      SnackbarUtil.show({message: t('diary.cooking.waitsInDiary')});
    }, (error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return (
    <PortionSheet of={{dishId, recipeId, title, cookedOn, plannedMealId: plannedMealId ?? null}} day={day} meal={meal}
      onAdded={onDone} onNotEatingYet={eatLater} onClose={onBack} />
  );
};
