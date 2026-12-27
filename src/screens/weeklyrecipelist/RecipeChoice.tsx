import React from 'react';
import {useTranslation} from 'react-i18next';
import {CollectionView} from '../../components/cookbook/CollectionView';
import {CookbookOverview} from '../../components/cookbook/CookbookOverview';
import {CookbookSearch} from '../../components/cookbook/CookbookSearch';
import {ListedRecipe} from '../../components/RecipeList';
import {collectionIn} from '../../helper/cookbook';
import {collectionTitle} from '../../helper/recipeListRows';
import {useCookbook} from '../../helper/useCookbook';

/** Which part of the cookbook is open. */
export type RecipeView = {kind: 'overview' | 'search'} | {kind: 'collection', key: string, title: string};

export const OVERVIEW: RecipeView = {kind: 'overview'};

interface Props {
  view: RecipeView;
  onViewChange: (view: RecipeView) => void;
  householdId?: string;
  onRecipePress: (recipe: ListedRecipe) => void;
}

// The cookbook inside of a popup, which has no screens to open.
export const RecipeChoice = ({view, onViewChange, householdId, onRecipePress}: Props) => {
  const {t} = useTranslation('translation');
  const {cookbook} = useCookbook(householdId);
  const collectionOf = (key: string) => cookbook && collectionIn(cookbook, key);
  const shown = view.kind === 'collection' ? collectionOf(view.key) : undefined;

  if (view.kind === 'search') {
    return <CookbookSearch householdId={householdId} onRecipePress={onRecipePress} />;
  }
  if (shown) {
    return <CollectionView collection={shown} onRecipePress={onRecipePress} />;
  }
  return (
    <CookbookOverview
      householdId={householdId}
      onRecipePress={onRecipePress}
      onSearchPress={() => onViewChange({kind: 'search'})}
      onCollectionPress={(key) => {
        const opened = collectionOf(key);
        if (opened) {
          onViewChange({kind: 'collection', key, title: collectionTitle(t, opened)});
        }
      }} />
  );
};
