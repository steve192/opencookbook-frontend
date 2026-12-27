import {useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {RecipeFilters} from '../../api/types/collections';
import {uniqueBy} from '../../helper/arrays';
import {Cookbook} from '../../helper/cookbook';
import {comparableText} from '../../helper/ingredientMatching';
import {MAX_INGREDIENTS, withIngredient} from '../../helper/recipeFilters';

/**
 * Filtering by ingredients, which are words: one stands for every ingredient containing it.
 *
 * @param {Cookbook} cookbook the cookbook whose ingredients are offered
 * @param {RecipeFilters} filters the filters
 * @param {Function} onChange told the changed filters
 * @return {object} what picking ingredients needs
 */
export const useIngredientFilter = (cookbook: Cookbook, filters: RecipeFilters,
    onChange: (filters: RecipeFilters) => void) => {
  const {t} = useTranslation('translation');
  const chosen = filters.ingredients;
  const known = useMemo(() =>
    [...new Set(cookbook.searched.flatMap((recipe) => recipe.ingredients.map(({name}) => name)))], [cookbook]);
  // What tells words apart here is their place in the list.
  const ingredients = useMemo(() =>
    uniqueBy([...known, ...chosen], comparableText).map((name, id) => ({id, name})), [known, chosen]);
  const toggle = (name: string) => onChange(withIngredient(t, name).toggled(filters));

  const chosenWords = new Set(chosen.map(comparableText));

  return {
    ingredients,
    chosenIds: ingredients.filter(({name}) => chosenWords.has(comparableText(name))).map(({id}) => id),
    max: MAX_INGREDIENTS,
    onToggle: (id: number) => toggle(ingredients[id].name),
    onAddWord: toggle,
  };
};
