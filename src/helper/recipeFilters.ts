import {ParseKeys, TFunction} from 'i18next';
import {RecipeCollection, RecipeFilters} from '../api/types/collections';
import {RecipeDiet} from '../api/types/recipes';
import {toggledIn, withToggled} from './choices';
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
  options: FilterOption[];
}

/** What a cookbook can be filtered by; a server may keep none of the optional ones. */
export interface FilterSources {
  collections: RecipeCollection[];
  /** Whether there are favourites and cooked days. */
  personal: boolean;
  nutrition: boolean;
}

const MINUTES = [15, 30, 45, 60];
const DIETS: RecipeDiet[] = ['VEGETARIAN', 'VEGAN'];
const CALORIES = [300, 500, 700];
const CARBOHYDRATES = [20, 40, 60];

// One value of a field that takes only one.
const single = <K extends 'maxMinutes' | 'diet' | 'maxCalories' | 'maxCarbohydrates'>(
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

const inCollection = ({id, title}: RecipeCollection): FilterOption => ({
  key: `collection-${id}`,
  label: title,
  icon: 'folder-outline',
  isOn: ({collectionIds}) => collectionIds.includes(id),
  toggled: (filters) => ({...filters, collectionIds: toggledIn(filters.collectionIds, id)}),
});

/**
 * @param {TFunction} t the translation function
 * @param {string} ingredient the ingredient, or part of its name
 * @return {FilterOption} recipes with it
 */
export const withIngredient = (t: TFunction, ingredient: string): FilterOption => ({
  key: `ingredient-${ingredient}`,
  label: t('screens.search.withIngredient', {name: ingredient}),
  icon: 'food-apple-outline',
  isOn: ({ingredients}) => ingredients.includes(ingredient),
  toggled: (filters) => ({...filters, ingredients: toggledIn(filters.ingredients, ingredient)}),
});

/**
 * Everything to filter by except ingredients, the same for searching and for collections that fill themselves.
 *
 * @param {TFunction} t the translation function
 * @param {FilterSources} sources what there is to filter by
 * @return {FilterGroup[]} the questions, in the order they are asked
 */
export const filterGroups = (t: TFunction, {collections, personal, nutrition}: FilterSources): FilterGroup[] => {
  const groups: FilterGroup[] = [
    {key: 'screens.search.time', name: 'screens.search.timeName', options: MINUTES.map((minutes) => single('maxMinutes', minutes, 'clock-outline',
        t('screens.search.upTo', {value: formatDuration(minutes)})))},
    {key: 'screens.search.kind', name: 'screens.search.kindName', options: [
      ...DIETS.map((diet) => single('diet', diet, 'leaf', dietLabel(t, diet)!)),
      ...(personal ? [
        flag('favourite', 'heart', t('screens.collections.favourites')),
        flag('longNotCooked', 'history', t('screens.search.longNotCooked')),
      ] : []),
    ]},
    {key: 'screens.search.nutrition', name: 'screens.search.nutrition', options: nutrition ? [
      ...CALORIES.map((calories) => single('maxCalories', calories, 'fire',
          t('screens.search.upTo', {value: `${calories} kcal`}))),
      ...CARBOHYDRATES.map((grams) => single('maxCarbohydrates', grams, 'barley',
          t('screens.search.upToCarbohydrates', {grams}))),
    ] : []},
    {key: 'screens.collections.title', name: 'screens.search.collectionName', options: collections.filter(({rule}) => !rule).map(inCollection)},
  ];
  return groups.filter(({options}) => options.length > 0);
};
