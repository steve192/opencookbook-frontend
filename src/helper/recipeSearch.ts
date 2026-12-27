import XDate from 'xdate';
import {IngredientNames, RecipeFilters} from '../api/types/collections';
import {Recipe} from '../api/types/recipes';
import {comparableText} from './ingredientMatching';
import {recipeMinutes} from './recipeDuration';
import {toDayKey} from './weekplan';

export const NO_FILTERS: RecipeFilters = {
  maxMinutes: null,
  diet: null,
  ingredients: [],
  favourite: false,
  longNotCooked: false,
  maxCalories: null,
  maxCarbohydrates: null,
  collectionIds: [],
  inEveryCollection: false,
};

/**
 * @param {RecipeFilters} filters the filters
 * @return {boolean} whether any of them is on
 */
export const narrowsDown = ({ingredients, collectionIds, inEveryCollection, ...values}: RecipeFilters): boolean =>
  ingredients.length > 0 || collectionIds.length > 0 || Object.values(values).some((value) => !!value);

/**
 * @param {string} json filters as an address carries them
 * @return {RecipeFilters | undefined} the filters, unless it holds none
 */
export const filtersFromAddress = (json: string): RecipeFilters | undefined => {
  try {
    return {...NO_FILTERS, ...JSON.parse(json)};
  } catch {
    return undefined;
  }
};

/** Three months. */
const LONG_NOT_COOKED_DAYS = 91;

/** Anything shorter is only looked for at the start of a word, or "Ei" would find every "Reis". */
const MIN_LENGTH_INSIDE_WORDS = 4;

/** A recipe with what searching looks at, worked out once for all searches. */
export interface SearchableRecipe {
  recipe: Recipe & {id: number};
  title: string;
  /** Each ingredient as the recipe writes it, and everything its food is called. */
  ingredients: {name: string, words: string}[];
  minutes?: number;
  /** Per serving. Absent where the estimate is incomplete, which would make a recipe look lighter than it is. */
  calories?: number | null;
  carbohydrates?: number | null;
}

// "x\ny": a word at the start of any line counts as one at the start of a word.
const joined = (names: string[]) => comparableText(names.join('\n'));

const nutrientsOf = ({nutrition}: Recipe) =>
  nutrition?.basis === 'SERVING' && nutrition.status === 'COMPLETE' ?
    {calories: nutrition.values.energyKcal, carbohydrates: nutrition.values.carbohydrates} :
    {};

/**
 * @param {Recipe[]} recipes the recipes to search
 * @param {IngredientNames[]} otherNames what else their ingredients are called
 * @return {SearchableRecipe[]} the recipes in the same order, ready to be searched
 */
export const searchable = (recipes: Recipe[], otherNames: IngredientNames[]): SearchableRecipe[] => {
  const namesById = new Map(otherNames.flatMap(({ingredientIds, names}) => ingredientIds.map((id) => [id, names])));
  return recipes.map((recipe) => ({
    recipe: recipe as SearchableRecipe['recipe'],
    title: comparableText(recipe.title),
    ingredients: recipe.neededIngredients.map(({ingredient}) =>
      ({name: ingredient.name, words: joined([ingredient.name, ...namesById.get(ingredient.id ?? -1) ?? []])})),
    minutes: recipeMinutes(recipe),
    ...nutrientsOf(recipe),
  }));
};

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/**
 * @param {string} text comparable text
 * @param {string} word a comparable word
 * @return {boolean} whether the text has it: inside of words too, unless it is very short
 */
const hasWord = (text: string, word: string): boolean => {
  let at = text.indexOf(word);
  while (at > 0 && word.length < MIN_LENGTH_INSIDE_WORDS && LETTER_OR_DIGIT.test(text[at - 1])) {
    at = text.indexOf(word, at + 1);
  }
  return at >= 0;
};

/**
 * @param {string} text what was typed, or the name of something
 * @param {string} typed what to look for
 * @return {boolean} whether the text has every word that was typed
 */
export const mentions = (text: string, typed: string): boolean =>
  comparableText(typed).split(/\s+/).every((word) => hasWord(comparableText(text), word));

const uses = (recipe: SearchableRecipe, ingredient: string): boolean => {
  const words = comparableText(ingredient).trim();
  return recipe.ingredients.some((candidate) => hasWord(candidate.words, words));
};

/**
 * @param {string | null | undefined} lastCookedOn the last day (yyyy-MM-dd) it was cooked, if ever
 * @param {string} today today's day
 * @return {boolean} whether that is a long time ago, or never happened
 */
const longNotCooked = (lastCookedOn: string | null | undefined, today: string): boolean =>
  !lastCookedOn || lastCookedOn < toDayKey(new XDate(today).addDays(-LONG_NOT_COOKED_DAYS));

const atMost = (value: number | null | undefined, max: number | null) =>
  max === null || (value !== null && value !== undefined && value <= max);

/** What decides whether a recipe is in a collection filled by hand. */
export type CollectionMembers = ReadonlyMap<number, ReadonlySet<number>>;

/**
 * @param {SearchableRecipe[]} recipes the recipes
 * @param {RecipeFilters} filters what they have to meet, all of it
 * @param {CollectionMembers} members the recipe ids of each collection filled by hand
 * @param {string} today today's day (yyyy-MM-dd)
 * @return {SearchableRecipe[]} those meeting it, in the same order
 */
export const meeting = (recipes: SearchableRecipe[], filters: RecipeFilters, members: CollectionMembers,
    today: string): SearchableRecipe[] => {
  const inCollection = ({recipe}: SearchableRecipe) => (id: number) => members.get(id)?.has(recipe.id) ?? false;
  return recipes.filter((candidate) => {
    const {recipe} = candidate;
    return atMost(candidate.minutes, filters.maxMinutes) &&
      // A vegan recipe is vegetarian too.
      (filters.diet === null || recipe.recipeType === filters.diet ||
        (filters.diet === 'VEGETARIAN' && recipe.recipeType === 'VEGAN')) &&
      (!filters.favourite || recipe.favourite === true) &&
      (!filters.longNotCooked || longNotCooked(recipe.lastCookedOn, today)) &&
      atMost(candidate.calories, filters.maxCalories) &&
      atMost(candidate.carbohydrates, filters.maxCarbohydrates) &&
      (filters.collectionIds.length === 0 || (filters.inEveryCollection ?
        filters.collectionIds.every(inCollection(candidate)) :
        filters.collectionIds.some(inCollection(candidate)))) &&
      filters.ingredients.every((ingredient) => uses(candidate, ingredient));
  });
};

export interface SearchResult {
  byName: SearchableRecipe[];
  /** Those whose name does not have it all, with the first ingredient that does. */
  byIngredient: {recipe: SearchableRecipe, ingredient: string}[];
}

/**
 * @param {SearchableRecipe[]} recipes the recipes to search
 * @param {string} typed what was typed, which may be nothing
 * @return {SearchResult} the matches, names starting with it first
 */
export const searchRecipes = (recipes: SearchableRecipe[], typed: string): SearchResult => {
  const text = comparableText(typed).trim();
  if (text === '') {
    return {byName: recipes, byIngredient: []};
  }
  const words = text.split(/\s+/);
  const starting: SearchableRecipe[] = [];
  const naming: SearchableRecipe[] = [];
  const byIngredient: SearchResult['byIngredient'] = [];
  recipes.forEach((recipe) => {
    const missing = words.filter((word) => !hasWord(recipe.title, word));
    if (missing.length === 0) {
      (recipe.title.startsWith(text) ? starting : naming).push(recipe);
      return;
    }
    const found = missing.map((word) => recipe.ingredients.find((ingredient) => hasWord(ingredient.words, word)));
    if (found.every((ingredient) => ingredient !== undefined)) {
      byIngredient.push({recipe, ingredient: found[0].name});
    }
  });
  return {byName: [...starting, ...naming], byIngredient};
};
