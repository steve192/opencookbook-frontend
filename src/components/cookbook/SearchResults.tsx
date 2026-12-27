import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet} from 'react-native';
import {ListRow} from '../../helper/recipeListRows';
import {EmptyNotice} from '../EmptyNotice';
import {ListedRecipe, RecipeList} from '../RecipeList';

interface Props {
  rows: ListRow[];
  /** What was searched for. */
  search: string;
  onRecipePress: (recipe: ListedRecipe) => void;
  selected?: ReadonlySet<number>;
  fixed?: ReadonlySet<number>;
}

// What a search found, or that it found nothing.
export const SearchResults = ({rows, search, ...list}: Props) => {
  const {t} = useTranslation('translation');
  return rows.length > 0 ?
    <RecipeList {...list} rows={rows} listed={search} /> :
    <EmptyNotice style={styles.nothing} icon="magnify-close" text={t('screens.search.nothingFound')} />;
};

const styles = StyleSheet.create({
  nothing: {flex: 1},
});
