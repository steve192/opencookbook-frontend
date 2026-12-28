import {ParseKeys, TFunction} from 'i18next';
import {RecipeFilters} from '../api/types/collections';
import {MacroStyle} from '../api/types/planning';
import {MealType, RecipeDiet} from '../api/types/recipes';
import {withToggled} from './choices';
import type {ShownCollection} from './cookbook';
import {comparableText} from './ingredientMatching';
import {MACRO_STYLES, macroStyleLabel} from './macroStyles';
import {MEAL_TYPES, mealTypeLabel, toggledMealType} from './mealTypes';
import {dietLabel} from './recipeDiet';
import {formatDuration} from './recipeDuration';

/** One thing recipes can be narrowed down by, on or off. */
export interface FilterOption {
  key: string;
  label: string;
  icon: string;
  isOn: (filters: RecipeFilters) => boolean;
  toggled: (filters: RecipeFilters) => RecipeFilters;
}

export interface FilterGroup {
  /** The question it asks. */
  key: ParseKeys;
  /** What it is about, in a word. */
  name: ParseKeys;
  /** What to know before choosing. */
  hint?: ParseKeys;
  options: FilterOption[];
}

/** What a cookbook can be filtered by; a server may keep none of the optional ones. */
export interface FilterSources {
  collections: Pick<ShownCollection, 'key' | 'title' | 'collections'>[];
  /** Whether there are favourites and cooked days. */
  personal: boolean;
  nutrition: boolean;
  /** What a recipe may have to fit into the rest of a day; only known to a food diary. */
  caloriesLeft?: number;
}

/** As many as the server keeps. */
export const MAX_INGREDIENTS = 20;

const MINUTES = [15, 30, 45, 60];
const DIETS: RecipeDiet[] = ['VEGETARIAN', 'VEGAN'];
const CALORIES = [300, 500, 700];
const MACRO_STYLE_ICONS: Partial<Record<MacroStyle, string>> = {
  LOW_CARB: 'barley-off',
  LOW_FAT: 'water-off-outline',
  HIGH_PROTEIN: 'arm-flex-outline',
};

// One value of a field that takes only one.
const single = <K extends 'maxMinutes' | 'diet' | 'maxCalories' | 'macroStyle'>(
  field: K, value: NonNullable<RecipeFilters[K]>, icon: string, label: string): FilterOption => ({
    key: `${field}-${value}`,
    label,
    icon,
    isOn: (filters) => filters[field] === value,
    toggled: (filters) => withToggled(filters, field, value),
  });

const flag = (field: 'favourite' | 'longNotCooked', icon: string, label: string): FilterOption => ({
  key: field,
  label,
  icon,
  isOn: (filters) => filters[field],
  toggled: (filters) => ({...filters, [field]: !filters[field]}),
});

const forMeal = (meal: MealType, label: string): FilterOption => ({
  key: `meal-${meal}`,
  label,
  icon: 'silverware-fork-knife',
  isOn: ({mealTypes}) => mealTypes.includes(meal),
  toggled: (filters) => ({...filters, mealTypes: toggledMealType(filters.mealTypes, meal)}),
});

// What several members call the same is one option, for a recipe in any of theirs.
const inCollection = (key: string, title: string, ids: number[]): FilterOption => {
  const isOn = ({collectionIds}: RecipeFilters) => ids.every((id) => collectionIds.includes(id));
  return {
    key: `collection-${key}`,
    label: title,
    icon: 'folder-outline',
    isOn,
    toggled: (filters) => {
      const others = filters.collectionIds.filter((id) => !ids.includes(id));
      return isOn(filters) ?
        {...filters, collectionIds: others} :
        {...filters, collectionIds: [...others, ...ids], inEveryCollection: filters.inEveryCollection && ids.length === 1};
    },
  };
};

// The favourites have no collection behind them, and one that fills itself cannot be filtered by.
const filledByHand = ({key, title, collections}: FilterSources['collections'][number]): FilterOption[] => {
  const ids = collections.filter(({rule}) => !rule).map(({id}) => id);
  return ids.length > 0 ? [inCollection(key, title!, ids)] : [];
};

/**
 * @param {TFunction} t the translation function
 * @param {string} ingredient the ingredient, or part of its name
 * @return {FilterOption} recipes with it
 */
export const withIngredient = (t: TFunction, ingredient: string): FilterOption => {
  const isSame = (chosen: string) => comparableText(chosen) === comparableText(ingredient);
  const isOn = ({ingredients}: RecipeFilters) => ingredients.some(isSame);
  return {
    key: `ingredient-${ingredient}`,
    label: t('screens.search.withIngredient', {name: ingredient}),
    icon: 'food-apple-outline',
    isOn,
    toggled: (filters) => ({
      ...filters,
      ingredients: isOn(filters) ?
        filters.ingredients.filter((chosen) => !isSame(chosen)) :
        [...filters.ingredients, ingredient],
    }),
  };
};

/**
 * Everything to filter by except ingredients, the same for searching and for collections that fill themselves.
 *
 * @param {TFunction} t the translation function
 * @param {FilterSources} sources what there is to filter by
 * @return {FilterGroup[]} the questions, in the order they are asked
 */
export const filterGroups = (t: TFunction, {collections, personal, nutrition, caloriesLeft = 0}: FilterSources): FilterGroup[] => {
  const groups: FilterGroup[] = [
    {key: 'screens.search.time', name: 'screens.search.timeName', options: MINUTES.map((minutes) => single('maxMinutes', minutes, 'clock-outline',
        t('screens.search.upTo', {value: formatDuration(minutes)})))},
    {key: 'screens.search.meal', name: 'screens.search.mealName', hint: 'screens.search.mealHint',
      options: MEAL_TYPES.map((meal) => forMeal(meal, mealTypeLabel(t, meal)))},
    {key: 'screens.search.kind', name: 'screens.search.kindName', options: [
      ...DIETS.map((diet) => single('diet', diet, 'leaf', dietLabel(t, diet)!)),
      ...(personal ? [
        flag('favourite', 'heart', t('screens.collections.favourites')),
        flag('longNotCooked', 'history', t('screens.search.longNotCooked')),
      ] : []),
    ]},
    {key: 'screens.search.nutrition', name: 'screens.search.nutritionName', options: nutrition ? [
      ...(caloriesLeft > 0 ? [single('maxCalories', caloriesLeft, 'notebook-check-outline', t('screens.search.fitsToday'))] : []),
      ...MACRO_STYLES.map((style) => single('macroStyle', style, MACRO_STYLE_ICONS[style]!, macroStyleLabel(t, style))),
      ...CALORIES.filter((calories) => calories !== caloriesLeft).map((calories) => single('maxCalories', calories, 'fire',
          t('screens.search.upTo', {value: `${calories} kcal`}))),
    ] : []},
    {key: 'screens.collections.title', name: 'screens.search.collectionName', options: collections.flatMap(filledByHand)},
  ];
  return groups.filter(({options}) => options.length > 0);
};
