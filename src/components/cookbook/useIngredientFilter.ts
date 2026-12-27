import {useMemo} from 'react';
import {RecipeFilters} from '../../api/types/collections';
import {uniqueBy} from '../../helper/arrays';
import {toggledIn} from '../../helper/choices';
import {Cookbook} from '../../helper/cookbook';
import {comparableText} from '../../helper/ingredientMatching';

/** As many as the server keeps. */
const MAX_INGREDIENTS = 20;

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
  const chosen = filters.ingredients;
  const known = useMemo(() => {
    const names = new Set(cookbook.searched.flatMap((recipe) => recipe.ingredients.map(({name}) => name)));
    return uniqueBy([...names], comparableText);
  }, [cookbook]);
  // What tells words apart here is their place in the list.
  const ingredients = useMemo(() => [...new Set([...known, ...chosen])].map((name, id) => ({id, name})), [known, chosen]);
  const toggle = (name: string) => onChange({...filters, ingredients: toggledIn(chosen, name)});

  return {
    ingredients,
    chosenIds: ingredients.filter(({name}) => chosen.includes(name)).map(({id}) => id),
    max: MAX_INGREDIENTS,
    onToggle: (id: number) => toggle(ingredients[id].name),
    onAddWord: toggle,
  };
};
