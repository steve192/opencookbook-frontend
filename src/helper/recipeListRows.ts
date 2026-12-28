import {TFunction} from 'i18next';
import {Cookbook, ShownCollection} from './cookbook';
import {lastCookedText} from './lastCooked';
import {formatRecipeTime} from './recipeDuration';
import {titleImageUuid} from './recipeImages';
import {SearchableRecipe, SearchResult} from './recipeSearch';

/**
 * A row of a recipe list carries everything that row shows.
 *
 * RecyclerListView decides whether to repaint a row by comparing row data alone, so a tile
 * that reads what it shows from somewhere else keeps whatever it was first rendered with
 * until scrolling recycles it.
 */
export type ListRow = SearchRow | HeadingRow | CollectionRow | MoreRow | RecipeRow;

/** The way into searching. */
interface SearchRow {
  type: 'search';
}

export interface HeadingRow {
  type: 'heading' | 'subheading';
  title: string;
  /** What can be done about it, at the right. */
  action?: string;
}

export interface CollectionRow {
  type: 'collection';
  key: string;
  title: string;
  recipeCount: number;
  coverImageUuid?: string;
  icon?: string;
}

/** Unfolds the collections that are not all shown at first. */
export interface MoreRow {
  type: 'more';
  label: string;
  open: boolean;
}

export interface RecipeRow {
  /** A tile to browse, or a line in the results of a search. */
  type: 'recipe' | 'result';
  id: number;
  title: string;
  coverImageUuid?: string;
  detail?: string;
  favourite: boolean;
}

/** With the favourites two rows on a phone. */
const COLLECTIONS_AT_FIRST = 6;

/** What a recipe's row says under its title. */
export type RecipeDetail = (recipe: SearchableRecipe) => string | undefined;

const row = (type: RecipeRow['type'], {recipe}: SearchableRecipe, detail: string | undefined): RecipeRow => ({
  type,
  id: recipe.id,
  title: recipe.title,
  coverImageUuid: titleImageUuid(recipe),
  detail,
  favourite: recipe.favourite === true,
});

const details = (...parts: (string | undefined)[]) => parts.filter((part) => part !== undefined).join(' · ') || undefined;

/**
 * How long it takes, and whose it is where that is not you.
 *
 * @param {TFunction} t the translation function
 * @return {RecipeDetail} what to say about a recipe
 */
export const timeAndOwner = (t: TFunction): RecipeDetail => ({recipe}) => details(formatRecipeTime(recipe),
    recipe.ownerDisplayName ? t('screens.households.ownedBy', {name: recipe.ownerDisplayName}) : undefined);

const lastCooked = (t: TFunction, today: string): RecipeDetail => ({recipe}) =>
  lastCookedText(t, recipe.lastCookedOn, today);

/**
 * @param {SearchableRecipe[]} recipes the recipes
 * @param {RecipeDetail} detail what to say about each
 * @return {ListRow[]} a tile for each
 */
const recipeTiles = (recipes: SearchableRecipe[], detail: RecipeDetail): ListRow[] =>
  recipes.map((recipe) => row('recipe', recipe, detail(recipe)));

export const collectionTitle = (t: TFunction, {title}: ShownCollection): string =>
  title ?? t('screens.collections.favourites');

const fillsItself = ({collections}: ShownCollection) => collections.some(({rule}) => rule);

const collectionTile = (t: TFunction, shown: ShownCollection): ListRow => ({
  type: 'collection',
  key: shown.key,
  title: collectionTitle(t, shown),
  recipeCount: shown.recipes.length,
  coverImageUuid: shown.recipes.map(({recipe}) => titleImageUuid(recipe)).find((uuid) => uuid !== undefined),
  icon: fillsItself(shown) ? 'auto-fix' : undefined,
});

/**
 * The start page of a cookbook: searching, its collections, and the recipes nobody put into one on the start page.
 *
 * @param {TFunction} t the translation function
 * @param {Cookbook} cookbook the cookbook
 * @param {object} options whether every collection is shown, and whether new ones can be made
 * @return {ListRow[]} the rows
 */
export const overviewRows = (t: TFunction, {collections, recipes}: Cookbook,
    options: {allCollections: boolean, canCreate: boolean}): ListRow[] => {
  const onStartPage = collections.filter((shown) => shown.onStartPage);
  const others = collections.filter((shown) => !shown.onStartPage);
  // A rule can match every recipe, e.g. "not cooked in a while" before any was cooked, and would leave none to list.
  const sortedIn = onStartPage.filter((shown) => !fillsItself(shown));
  const inCollections = new Set(sortedIn.flatMap((shown) => shown.recipes.map(({recipe}) => recipe.id)));
  const rest = recipes.filter(({recipe}) => !inCollections.has(recipe.id));
  const foldable = others.length > 0 || onStartPage.length > COLLECTIONS_AT_FIRST;
  const {allCollections} = options;
  const tile = (shown: ShownCollection) => collectionTile(t, shown);
  const heading: ListRow = {type: 'heading', title: t('screens.collections.title'),
    action: options.canCreate ? t('screens.collections.new') : undefined};
  return [
    {type: 'search'},
    ...(collections.length > 0 || options.canCreate ? [heading] : []),
    ...(allCollections ? onStartPage : onStartPage.slice(0, COLLECTIONS_AT_FIRST)).map(tile),
    ...(allCollections && others.length > 0 ?
      [{type: 'subheading', title: t('screens.collections.notOnStartPage')} as const, ...others.map(tile)] :
      []),
    ...(foldable ? [{type: 'more', open: allCollections, label: allCollections ?
      t('screens.collections.showFewer') :
      t('screens.collections.showAll', {count: collections.length})} as const] : []),
    ...(rest.length > 0 ?
      [{type: 'heading', title: t(rest.length < recipes.length ? 'screens.overview.moreRecipes' : 'screens.overview.allRecipes',
          {count: rest.length})} as const] :
      []),
    ...recipeTiles(rest, timeAndOwner(t)),
  ];
};

/**
 * @param {TFunction} t the translation function
 * @param {ShownCollection} shown an opened collection
 * @param {string} today today's day (yyyy-MM-dd)
 * @return {ListRow[]} its recipes, saying when they were last cooked where that is why they are in it
 */
export const collectionRows = (t: TFunction, {collections, recipes}: ShownCollection, today: string): ListRow[] =>
  recipeTiles(recipes, collections.some(({rule}) => rule?.longNotCooked) ? lastCooked(t, today) : timeAndOwner(t));

/**
 * @param {TFunction} t the translation function
 * @param {SearchResult} result what a search found
 * @param {RecipeDetail} detail what to say about a recipe found by its name
 * @return {ListRow[]} a line for each recipe
 */
export const resultRows = (t: TFunction, {byName, byIngredient}: SearchResult, detail: RecipeDetail): ListRow[] => [
  ...byName.map((recipe) => row('result', recipe, detail(recipe))),
  ...(byIngredient.length > 0 ? [{type: 'subheading', title: t('screens.search.inIngredients')} as const] : []),
  ...byIngredient.map(({recipe, ingredient}) =>
    row('result', recipe, t('screens.search.withIngredient', {name: ingredient}))),
];

/**
 * @param {ListRow} before the row as it was
 * @param {ListRow} now the row as it is now
 * @return {boolean} whether it shows anything else
 */
export const listRowHasChanged = (before: ListRow, now: ListRow): boolean => {
  const old = before as object as Record<string, unknown>;
  const current = now as object as Record<string, unknown>;
  return [...Object.keys(old), ...Object.keys(current)].some((key) => old[key] !== current[key]);
};
