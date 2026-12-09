import {ShoppingItem} from '../../api/types/shopping';
import type {ShoppingState} from '../../redux/features/shoppingSlice';
import type {AppDispatch, RootState} from '../../redux/store';
import {newClientId} from '../clientId';
import {activeItems, isNothingLeft, visibleItems, withoutMeal} from './listItems';
import {changeShoppingList} from './shoppingSync';

/** An unticked item that removing a meal from the plan would change: it goes, or loses the meal's part. */
export interface MealItem {
  listId: number;
  item: ShoppingItem;
  /** What the meal asked for of it; null when no amount. */
  taken: string | null;
}

/**
 * Every unticked item on any list the device holds that is there for the meal. An item whose meal part cannot be
 * found, or that would only forget the meal, is left out.
 *
 * @param {ShoppingState} shopping the lists as this device knows them
 * @param {string} mealId the meal
 * @return {MealItem[]} the items
 */
export const itemsForMeal = (shopping: ShoppingState, mealId: string): MealItem[] =>
  shopping.lists.flatMap((list) => activeItems(visibleItems(shopping.sync[list.id])).flatMap((item) => {
    const rest = withoutMeal(item, mealId);
    return rest && (isNothingLeft(rest) || rest.taken !== null) ? [{listId: list.id, item, taken: rest.taken}] : [];
  }));

/**
 * Takes the meal back from its items, offline like any change.
 *
 * @param {MealItem[]} items what itemsForMeal found
 * @param {string} mealId the meal
 * @return {Function} the changes
 */
export const takeMealOff = (items: MealItem[], mealId: string) => (dispatch: AppDispatch) =>
  items.forEach(({listId, item}) => dispatch(changeShoppingList(listId, {type: 'REMOVE_MEAL', itemId: item.id, mealId})));

const stillForMeal = (shopping: ShoppingState, {listId, item}: MealItem, mealId: string): boolean =>
  !!visibleItems(shopping.sync[listId])[item.id]?.sources.some((source) => source.mealId === mealId);

/**
 * Asks again for what the meal asked for, now for the meal under its new id. A deleted item comes back as a new one;
 * an item the server did not take the meal from is left as it is.
 *
 * @param {MealItem[]} items what was taken off
 * @param {string} mealId the meal's id when it was taken off
 * @param {string} newMealId the id the meal came back with
 * @return {Function} the changes
 */
export const putMealBack = (items: MealItem[], mealId: string, newMealId: string) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const {shopping} = getState();
    items.filter((mealItem) => !stillForMeal(shopping, mealItem, mealId)).forEach(({listId, item, taken}) =>
      dispatch(changeShoppingList(listId, {
        type: 'ADD', itemId: newClientId(), name: item.name, spec: taken, aisle: item.aisle, icon: item.icon,
        prioritized: !!item.prioritized,
        sources: item.sources.filter((source) => source.mealId === mealId)
            .map((source) => ({...source, mealId: newMealId})),
      })));
  };
