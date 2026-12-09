import {useTranslation} from 'react-i18next';
import {useStore} from 'react-redux';
import {WeekplanDay} from '../../api/types/weekplan';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PromptUtil} from '../../helper/Prompt';
import {itemsForMeal, MealItem, putMealBack, takeMealOff} from '../../helper/shopping/mealItems';
import {useShoppingSettings} from '../../helper/shopping/useShoppingSettings';
import {withMealRemoved} from '../../helper/weekplanDay';
import {useAppDispatch} from '../../redux/hooks';
import type {RootState} from '../../redux/store';

const labelOf = ({item, taken}: MealItem) => taken ? `${item.name} ${taken}` : item.name;

/**
 * Removes a meal from the plan with an undo, and offers to take along what is still to buy for it.
 *
 * @param {Function} persist saves a day, resolving to the saved day, or to undefined when saving failed
 * @return {Function} removes the meal at an index of a day
 */
export const useMealRemoval = (persist: (day: WeekplanDay) => Promise<WeekplanDay | undefined>) => {
  const {t} = useTranslation('translation');
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const {provider} = useShoppingSettings();

  // The meal comes back under a new id, which the items it gets back are then for.
  const offerUndo = (day: WeekplanDay, index: number, taken: MealItem[] = []) => SnackbarUtil.show({
    message: taken.length > 0 ?
      t('screens.weekplan.mealAndItemsRemoved', {count: taken.length}) :
      t('screens.weekplan.mealRemoved'),
    action: t('common.undo'),
    onAction: () => void persist(day).then((saved) => {
      const mealId = day.recipes[index].id;
      const newMealId = saved?.recipes[index]?.id;
      if (taken.length > 0 && mealId && newMealId) {
        dispatch(putMealBack(taken, mealId, newMealId));
      }
    }),
  });

  return async (day: WeekplanDay, index: number) => {
    if (!await persist(withMealRemoved(day, index))) {
      return;
    }
    const meal = day.recipes[index];
    const mealId = meal.id;
    const items = provider === 'COOKPAL' && mealId ? itemsForMeal(store.getState().shopping, mealId) : [];
    if (!mealId || items.length === 0) {
      offerUndo(day, index);
      return;
    }
    PromptUtil.show({
      title: t('screens.weekplan.mealItems.title'),
      message: t('screens.weekplan.mealItems.text', {meal: meal.title}),
      items: items.map(labelOf),
      cancel: t('screens.weekplan.mealItems.keep'),
      onCancel: () => offerUndo(day, index),
      confirm: t('screens.weekplan.mealItems.remove'),
      onConfirm: () => {
        dispatch(takeMealOff(items, mealId));
        offerUndo(day, index, items);
      },
    });
  };
};
