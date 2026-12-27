import React, {ComponentRef, useEffect, useMemo, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {RefreshControl, StyleSheet, View} from 'react-native';
import {Button, Icon, Text, TouchableRipple} from 'react-native-paper';
import {DataProvider, LayoutProvider, RecyclerListView} from 'recyclerlistview';
import {Recipe} from '../api/types/recipes';
import {collectionColumnsFor, columnsFor, RECIPE_TILE_HEIGHT, resultColumnsFor} from '../helper/recipeGrid';
import {HeadingRow, ListRow, listRowHasChanged, MoreRow, RecipeRow} from '../helper/recipeListRows';
import {useStableCallback} from '../helper/useStableCallback';
import {useAppTheme} from '../styles/CentralStyles';
import {CollectionTile} from './CollectionTile';
import {RecipeResultRow} from './RecipeResultRow';
import {RecipeTile} from './RecipeTile';

/** What a row can say about a recipe. */
export type ListedRecipe = Pick<Recipe, 'title'> & {id: number};

interface Props {
  rows: ListRow[];
  onRecipePress: (recipe: ListedRecipe) => void;
  onRecipeLongPress?: (recipe: ListedRecipe) => void;
  onCollectionPress?: (key: string) => void;
  onSearchPress?: () => void;
  onHeadingAction?: () => void;
  onMorePress?: () => void;
  /** The ids of the recipes picked, while picking some. */
  selected?: ReadonlySet<number>;
  /** Those of them that cannot be left out again. */
  fixed?: ReadonlySet<number>;
  /** What is listed. Something else is shown from its top. */
  listed?: string;
  /** Without it the list cannot be pulled down. */
  refresh?: {refreshing: boolean, onRefresh: () => void};
}

/**
 * Every list of recipes: only what is on screen is drawn, so it stays as quick with thousands of them.
 *
 * @param {Props} props the rows and what pressing them does
 * @return {JSX.Element} the list
 */
export const RecipeList = (props: Props) => {
  const [width, setWidth] = useState(0);
  const {rows, selected, fixed} = props;
  // Unchanged rows are not drawn again and would keep an old one.
  const onRecipePress = useStableCallback(props.onRecipePress);

  const searching = props.listed !== undefined;
  const list = useRef<ComponentRef<typeof RecyclerListView>>(null);
  useEffect(() => list.current?.scrollToTop(), [props.listed]);

  const dataProvider = useMemo(() => new DataProvider(listRowHasChanged).cloneWithRows(rows), [rows]);

  // Handed a layout provider it has not seen before, RecyclerListView rebuilds its layout
  // and re-anchors the scroll offset to the top edge of the first visible row. Building one
  // per render therefore snapped the list to a row boundary on every state change, which
  // showed up as a jump when entering multi selection mode while scrolled mid row.
  const layoutProvider = useMemo(() => layoutProviderFor(rows, width, !searching), [rowTypesOf(rows), width, searching]);

  // Which recipes are selected is not part of the row data. RecyclerListView repaints its rows for
  // exactly this case when the extended state changes identity.
  const extendedState = useMemo(() => ({selected, fixed}), [selected, fixed]);

  // Rows carry no key: RecyclerListView reuses a cell for another row, and a key that follows the row
  // would unmount and mount the whole tile again on every reuse, which is what recycling avoids.
  const renderRow = (_type: string | number, row: ListRow): React.JSX.Element => {
    switch (row.type) {
      case 'search':
        return <SearchButton onPress={props.onSearchPress} />;
      case 'heading':
      case 'subheading':
        return <Heading heading={row} onAction={props.onHeadingAction} />;
      case 'collection':
        return <CollectionTile collection={row} onPress={() => props.onCollectionPress?.(row.key)} />;
      case 'more':
        return <MoreButton more={row} onPress={props.onMorePress} />;
      case 'recipe':
        return renderTile(row);
      case 'result':
        return <RecipeResultRow recipe={row} chosen={selected?.has(row.id)}
          fixed={fixed?.has(row.id)} onPress={() => onRecipePress(row)} />;
    }
  };

  const renderTile = (recipe: RecipeRow) => (
    <RecipeTile
      title={recipe.title}
      coverImageUuid={recipe.coverImageUuid}
      subtitle={recipe.detail}
      favourite={recipe.favourite}
      onPress={() => onRecipePress(recipe)}
      onLongPress={() => props.onRecipeLongPress?.(recipe)}
      selectable={selected !== undefined}
      selected={selected?.has(recipe.id)} />
  );

  return (
    <View style={styles.container} onLayout={({nativeEvent}) => setWidth(nativeEvent.layout.width)}>
      {width > 0 && rows.length > 0 &&
        <RecyclerListView
          ref={list}
          style={styles.fill}
          suppressBoundedSizeException={true}
          layoutProvider={layoutProvider}
          dataProvider={dataProvider}
          extendedState={extendedState}
          renderAheadOffset={1000}
          canChangeSize={true}
          scrollViewProps={{
            keyboardShouldPersistTaps: 'handled',
            refreshControl: props.refresh && <RefreshControl {...props.refresh} />,
          }}
          rowRenderer={renderRow} />
      }
    </View>
  );
};

const SearchButton = ({onPress}: {onPress?: () => void}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return (
    <TouchableRipple testID='open-search' borderless accessibilityRole='button' onPress={onPress}
      style={[styles.search, {backgroundColor: colors.elevation.level3}]}>
      <View style={styles.searchContent}>
        <Icon source="magnify" size={24} color={colors.onSurfaceVariant} />
        <Text variant="bodyLarge" style={{color: colors.onSurfaceVariant}}>{t('screens.search.prompt')}</Text>
      </View>
    </TouchableRipple>
  );
};

const Heading = ({heading, onAction}: {heading: HeadingRow, onAction?: () => void}) => {
  const {colors} = useAppTheme();
  const minor = heading.type === 'subheading';
  return (
    <View style={styles.heading}>
      <Text variant={minor ? 'titleSmall' : 'titleMedium'} accessibilityRole='header' numberOfLines={1}
        style={[styles.fill, minor ? {color: colors.onSurfaceVariant} : styles.bold]}>
        {heading.title}
      </Text>
      {heading.action && <Button compact icon="plus" textColor={colors.primaryText} onPress={onAction}>{heading.action}</Button>}
    </View>
  );
};

const MoreButton = ({more, onPress}: {more: MoreRow, onPress?: () => void}) => {
  const {colors} = useAppTheme();
  return (
    <View style={styles.more}>
      <Button compact icon={more.open ? 'chevron-up' : 'chevron-down'} textColor={colors.primaryText} onPress={onPress}>
        {more.label}
      </Button>
    </View>
  );
};

const ROW_HEIGHTS: Record<ListRow['type'], number> = {
  search: 76,
  heading: 52,
  subheading: 36,
  collection: 108,
  more: 48,
  recipe: RECIPE_TILE_HEIGHT,
  result: 72,
};

const columnsOf = (type: ListRow['type'], width: number): number => {
  switch (type) {
    case 'recipe':
      return columnsFor(width);
    case 'collection':
      return collectionColumnsFor(width);
    case 'result':
      return resultColumnsFor(width);
    default:
      return 1;
  }
};

// Whether two lists of rows are laid out the same: what each row says does not matter for that.
const rowTypesOf = (rows: ListRow[]): string =>
  rows.map(({type}, index) => type === rows[index - 1]?.type ? '' : `${index}${type}`).join('');

const layoutProviderFor = (rows: ListRow[], width: number, keepsPosition: boolean) => {
  const provider = new LayoutProvider(
      // Asked again with more rows of the last type, which do not need a new provider.
      (index) => (rows[index] ?? rows[rows.length - 1]).type,
      (type, dimension) => {
        const rowType = type as ListRow['type'];
        dimension.width = width / columnsOf(rowType, width);
        dimension.height = ROW_HEIGHTS[rowType];
      },
  );
  // Otherwise it scrolls back to the row it was at, after the list went to its top.
  provider.shouldRefreshWithAnchoring = keepsPosition;
  return provider;
};

const styles = StyleSheet.create({
  container: {flex: 1, minHeight: 1, minWidth: 1},
  fill: {flex: 1},
  bold: {fontWeight: 'bold'},
  search: {margin: 12, borderRadius: 26},
  searchContent: {height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16},
  heading: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 4},
  more: {flex: 1, alignItems: 'center', justifyContent: 'center'},
});
