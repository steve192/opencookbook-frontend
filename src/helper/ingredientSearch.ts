import {comparableText} from './ingredientMatching';
import {OwnIngredient} from './ownIngredients';

/**
 * The ingredients a cook means with a few letters: first the names starting with them, then those containing them, so
 * that "tom" finds tomatoes before cherry tomatoes.
 *
 * @param {OwnIngredient[]} ingredients what to search
 * @param {string} typed what was typed; empty keeps everything
 * @return {OwnIngredient[]} the matches, alphabetically within both groups
 */
export const searchIngredients = (ingredients: OwnIngredient[], typed: string): OwnIngredient[] => {
  const wanted = comparableText(typed.trim());
  const found = ingredients
      .map((ingredient) => ({ingredient, position: comparableText(ingredient.name).indexOf(wanted)}))
      .filter(({position}) => position >= 0);
  const byName = (a: typeof found[number], b: typeof found[number]) =>
    a.ingredient.name.localeCompare(b.ingredient.name);
  return [
    ...found.filter(({position}) => position === 0).sort(byName),
    ...found.filter(({position}) => position > 0).sort(byName),
  ].map(({ingredient}) => ingredient);
};
