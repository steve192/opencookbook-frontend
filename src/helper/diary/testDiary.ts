import {DiaryEntry, Dish, DishPot, FoodOrProduct} from '../../api/types/diary';
import {NO_NUTRIENTS} from './entries';

export const entry = (id: string, energyKcal: number, changed: Partial<DiaryEntry> = {}): DiaryEntry => ({
  id, day: '2026-12-28', meal: 'LUNCH', name: id, amount: 100, unit: 'GRAM',
  nutrients: {...NO_NUTRIENTS, energyKcal}, recipeId: null, catalogueFoodId: null, diaryFoodId: null, plannedMealId: null,
  dishId: null, picture: null, ...changed,
});

export const pot = (energyKcal: number, grams: number | null, source: DishPot['source'], id = 1): DishPot => ({
  ingredients: [{id, name: `ingredient ${id}`}], nutrients: {...NO_NUTRIENTS, energyKcal}, grams, source,
});

export const dish = (...pots: DishPot[]): Dish => ({
  dishId: 1, title: 'Curry', cookedOn: '2026-12-28', servings: 4, quality: 'COMPLETE', pots, lastServings: null, members: [],
  emptyPot: null,
});

export const food = (changed: Partial<FoodOrProduct>): FoodOrProduct => ({
  diaryFoodId: null, catalogueFoodId: 9, name: 'Cream', unit: 'GRAM', nutrients: {...NO_NUTRIENTS, energyKcal: 300},
  barcode: null, packageSize: null, origin: null, ...changed,
} as FoodOrProduct);
