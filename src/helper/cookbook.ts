import {createSelector} from '@reduxjs/toolkit';
import {isInCookbook} from '../api/recipeSelection';
import {IngredientNames, RecipeCollection} from '../api/types/collections';
import {Recipe} from '../api/types/recipes';
import {groupBy} from './arrays';
import {comparableText} from './ingredientMatching';
import {CollectionMembers, meeting, NO_FILTERS, searchable, SearchableRecipe} from './recipeSearch';

export const FAVOURITES_KEY = 'favourites';

/** A collection as a cookbook shows it. */
export interface ShownCollection {
  key: string;
  /** Absent for the favourites, which have no name of their own. */
  title?: string;
  onStartPage: boolean;
  /** What stands behind it. Several where members of a household call theirs the same. */
  collections: RecipeCollection[];
  recipes: SearchableRecipe[];
}

/** One cookbook with everything its screens show, worked out once for all of them. */
export interface Cookbook {
  /** What "all recipes" means here. */
  recipes: SearchableRecipe[];
  /** What is searched: in your own cookbook also the recipes of others you picked. */
  searched: SearchableRecipe[];
  collections: ShownCollection[];
  /** The recipe ids of every collection filled by hand. */
  members: CollectionMembers;
}

const isPicked = (recipe: Recipe, picked: ReadonlySet<number>) => recipe.favourite === true || picked.has(recipe.id!);

const favourites = (recipes: SearchableRecipe[]): ShownCollection => ({
  key: FAVOURITES_KEY,
  onStartPage: true,
  collections: [],
  recipes: recipes.filter(({recipe}) => recipe.favourite),
});

// What makes two collections the same for whoever reads them.
export const nameOf = ({title}: {title?: string}) => comparableText(title!.trim());

// In a household several may have a collection for the same thing; they are one there.
const mergedByTitle = (shown: ShownCollection[], order: SearchableRecipe[]): ShownCollection[] => {
  return [...groupBy(shown, nameOf).values()].map((same) => {
    if (same.length === 1) {
      return same[0];
    }
    const ids = new Set(same.flatMap(({recipes}) => recipes.map(({recipe}) => recipe.id)));
    return {
      ...same[0],
      onStartPage: same.some(({onStartPage}) => onStartPage),
      collections: same.flatMap(({collections}) => collections),
      recipes: order.filter(({recipe}) => ids.has(recipe.id)),
    };
  });
};

const alphabetical = new Intl.Collator().compare;

const cookbook = (all: SearchableRecipe[], collections: RecipeCollection[], householdId: string | undefined,
    today: string): Cookbook => {
  const members = new Map(collections.filter(({rule}) => !rule).map(({id, recipeIds}) => [id, new Set(recipeIds)]));
  const ownCookbook = householdId === undefined;
  const collectionsHere = collections
      .filter((collection) => ownCookbook ? collection.ownerDisplayName === null : collection.householdIds.includes(householdId))
      .sort((a, b) => alphabetical(a.title, b.title));
  const picked = new Set(ownCookbook ? collectionsHere.flatMap(({recipeIds}) => recipeIds) : []);
  const recipes = all.filter(({recipe}) => isInCookbook(recipe, householdId));
  const searched = ownCookbook ?
    all.filter(({recipe}) => isInCookbook(recipe) || isPicked(recipe, picked)) :
    recipes;
  const shown = collectionsHere.map((collection): ShownCollection => ({
    key: String(collection.id),
    title: collection.title,
    onStartPage: collection.onStartPage,
    collections: [collection],
    recipes: meeting(searched, collection.rule ?? {...NO_FILTERS, collectionIds: [collection.id]}, members, today),
  }));
  return {
    recipes,
    searched,
    collections: [favourites(searched), ...(ownCookbook ? shown : mergedByTitle(shown, searched))],
    members,
  };
};

// Every recipe you can read, ready to be searched.
export const selectSearchable = createSelector(
    [(recipes: Recipe[]) => recipes, (_recipes: Recipe[], otherNames: IngredientNames[]) => otherNames], searchable);

// Your own cookbook, or the one a household shows. Worked out again only when something it is made of changed.
export const selectCookbook = createSelector([
  (recipes: Recipe[], otherNames: IngredientNames[]) => selectSearchable(recipes, otherNames),
  (_recipes: Recipe[], _otherNames: IngredientNames[], collections: RecipeCollection[]) => collections,
  (_recipes: Recipe[], _otherNames: IngredientNames[], _collections: RecipeCollection[], householdId?: string) =>
    householdId,
  (_recipes: Recipe[], _otherNames: IngredientNames[], _collections: RecipeCollection[],
      _householdId: string | undefined, today: string) => today,
], cookbook);

/**
 * @param {Cookbook} shownCookbook the cookbook
 * @param {string} key a key of one of its collections, also one that is now part of another
 * @return {ShownCollection | undefined} that collection, unless it is gone
 */
export const collectionIn = (shownCookbook: Cookbook, key: string): ShownCollection | undefined =>
  shownCookbook.collections.find((shown) =>
    shown.key === key || shown.collections.some(({id}) => String(id) === key));

/**
 * @param {RecipeCollection[]} [collections] every collection you can see
 * @return {RecipeCollection[]} those you can put recipes into
 */
export const fillableByHand = (collections: RecipeCollection[] = []): RecipeCollection[] =>
  collections.filter(({mine, rule}) => mine && !rule).sort((a, b) => alphabetical(a.title, b.title));

/** A collection to put recipes into. Only you change yours, so what you add to someone else's goes into yours of that name. */
export interface CollectionToFill {
  key: string;
  title: string;
  /** Absent while you have none of that name. */
  ownId?: number;
  /** What is in yours. */
  recipeIds: number[];
  /** What others put into theirs, which only they take out. */
  othersRecipeIds: number[];
  /** The households showing theirs, which are to show yours too once you have it; absent for one only you have. */
  shownIn?: string[];
}

const toFill = (own: RecipeCollection | undefined, others: RecipeCollection[]): CollectionToFill => {
  const {title} = own ?? others[0];
  return {
    key: own ? String(own.id) : `others-${nameOf({title})}`,
    title,
    ownId: own?.id,
    recipeIds: own?.recipeIds ?? [],
    othersRecipeIds: others.flatMap(({recipeIds}) => recipeIds),
    shownIn: others.length > 0 ? others.flatMap(({householdIds}) => householdIds) : undefined,
  };
};

const othersByHand = (collections: RecipeCollection[]) =>
  collections.filter(({ownerDisplayName, rule}) => ownerDisplayName !== null && !rule);

/**
 * @param {RecipeCollection[]} [collections] every collection you can see
 * @return {object} yours, and those only others in your households have
 */
export const collectionsToFill = (collections: RecipeCollection[] = []): {own: CollectionToFill[], others: CollectionToFill[]} => {
  const own = fillableByHand(collections);
  const ownNames = new Set(own.map(nameOf));
  const others = othersByHand(collections).filter((collection) => !ownNames.has(nameOf(collection)));
  return {
    own: own.map((collection) => toFill(collection, [])),
    others: [...groupBy(others, nameOf).values()].map((same) => toFill(undefined, same))
        .sort((a, b) => alphabetical(a.title, b.title)),
  };
};

/**
 * @param {ShownCollection} shown a collection as a cookbook shows it
 * @param {RecipeCollection[]} [collections] every collection you can see
 * @return {CollectionToFill | undefined} where recipes added to it go, unless it fills itself
 */
export const shownToFill = (shown: ShownCollection, collections?: RecipeCollection[]): CollectionToFill | undefined => {
  const others = othersByHand(shown.collections);
  const [shownOwn] = fillableByHand(shown.collections);
  if (!shownOwn && others.length === 0) {
    return undefined;
  }
  return toFill(shownOwn ?? fillableByHand(collections).find((own) => nameOf(own) === nameOf(shown)), others);
};
