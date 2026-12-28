import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {CompositeScreenProps} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Appbar, Divider, FAB, Menu, Surface} from 'react-native-paper';
import {useGetCollectionsQuery} from '../api/endpoints/collections';
import {RecipeFilters} from '../api/types/collections';
import {Household} from '../api/types/households';
import {CollectionView} from '../components/cookbook/CollectionView';
import {CookbookOverview} from '../components/cookbook/CookbookOverview';
import {RecipePicker} from '../components/cookbook/RecipePicker';
import {QueryFallback} from '../components/QueryFallback';
import {ListedRecipe} from '../components/RecipeList';
import {toggledIn} from '../helper/choices';
import {collectionIn, FAVOURITES_KEY, ShownCollection, shownToFill} from '../helper/cookbook';
import {collectionTitle} from '../helper/recipeListRows';
import {NO_FILTERS} from '../helper/recipeSearch';
import {useCookbook, useServerWithoutCollections} from '../helper/useCookbook';
import {useTracksCooking} from '../helper/diary/useTracksCooking';
import {useInstanceFeatures} from '../helper/useInstanceFeatures';
import {VibrationUtils} from '../helper/VibrationUtil';
import {setAppbarOptions} from '../navigation/appbarOptions';
import {MainNavigationProps, OverviewNavigationProps, RecipeScreenNavigation} from '../navigation/NavigationRoutes';
import {useIsOnline} from '../offline/useIsOnline';
import CentralStyles, {useAppTheme} from '../styles/CentralStyles';
import {CollectionChoiceDialog} from './collections/CollectionChoiceDialog';
import {NewCollectionDialog} from './collections/NewCollectionDialog';
import {useHouseholds} from '../helper/useHouseholds';
import {useShownCookbook} from './useShownCookbook';


type Props = CompositeScreenProps<
  NativeStackScreenProps<RecipeScreenNavigation, 'RecipeListDetailScreen'>,
  CompositeScreenProps<
    BottomTabScreenProps<OverviewNavigationProps, 'RecipesListScreen'>,
    NativeStackScreenProps<MainNavigationProps, 'OverviewScreen'>
  >
>;


const RecipeListScreen = (props: Props) => {
  const theme = useAppTheme();
  const {t} = useTranslation('translation');

  const [fabOpen, setFabOpen] = useState(false);
  const collectionKey = props.route.params?.collection;
  const {shownHouseholdId, known, showCookbook} = useShownCookbook(props.route.params?.householdId, () => {
    // The address of a collection keeps whose it is, for reloading it.
    if (collectionKey === undefined) {
      props.navigation.setParams({householdId: undefined});
    }
  });
  const {households, known: householdsKnown} = useHouseholds();
  // Resolved against the list, so a household left meanwhile falls back to your own cookbook.
  const shownHousehold = households.find((household) => household.id === shownHouseholdId);

  const online = useIsOnline();
  const {ingredientScanEnabled} = useInstanceFeatures();
  const tracksCooking = useTracksCooking();
  const withoutCollections = useServerWithoutCollections();
  const {cookbook, collectionsKnown, error, refreshing, refetch} = useCookbook(shownHousehold?.id);
  const shownCollection = cookbook && collectionKey !== undefined ? collectionIn(cookbook, collectionKey) : undefined;
  const editable = shownCollection?.collections.find(({mine}) => mine);
  const {data: allCollections} = useGetCollectionsQuery();
  const toFill = shownCollection && !withoutCollections ? shownToFill(shownCollection, allCollections) : undefined;
  const filledHere = shownCollection?.collections.some(({id}) => id === toFill?.ownId);
  const searchedWith = shownCollection && filtersOf(shownCollection);

  /** While picking several recipes, their ids. */
  const [selected, setSelected] = useState<ReadonlySet<number>>();
  const [choosingCollections, setChoosingCollections] = useState(false);
  const [pickingRecipes, setPickingRecipes] = useState(false);
  const [choosingKind, setChoosingKind] = useState(false);

  // Deleted, or no longer shown by the household.
  const cookbookKnown = known && (shownHouseholdId === undefined || householdsKnown);
  const collectionGone = collectionKey !== undefined && cookbookKnown && cookbook !== undefined && collectionsKnown && !refreshing && !shownCollection;
  useEffect(() => {
    if (collectionGone) {
      props.navigation.goBack();
    }
  }, [collectionGone]);

  useEffect(() => {
    // The header is rendered by the MainStack (two parents up from the inner
    // RecipeStack), so we reach across navigators to update it. Walking up via
    // getParent twice is fragile but mirrors how the rest of this app does it.
    const mainStackNav = props.navigation.getParent()?.getParent();

    const adjustActionbar = () => {
      if (selected) {
        setAppbarOptions(mainStackNav, {
          title: t('common.selected', {count: selected.size}),
          actions: (
            <Appbar.Action
              testID="collect-selected"
              icon="folder-plus-outline"
              color={theme.colors.onPrimary}
              accessibilityLabel={t('screens.collections.choiceTitle')}
              disabled={!online || selected.size === 0}
              onPress={() => setChoosingCollections(true)} />
          ),
          leading: (
            <Appbar.Action
              icon="close"
              color={theme.colors.onPrimary}
              accessibilityLabel={t('common.cancel')}
              onPress={() => setSelected(undefined)} />
          ),
        });
      } else if (shownCollection !== undefined) {
        // Inside a collection: surface a back button that exits it. Without this the only way
        // out is the system back gesture/button, since the inner RecipeStack has its header
        // hidden and the outer header's nav.back is false at this depth.
        setAppbarOptions(mainStackNav, {
          title: collectionTitle(t, shownCollection),
          leading: (
            <Appbar.BackAction
              color={theme.colors.onPrimary}
              onPress={() => props.navigation.goBack()} />
          ),
          actions: (
            <>
              {searchedWith && <Appbar.Action
                testID="search-collection"
                icon="magnify"
                color={theme.colors.onPrimary}
                accessibilityLabel={t('screens.search.title')}
                onPress={() => search(searchedWith)} />}
              {toFill &&
                <Appbar.Action
                  testID="pick-recipes"
                  icon="playlist-plus"
                  color={theme.colors.onPrimary}
                  accessibilityLabel={t('screens.collections.pickRecipes')}
                  disabled={!online}
                  onPress={() => setPickingRecipes(true)} />}
              {editable &&
                <Appbar.Action
                  testID="edit-collection"
                  icon="pencil-outline"
                  color={theme.colors.onPrimary}
                  accessibilityLabel={t('screens.collections.editTitle')}
                  disabled={!online}
                  onPress={() => props.navigation.navigate('CollectionEditScreen', {collectionId: editable.id})} />}
            </>
          ),
        });
      } else {
        setAppbarOptions(mainStackNav, {
          title: shownHousehold ? shownHousehold.name : t('screens.overview.myRecipes'),
          leading: undefined,
          actions: households.length === 0 ? undefined : (
            <CookbookMenu
              households={households}
              shownHouseholdId={shownHouseholdId}
              onSelect={showCookbook} />
          ),
        });
      }
    };
    adjustActionbar();
    return props.navigation.addListener('focus', adjustActionbar);
  }, [props.navigation, shownCollection, toFill !== undefined, selected, households, shownHousehold, shownHouseholdId, online, t, theme]);

  const search = (filters?: RecipeFilters) =>
    props.navigation.navigate('RecipeSearchScreen', {householdId: shownHousehold?.id, filters});

  const list = {
    selected,
    onRecipePress: ({id}: ListedRecipe) => {
      if (selected) {
        setSelected(new Set(toggledIn([...selected], id)));
      } else {
        props.navigation.push('RecipeScreen', {recipeId: id});
      }
    },
    // Selecting is for putting recipes into collections.
    onRecipeLongPress: withoutCollections ? undefined : ({id}: ListedRecipe) => {
      setSelected(selected ? undefined : new Set([id]));
      VibrationUtils.tap();
    },
  };

  const renderList = () => {
    if (collectionKey === undefined) {
      return (
        <CookbookOverview
          {...list}
          // Another cookbook starts at its top.
          key={shownHousehold?.id ?? 'own'}
          householdId={shownHousehold?.id}
          onCollectionPress={(collection) => props.navigation.push('RecipeListDetailScreen',
              {collection, householdId: shownHousehold?.id ?? null})}
          onSearchPress={() => search()}
          onNewCollection={() => setChoosingKind(true)} />
      );
    }
    return shownCollection ?
      <CollectionView {...list} collection={shownCollection} refresh={{refreshing, onRefresh: refetch}}
        onPickRecipes={online && toFill ? () => setPickingRecipes(true) : undefined} /> :
      <QueryFallback error={error} onRetry={refetch} />;
  };

  return (
    <>
      <Surface testID="recipeListScreen" style={CentralStyles.screen}>
        {renderList()}

        <FAB.Group
          icon="plus"
          testID="add-menu"
          open={fabOpen}
          // Everything it offers needs the server, and a FAB group cannot be disabled.
          visible={online}
          onStateChange={(state) => setFabOpen(state.open)}
          fabStyle={{
            backgroundColor: theme.colors.primary,
          }}
          color={theme.colors.onPrimary}
          actions={[
            {
              size: 'medium',
              icon: 'chef-hat',
              label: t('navigation.suggestion'),
              onPress: () => props.navigation.navigate('RecipeSuggestionScreen'),
            },
            ...(ingredientScanEnabled ? [{
              size: 'medium' as const,
              icon: 'camera-outline',
              label: `${t('screens.overview.cookFromPhoto')} (${t('common.experimental')})`,
              onPress: () => props.navigation.navigate('RecipeSuggestionScreen', {takePhoto: true}),
            }] : []),
            ...(tracksCooking ? [{
              size: 'medium' as const,
              icon: 'pot-steam-outline',
              label: t('diary.cooking.withoutRecipe'),
              onPress: () => props.navigation.navigate('CookFreelyScreen'),
            }] : []),
            {
              size: 'medium',
              icon: 'plus',
              label: t('screens.overview.addRecipe'),
              onPress: () => props.navigation.navigate('RecipeWizardScreen', {}),
            },
            ...(withoutCollections ? [] : [{
              icon: 'folder-plus-outline',
              label: t('screens.collections.newTitle'),
              onPress: () => setChoosingKind(true),
            }]),
            {
              icon: 'import',
              label: t('screens.overview.importRecipe'),
              onPress: () => props.navigation.navigate('ImportScreen', {}),
            },
          ]}
        />
      </Surface>
      {choosingCollections && selected &&
        <CollectionChoiceDialog recipeIds={[...selected]} onDismiss={() => setChoosingCollections(false)}
          onDone={() => {
            setChoosingCollections(false);
            setSelected(undefined);
          }} />}
      {pickingRecipes && toFill &&
        <RecipePicker collection={toFill} onClose={() => setPickingRecipes(false)}
          savedMessage={filledHere ? undefined : t('screens.collections.savedInYours', {title: toFill.title})} />}
      {choosingKind &&
        <NewCollectionDialog onDismiss={() => setChoosingKind(false)} onChoose={(automatic) => {
          setChoosingKind(false);
          props.navigation.navigate('CollectionEditScreen', {automatic});
        }} />}
    </>
  );
};

// Searching inside a collection is searching with what fills it. Filters cannot say what several rules fill together.
const filtersOf = ({key, collections}: ShownCollection): RecipeFilters | undefined => {
  if (key === FAVOURITES_KEY) {
    return {...NO_FILTERS, favourite: true};
  }
  if (collections.every(({rule}) => !rule)) {
    return {...NO_FILTERS, collectionIds: collections.map(({id}) => id)};
  }
  return collections.length === 1 ? collections[0].rule! : undefined;
};

/**
 * Which cookbook the list shows. A component of its own because app bar actions cannot hold hooks.
 *
 * @param {object} props the households to offer, which one is shown, and what to do about it
 * @return {JSX.Element} the app bar action and its menu
 */
const CookbookMenu = (props: {
  households: Household[],
  shownHouseholdId: string | undefined,
  onSelect: (householdId: string | undefined) => void,
}) => {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  const [open, setOpen] = useState(false);

  const select = (householdId: string | undefined) => {
    props.onSelect(householdId);
    setOpen(false);
  };

  const tick = (householdId: string | undefined) =>
    props.shownHouseholdId === householdId ? 'check' : undefined;

  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      anchor={
        <Appbar.Action
          testID="cookbookMenuButton"
          icon="book-open-variant"
          color={theme.colors.onPrimary}
          accessibilityLabel={t('screens.overview.chooseCookbook')}
          onPress={() => setOpen(true)} />
      }>
      <Menu.Item
        title={t('screens.overview.myRecipes')}
        leadingIcon="account"
        trailingIcon={tick(undefined)}
        onPress={() => select(undefined)} />
      <Divider />
      {props.households.map((household) => (
        <Menu.Item
          key={household.id}
          title={household.name}
          leadingIcon="account-group"
          trailingIcon={tick(household.id)}
          onPress={() => select(household.id)} />
      ))}
    </Menu>
  );
};

export default RecipeListScreen;
