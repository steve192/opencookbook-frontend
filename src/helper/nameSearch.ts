import {comparableText} from './ingredientMatching';

// One collator for every comparison: localeCompare builds a new one each time, which sorting thousands of names feels.
const alphabetical = new Intl.Collator().compare;

/**
 * What somebody means with a few letters: first the names starting with them, then those containing them, so that
 * "tom" finds tomatoes before cherry tomatoes.
 *
 * @param {object[]} items what to search
 * @param {string} typed what was typed; empty keeps everything
 * @param {Function} nameOf the name of an item
 * @return {object[]} the matches, alphabetically within both groups
 */
export const searchByName = <T>(items: T[], typed: string, nameOf: (item: T) => string): T[] => {
  const wanted = comparableText(typed.trim());
  const found = items
      .map((item) => ({item, position: comparableText(nameOf(item)).indexOf(wanted)}))
      .filter(({position}) => position >= 0);
  const byName = (a: typeof found[number], b: typeof found[number]) => alphabetical(nameOf(a.item), nameOf(b.item));
  return [
    ...found.filter(({position}) => position === 0).sort(byName),
    ...found.filter(({position}) => position > 0).sort(byName),
  ].map(({item}) => item);
};
