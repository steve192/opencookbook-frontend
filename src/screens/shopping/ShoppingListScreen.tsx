import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {CompositeScreenProps} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Pressable, RefreshControl, StyleSheet, View} from 'react-native';
import Animated, {FadeIn, FadeOut} from 'react-native-reanimated';
import {Appbar, Surface, Text} from 'react-native-paper';
import {TileLook} from '../../components/shopping/FlyingTile';
import {ShoppingListMenu} from '../../components/shopping/ShoppingListMenu';
import {useTileFlights} from '../../components/shopping/useTileFlights';
import {ShoppingItem, ShoppingList, ShoppingRegular} from '../../api/types/shopping';
import {newClientId} from '../../helper/clientId';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {activeItems, recentlyBought, visibleItems} from '../../helper/shopping/listItems';
import {additionOf} from '../../helper/shopping/suggestions';
import {
  changeShoppingList,
  moveShoppingItems,
  ShoppingChange,
  syncShoppingList,
} from '../../helper/shopping/shoppingSync';
import {BOUGHT_HEADER_KEY, boughtKey, listKey, sheetKey, suggestedKey} from '../../helper/shopping/tileKeys';
import {TILE_AREA_PADDING} from '../../helper/shopping/tileLayout';
import {indexTiles, Offer} from '../../helper/shopping/tiles';
import {useEarlierEntries} from '../../helper/shopping/useEarlierEntries';
import {useListName} from '../../helper/shopping/useListName';
import {useShoppingLists} from '../../helper/shopping/useShoppingLists';
import {useShoppingVocabulary} from '../../helper/shopping/useShoppingVocabulary';
import {useStableCallback} from '../../helper/useStableCallback';
import {shownLanguage} from '../../i18n/languages';
import {AppbarOptions, setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps, OverviewNavigationProps} from '../../navigation/NavigationRoutes';
import {recentlyBoughtToggled} from '../../redux/features/settingsSlice';
import {shoppingListChosen} from '../../redux/features/shoppingSlice';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {ItemTile} from './ItemTile';
import {QuickAdd} from './QuickAdd';
import {RecentlyBoughtHeader} from './RecentlyBoughtHeader';
import {ItemEdit, ShoppingItemDialog} from './ShoppingItemDialog';
import {SuggestionDialog} from './SuggestionDialog';
import {SuggestionSection} from './SuggestionSection';
import {TILE_LAYOUT, TileGrid} from './TileGrid';
import {useFollowNewest} from './useFollowNewest';
import {useItemSelection} from './useItemSelection';
import {useQuickAdd} from './useQuickAdd';
import {useSuggestions} from './useSuggestions';
import {useWebFlip} from './useWebFlip';
import {AppScrollView} from '../../components/AppScrollView';
import {EmptyNotice} from '../../components/EmptyNotice';
import {ILLUSTRATIONS} from '../../components/illustrations';
import {QueryFallback} from '../../components/QueryFallback';

type Props =
    CompositeScreenProps<
        BottomTabScreenProps<OverviewNavigationProps, 'ShoppingScreen'>,
        NativeStackScreenProps<MainNavigationProps, 'OverviewScreen'>
    >;

// The list to shop with: tap a tile when it is in the basket, type or browse to add.
export const ShoppingListScreen = (props: Props) => {
  const {t, i18n} = useTranslation('translation');
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const isOnline = useIsOnline();
  const {lists, known, error, reload} = useShoppingLists();
  const activeListId = useAppSelector((state) => state.shopping.activeListId);
  const held = useAppSelector((state) => activeListId === null ? undefined : state.shopping.sync[activeListId]);
  const boughtCollapsed = useAppSelector((state) => state.settings.recentlyBoughtCollapsed);
  const {tiles, unitWords} = useShoppingVocabulary();

  const [openItem, setOpenItem] = useState<ShoppingItem>();
  const [openSuggestion, setOpenSuggestion] = useState<ShoppingRegular>();
  const [refreshing, setRefreshing] = useState(false);
  const quickAdd = useQuickAdd(props.navigation);
  const selection = useItemSelection(props.navigation);
  const follow = useFollowNewest(quickAdd.adding, LIST_END_PADDING);
  const flights = useTileFlights();
  // The empty list's notice and the sections below it slide as they move, like the tiles.
  const flipBlocks = useWebFlip(true);

  const activeList = lists.find((list) => list.id === activeListId);
  const otherLists = lists.filter((list) => list.id !== activeListId);
  const nameOf = useListName();
  const items = useMemo(
      () => visibleItems(held), [held]);
  const active = useMemo(() => activeItems(items), [items]);
  const bought = useMemo(() => recentlyBought(items), [items]);
  const earlier = useEarlierEntries(activeList, bought);
  const suggestions = useSuggestions(activeList, items, bought);
  const language = shownLanguage(i18n);
  const tileIndex = useMemo(() => indexTiles(tiles, language), [tiles, language]);

  const refresh = useCallback(async () => {
    if (!isOnline) {
      return;
    }
    await reload();
    if (activeListId !== null) {
      suggestions.reload();
      await dispatch(syncShoppingList(activeListId));
    }
  }, [isOnline, activeListId, suggestions.reload, reload]);

  const chooseList = (list: ShoppingList) => {
    dispatch(shoppingListChosen(list.id));
    void dispatch(syncShoppingList(list.id));
  };

  const manageLists = () => props.navigation.navigate('ShoppingListsScreen');
  const showHistory = () => activeList && props.navigation.navigate('ShoppingHistoryScreen', {listId: activeList.id});

  const startMoving = () => {
    quickAdd.stop();
    selection.start();
  };

  const moveTo = (target: ShoppingList) => {
    const chosen = active.filter((item) => selection.selected.has(item.id));
    if (activeListId !== null && chosen.length > 0) {
      dispatch(moveShoppingItems(activeListId, target.id, chosen));
      SnackbarUtil.show({message: t('screens.shopping.itemsMoved', {list: nameOf(target)})});
    }
    selection.stop();
  };

  const browsingHeader = (): AppbarOptions => ({
    title: activeList ? nameOf(activeList) : t('screens.shopping.screenTitle'),
    leading: undefined,
    actions: (
      <>
        <Appbar.Action icon="history" color={theme.colors.onPrimary}
          accessibilityLabel={t('screens.shopping.history.title')} disabled={!activeList} onPress={showHistory} />
        <ShoppingListMenu
          lists={lists}
          selectedId={activeListId}
          renderAnchor={(open) => <Appbar.Action icon="format-list-bulleted" color={theme.colors.onPrimary}
            accessibilityLabel={t('screens.shopping.switchList')} onPress={open} />}
          onChoose={chooseList}
          extraItems={[
            ...(otherLists.length > 0 && active.length > 0 ?
              [{title: t('screens.shopping.moveItems'), icon: MOVE_ICON, onPress: startMoving}] : []),
            {title: t('screens.shopping.manageLists'), icon: 'cog-outline', onPress: manageLists},
          ]} />
      </>
    ),
  });

  const selectingHeader = (): AppbarOptions => ({
    title: t('common.selected', {count: selection.selected.size}),
    leading: <Appbar.Action icon="close" color={theme.colors.onPrimary} accessibilityLabel={t('common.cancel')}
      onPress={selection.stop} />,
    actions: (
      <ShoppingListMenu
        lists={otherLists}
        renderAnchor={(open) => <Appbar.Action icon={MOVE_ICON} color={theme.colors.onPrimary}
          disabled={selection.selected.size === 0} accessibilityLabel={t('screens.shopping.moveTo')}
          onPress={open} />}
        onChoose={moveTo} />
    ),
  });

  useEffect(() => {
    const applyHeaderOptions = () => {
      if (!props.navigation.isFocused()) {
        return;
      }
      setAppbarOptions(props.navigation.getParent(), selection.selecting ? selectingHeader() : browsingHeader());
    };
    applyHeaderOptions();
    return props.navigation.addListener('focus', () => {
      applyHeaderOptions();
      void refresh();
    });
  }, [props.navigation, lists, activeList, activeListId, active, theme, refresh, selection.selecting,
    selection.selected]);

  useEffect(() => selection.stop(), [activeListId, selection.stop]);

  const change = (op: ShoppingChange) => activeListId !== null && dispatch(changeShoppingList(activeListId, op));

  const addFrom = (sourceKey: string, look: TileLook, op: ShoppingChange) =>
    flights.launch({sourceKey: sheetKey(sourceKey), targetKey: listKey(look.name), tile: look}, () => {
      change(op);
      quickAdd.next();
    }, follow.reveal);

  const add = (offer: Offer, spec: string | null) =>
    addFrom(offer.key, {name: offer.name, spec, icon: offer.icon, aisle: offer.aisle}, {
      type: 'ADD', itemId: newClientId(), name: offer.name, spec,
      aisle: offer.placed ? offer.aisle : null, icon: offer.placed ? offer.icon : null,
    });

  const addSuggestion = (regular: ShoppingRegular) =>
    flights.launch({sourceKey: suggestedKey(regular.name), targetKey: listKey(regular.name),
      tile: {name: regular.name, spec: null, icon: regular.icon, aisle: regular.aisle}},
    () => change(additionOf(regular, newClientId())));

  const addAllSuggestions = () => suggestions.suggested.forEach((regular) => change(additionOf(regular, newClientId())));

  // Between an item's list tile and its place in recently bought, which is the header while collapsed.
  const boughtRoute = (item: ShoppingItem, way: 'to' | 'from') => {
    const bought = boughtCollapsed ? BOUGHT_HEADER_KEY : boughtKey(item.name);
    const [sourceKey, targetKey] = way === 'to' ? [listKey(item.name), bought] : [bought, listKey(item.name)];
    return {sourceKey, targetKey, tile: lookOf(item), shrunk: boughtCollapsed ? way : undefined};
  };

  const tick = (item: ShoppingItem) => {
    void flights.launch(boughtRoute(item, 'to'), () => change({type: 'BUY', itemId: item.id}));
    SnackbarUtil.show({
      message: t('screens.shopping.ticked', {name: item.name}),
      action: t('common.undo'),
      onAction: () => restore(item, item.spec),
    });
  };

  // Without a spec, as bought again; undoing a tick keeps it. Stable, as an undo may come after the section was toggled.
  const restore = useStableCallback((item: ShoppingItem, spec?: string | null) =>
    flights.launch(boughtRoute(item, 'from'), () => change({type: 'RESTORE', itemId: item.id, spec})));

  const onPress = useStableCallback((item: ShoppingItem) => selection.selecting ? selection.toggle(item.id) : tick(item));
  const onLongPress = useStableCallback((item: ShoppingItem) =>
    selection.selecting ? selection.toggle(item.id) : setOpenItem(item));
  const onAddSuggestion = useStableCallback((regular: ShoppingRegular) => void addSuggestion(regular));

  const save = (item: ShoppingItem, changes: ItemEdit) => {
    if (Object.values(changes).some((value) => value !== undefined)) {
      change({type: 'UPDATE', itemId: item.id, ...changes});
    }
  };

  const remove = (item: ShoppingItem) => {
    change({type: 'DELETE', itemId: item.id});
    SnackbarUtil.show({message: t('screens.shopping.itemRemoved', {name: item.name})});
  };

  if (!known) {
    return <QueryFallback error={error} onRetry={reload} />;
  }

  return (
    <Surface style={CentralStyles.screen}>
      {!isOnline && <Text variant="bodySmall" style={styles.hint}>{t('screens.shopping.offlineHint')}</Text>}
      <View ref={follow.areaRef} style={styles.listArea} collapsable={false}>
        <AppScrollView
          {...follow.listProps}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
            setRefreshing(true);
            void refresh().finally(() => setRefreshing(false));
          }} />}>
          {active.length === 0 && !quickAdd.adding &&
            <View style={styles.empty}>
              <Animated.View layout={TILE_LAYOUT}>
                <View ref={flipBlocks(NOTICE_KEY)} collapsable={false}>
                  <EmptyNotice icon={ILLUSTRATIONS.basket} text={t('screens.shopping.empty')} />
                </View>
              </Animated.View>
            </View>}
          <TileGrid byAisle={!quickAdd.adding} animated items={active} keyOf={(item) => item.id}
            still={(item) => flights.isMoving(listKey(item.name))}
            renderTile={(item) => (
              <ItemTile item={item} selected={selection.selected.has(item.id)}
                hidden={flights.isMoving(listKey(item.name))}
                viewRef={flights.register(listKey(item.name))} onPress={onPress} onLongPress={onLongPress} />
            )} />
          {!quickAdd.adding && !selection.selecting &&
            <Animated.View layout={TILE_LAYOUT} entering={FadeIn} exiting={FadeOut}>
              <View ref={flipBlocks(SECTIONS_KEY)} collapsable={false}>
                <SuggestionSection suggested={suggestions.suggested}
                  isMoving={(regular) => flights.isMoving(suggestedKey(regular.name))}
                  register={(regular) => flights.register(suggestedKey(regular.name))} onAdd={onAddSuggestion}
                  onAddAll={addAllSuggestions} onLongPress={setOpenSuggestion} />
                {suggestions.recentlyBought.length > 0 &&
                  <RecentlyBoughtHeader collapsed={boughtCollapsed} onToggle={() => dispatch(recentlyBoughtToggled())}
                    titleRef={flights.register(BOUGHT_HEADER_KEY)} />}
                {/* Mounted while empty too, so the first tile ticked off already animates into it, and hidden rather
                    than unmounted while collapsed, which would animate every tile out. */}
                <View style={boughtCollapsed ? styles.hidden : undefined}>
                  <TileGrid animated items={suggestions.recentlyBought} keyOf={(item) => item.id}
                    still={(item) => flights.isMoving(boughtKey(item.name))}
                    renderTile={(item) => (
                      <ItemTile item={item} muted hidden={flights.isMoving(boughtKey(item.name))}
                        viewRef={flights.register(boughtKey(item.name))} onPress={restore} onLongPress={setOpenItem} />
                    )} />
                </View>
              </View>
            </Animated.View>}
        </AppScrollView>
        {quickAdd.adding &&
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t('common.cancel')}
            onPress={quickAdd.stop} />}
      </View>
      <QuickAdd adding={quickAdd.adding} showField={!selection.selecting} inputRef={quickAdd.fieldRef}
        typedRef={quickAdd.typedRef} onStart={quickAdd.start} onCancel={quickAdd.stop} tiles={tileIndex}
        unitWords={unitWords} earlier={earlier} active={active} onAdd={add}
        registerSource={(key) => flights.register(sheetKey(key))} />
      {flights.copies}
      {openItem &&
        <ShoppingItemDialog
          item={openItem}
          onDismiss={() => setOpenItem(undefined)}
          onSave={(changes) => save(openItem, changes)}
          onRemove={() => remove(openItem)} />}
      {openSuggestion &&
        <SuggestionDialog
          regular={openSuggestion}
          onDismiss={() => setOpenSuggestion(undefined)}
          onAdd={() => void addSuggestion(openSuggestion)}
          onNotNow={() => void suggestions.putOff(openSuggestion)}
          onNever={() => void suggestions.neverSuggest(openSuggestion)} />}
    </Surface>
  );
};

const lookOf = (item: ShoppingItem): TileLook =>
  ({name: item.name, spec: item.spec, icon: item.icon, aisle: item.aisle});

const LIST_END_PADDING = 32;
const NOTICE_KEY = 'notice';
const SECTIONS_KEY = 'sections';
const MOVE_ICON = 'folder-move-outline';

const styles = StyleSheet.create({
  listArea: {flex: 1},
  // Grows to the area's height, so an empty list's notice can take the space above the sections.
  content: {flexGrow: 1, padding: TILE_AREA_PADDING, paddingBottom: LIST_END_PADDING},
  empty: {flexGrow: 1, justifyContent: 'center'},
  hidden: {display: 'none'},
  hint: {marginHorizontal: TILE_AREA_PADDING, marginVertical: 8},
});
