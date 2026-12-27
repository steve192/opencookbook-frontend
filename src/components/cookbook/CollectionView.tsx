import React, {useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {FAVOURITES_KEY, ShownCollection} from '../../helper/cookbook';
import {collectionRows} from '../../helper/recipeListRows';
import {todayKey} from '../../helper/weekplan';
import {EmptyNotice} from '../EmptyNotice';
import {ListedRecipe, RecipeList} from '../RecipeList';

interface Props {
  collection: ShownCollection;
  onRecipePress: (recipe: ListedRecipe) => void;
  onRecipeLongPress?: (recipe: ListedRecipe) => void;
  selected?: ReadonlySet<number>;
  refresh?: {refreshing: boolean, onRefresh: () => void};
  /** Offered while it is empty; left out where you cannot. */
  onPickRecipes?: () => void;
}

// The recipes of one collection.
export const CollectionView = ({collection, onPickRecipes, ...list}: Props) => {
  const {t} = useTranslation('translation');
  const today = todayKey();
  const rows = useMemo(() => collectionRows(t, collection, today), [t, collection, today]);

  if (rows.length === 0) {
    const favourites = collection.key === FAVOURITES_KEY;
    return (
      <View style={styles.empty}>
        <EmptyNotice icon={favourites ? 'heart-outline' : 'folder-open-outline'}
          text={t(favourites ? 'screens.collections.noFavourites' : 'screens.collections.empty')} />
        {onPickRecipes && <Button mode="contained" onPress={onPickRecipes}>{t('screens.collections.pickRecipes')}</Button>}
      </View>
    );
  }
  return <RecipeList {...list} rows={rows} />;
};

const styles = StyleSheet.create({
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center'},
});
