import {describe, expect, it, vi} from 'vitest';
import {ShoppingItem, ShoppingItemSource, ShoppingList} from '../../api/types/shopping';
import type {ShoppingState} from '../../redux/features/shoppingSlice';
import type {AppDispatch, RootState} from '../../redux/store';
import {itemsForMeal, putMealBack, takeMealOff} from './mealItems';

vi.mock('./shoppingSync', () => ({
  changeShoppingList: (listId: number, change: object) => ({listId, change}),
}));
vi.mock('../clientId', () => ({newClientId: () => 'new-item'}));

const LASAGNE = 'lasagne';

const meal = (mealId: string, spec: string | null): ShoppingItemSource =>
  ({title: mealId, planDate: '2026-12-01', mealId, spec});

const item = (id: string, spec: string | null, sources: ShoppingItemSource[], extra: Partial<ShoppingItem> = {}):
    ShoppingItem => ({
  id, name: id, spec, aisle: 'MEAT_FISH', aisleManual: false, icon: 'meat', status: 'ACTIVE', boughtAt: null,
  addedBy: null, sources, deleted: false, version: 1, ...extra,
});

const list = (id: number): ShoppingList =>
  ({id, name: null, defaultList: id === 1, householdId: null, householdName: null, version: 1});

const shopping = (...lists: ShoppingItem[][]): ShoppingState => ({
  lists: lists.map((_, index) => list(index + 1)),
  activeListId: 1,
  sync: Object.fromEntries(lists.map((items, index) =>
    [index + 1, {server: Object.fromEntries(items.map((each) => [each.id, each])), version: 1, pending: []}])),
  tiles: [],
  unitWords: [],
});

describe('itemsForMeal', () => {
  it('finds what removing the meal takes off any list, and nothing else', () => {
    const state = shopping(
        [
          item('Hackfleisch', '500 g', [meal(LASAGNE, '500 g')]),
          item('Mehl', '200 g + 500 g', [meal(LASAGNE, '200 g'), meal('pizza', '500 g')]),
          item('Tomaten', '700 g', [meal(LASAGNE, '300 g'), meal('pizza', '400 g')]),
          item('Salz', null, [meal(LASAGNE, null), meal('pizza', null)]),
          item('Parmesan', '100 g', [meal(LASAGNE, '100 g')], {status: 'BOUGHT', boughtAt: '2026-12-01T10:00:00Z'}),
        ],
        [item('Lasagneplatten', null, [meal(LASAGNE, null)])]);

    expect(itemsForMeal(state, LASAGNE).map(({listId, item: found, taken}) => [listId, found.name, taken])).toEqual([
      [1, 'Hackfleisch', '500 g'], [1, 'Mehl', '200 g'], [2, 'Lasagneplatten', null]]);
  });
});

describe('taking a meal off and back', () => {
  const mehl = item('Mehl', '200 g + 500 g', [meal(LASAGNE, '200 g'), meal('pizza', '500 g')], {prioritized: true});
  const found = [{listId: 1, item: mehl, taken: '200 g'}];

  // changeShoppingList is mocked to return what it was asked, so what is dispatched is the change itself.
  const recording = () => {
    const dispatched: unknown[] = [];
    const dispatch = ((action: unknown) => void dispatched.push(action)) as AppDispatch;
    return {dispatch, dispatched};
  };

  it('takes the meal back from each item', () => {
    const {dispatch, dispatched} = recording();
    takeMealOff(found, LASAGNE)(dispatch);
    expect(dispatched).toEqual([{listId: 1, change: {type: 'REMOVE_MEAL', itemId: 'Mehl', mealId: LASAGNE}}]);
  });

  const stateWith = (...items: ShoppingItem[]) => () => ({shopping: shopping(items)}) as RootState;

  it('asks again for what the meal asked for, now for the meal under its new id', () => {
    const {dispatch, dispatched} = recording();
    putMealBack(found, LASAGNE, 'lasagne-again')(dispatch, stateWith(item('Mehl', '500 g', [meal('pizza', '500 g')])));
    expect(dispatched).toEqual([{listId: 1, change: {
      type: 'ADD', itemId: 'new-item', name: 'Mehl', spec: '200 g', aisle: 'MEAT_FISH', icon: 'meat', prioritized: true,
      sources: [{...meal(LASAGNE, '200 g'), mealId: 'lasagne-again'}],
    }}]);
  });

  it('leaves an item the meal was not taken from', () => {
    const {dispatch, dispatched} = recording();
    putMealBack(found, LASAGNE, 'lasagne-again')(dispatch, stateWith(mehl));
    expect(dispatched).toEqual([]);
  });
});
