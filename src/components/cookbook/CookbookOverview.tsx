import {MaterialIcons} from '@expo/vector-icons';
import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {FAVOURITES_KEY} from '../../helper/cookbook';
import {overviewRows} from '../../helper/recipeListRows';
import {useCookbook, useServerWithoutCollections} from '../../helper/useCookbook';
import {useIsOnline} from '../../offline/useIsOnline';
import {EmptyNotice} from '../EmptyNotice';
import {QueryFallback} from '../QueryFallback';
import {ListedRecipe, RecipeList} from '../RecipeList';

interface Props {
  /** A household's cookbook instead of your own. */
  householdId?: string;
  onRecipePress: (recipe: ListedRecipe) => void;
  onRecipeLongPress?: (recipe: ListedRecipe) => void;
  selected?: ReadonlySet<number>;
  onCollectionPress: (key: string) => void;
  onSearchPress: () => void;
  /** Left out where recipes are only picked. */
  onNewCollection?: () => void;
}

// The start page of a cookbook: its collections, then all of its recipes.
export const CookbookOverview = ({householdId, onNewCollection, ...list}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const withoutCollections = useServerWithoutCollections();
  const {cookbook, error, refreshing, refetch} = useCookbook(householdId);
  const [allCollections, setAllCollections] = useState(false);
  const canCreate = onNewCollection !== undefined && online && !withoutCollections && householdId === undefined;

  const rows = useMemo(() => cookbook && overviewRows(t, {
    ...cookbook,
    collections: cookbook.collections.filter(({key}) => !withoutCollections || key !== FAVOURITES_KEY),
  }, {allCollections, canCreate}), [cookbook, t, allCollections, canCreate, withoutCollections]);

  if (!rows) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  if (cookbook?.searched.length === 0) {
    return (
      <EmptyNotice style={styles.empty} icon={NO_FOOD_ICON} text={householdId === undefined ?
        t('screens.overview.noRecipesMessage') :
        t('screens.households.recipeCount', {count: 0})} />
    );
  }
  return (
    <View style={styles.fill}>
      <RecipeList
        {...list}
        rows={rows}
        onHeadingAction={onNewCollection}
        onMorePress={() => setAllCollections(!allCollections)}
        refresh={{refreshing, onRefresh: refetch}} />
    </View>
  );
};

const NO_FOOD_ICON = ({size, color}: {size: number, color: string}) =>
  <MaterialIcons name="no-food" size={size} color={color} />;

const styles = StyleSheet.create({
  fill: {flex: 1},
  empty: {flex: 1},
});
