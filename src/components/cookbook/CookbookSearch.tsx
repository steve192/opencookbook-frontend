import React, {useCallback, useDeferredValue, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Platform, StyleSheet, TextInput, View} from 'react-native';
import {IconButton, Menu, Text} from 'react-native-paper';
import {useGetCollectionsQuery} from '../../api/endpoints/collections';
import {RecipeFilters} from '../../api/types/collections';
import {Cookbook, fillableByHand} from '../../helper/cookbook';
import {INGREDIENT_WORD_MAX_LENGTH} from '../../helper/nameLimits';
import {FilterOption, MAX_INGREDIENTS, withIngredient} from '../../helper/recipeFilters';
import {resultRows, timeAndOwner} from '../../helper/recipeListRows';
import {meeting, mentions, narrowsDown, NO_FILTERS, searchRecipes} from '../../helper/recipeSearch';
import {useCookbook} from '../../helper/useCookbook';
import {todayKey} from '../../helper/weekplan';
import {searchedFor} from '../../redux/features/searchSlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {AppScrollView} from '../AppScrollView';
import {ListRow as Row} from '../ListRow';
import {QueryFallback} from '../QueryFallback';
import {QuestionSection} from '../QuestionSection';
import {ListedRecipe} from '../RecipeList';
import {AskedQuestion, FilterBar} from './FilterBar';
import {FilterOptionChips} from './FilterOptionChips';
import {SearchResults} from './SearchResults';
import {useFilterGroups} from './useFilterGroups';

interface Props {
  householdId?: string;
  initialFilters?: RecipeFilters;
  /** What is left of a day in the food diary, as something to filter by. */
  caloriesLeft?: number;
  onRecipePress: (recipe: ListedRecipe) => void;
  /** Left out where that is not possible. */
  onSaveAsCollection?: (filters: RecipeFilters) => void;
}

// Searching a cookbook, narrowed down step by step.
export const CookbookSearch = (props: Props) => {
  const {cookbook, error, refetch} = useCookbook(props.householdId);
  return cookbook ?
    <Search {...props} cookbook={cookbook} /> :
    <QueryFallback error={error} onRetry={refetch} />;
};

/** More would leave no room for the recipes. */
const MAX_SUGGESTIONS = 4;

const Search = ({cookbook, initialFilters, caloriesLeft, onRecipePress, onSaveAsCollection}: Props & {cookbook: Cookbook}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const dispatch = useAppDispatch();
  const recent = useAppSelector((state) => state.search.recent);
  const [typed, setTyped] = useState('');
  const [filters, setFilters] = useState(initialFilters ?? NO_FILTERS);
  const [asked, setAsked] = useState<AskedQuestion>();
  const groups = useFilterGroups(cookbook, caloriesLeft && Math.floor(caloriesLeft));
  const today = todayKey();

  // Typing stays ahead of what it finds, however many recipes there are.
  const text = useDeferredValue(typed).trim();

  const found = useMemo(() => meeting(cookbook.searched, filters, cookbook.members, today), [cookbook, filters, today]);
  const rows = useMemo(() => resultRows(t, searchRecipes(found, text), timeAndOwner(t)), [t, found, text]);
  const recipeCount = rows.filter(({type}) => type === 'result').length;

  const filtered = narrowsDown(filters);
  const isPointless = useCallback((option: FilterOption) =>
    meeting(cookbook.searched, option.toggled(filters), cookbook.members, today).length === 0,
  [cookbook, filters, today]);
  // What was typed may name a filter rather than a recipe.
  const suggestions = useMemo(() => text === '' ? [] : [
    ...(filters.ingredients.length < MAX_INGREDIENTS ? [withIngredient(t, text)] : []),
    ...groups.flatMap(({options}) => options).filter(({label}) => mentions(label, text)),
  ].filter((option) => !option.isOn(filters) && !isPointless(option)).slice(0, MAX_SUGGESTIONS),
  [groups, filters, text, isPointless, t]);

  // The server only takes collections of your own.
  const own = new Set(fillableByHand(useGetCollectionsQuery().data).map(({id}) => id));
  const savable = filtered && filters.collectionIds.every((id) => own.has(id));

  const add = (option: FilterOption) => {
    setFilters(option.toggled(filters));
    setTyped('');
  };

  const open = (recipe: ListedRecipe) => {
    if (text !== '') {
      dispatch(searchedFor(text));
    }
    onRecipePress(recipe);
  };

  return (
    <View style={styles.page}>
      <View style={[styles.field, {backgroundColor: colors.elevation.level3}]}>
        <TextInput
          testID='recipe-search'
          autoFocus
          value={typed}
          maxLength={INGREDIENT_WORD_MAX_LENGTH}
          onChangeText={setTyped}
          returnKeyType='search'
          accessibilityLabel={t('screens.search.placeholder')}
          placeholder={t('screens.search.placeholder')}
          placeholderTextColor={colors.onSurfaceVariant}
          style={[styles.input, {color: colors.onSurface}]} />
        {typed !== '' &&
          <IconButton icon="close" size={20} style={styles.clear} accessibilityLabel={t('screens.search.clear')}
            onPress={() => setTyped('')} />}
      </View>
      {text === '' && !filtered && !asked ?
        <AppScrollView keyboardShouldPersistTaps="handled"
          contentContainerStyle={[CentralStyles.contentContainer, styles.questions]}>
          {groups.map((group) => (
            <QuestionSection key={group.key} title={t(group.key) as string}>
              <FilterOptionChips options={group.options} filters={filters} onToggle={add} />
            </QuestionSection>
          ))}
          {recent.length > 0 &&
            <QuestionSection title={t('screens.search.recent')}>
              <View style={styles.recent}>
                {recent.map((earlier) => (
                  <Row key={earlier} icon="history" title={earlier} onPress={() => setTyped(earlier)} />
                ))}
              </View>
            </QuestionSection>}
        </AppScrollView> :
        <>
          <FilterBar cookbook={cookbook} groups={groups} filters={filters} onChange={setFilters} isPointless={isPointless}
            asked={asked} onAsk={setAsked} />
          {suggestions.length > 0 &&
            <View style={styles.suggestions}>
              <FilterOptionChips options={suggestions} filters={filters} onToggle={add} />
            </View>}
          <View style={styles.resultHead}>
            <Text variant="titleMedium" style={styles.count}>{t('screens.households.recipeCount', {count: recipeCount})}</Text>
            {onSaveAsCollection && savable && <SearchMenu onSaveAsCollection={() => onSaveAsCollection(filters)} />}
          </View>
          <SearchResults rows={rows} search={text + JSON.stringify(filters)} onRecipePress={open} />
        </>
      }
    </View>
  );
};

const SearchMenu = ({onSaveAsCollection}: {onSaveAsCollection: () => void}) => {
  const {t} = useTranslation('translation');
  const [open, setOpen] = useState(false);
  return (
    <Menu visible={open} onDismiss={() => setOpen(false)}
      anchor={<IconButton testID='search-menu' icon="dots-vertical" size={22} style={styles.clear}
        accessibilityLabel={t('screens.search.more')} onPress={() => setOpen(true)} />}>
      <Menu.Item leadingIcon="folder-plus-outline" title={t('screens.search.saveAsCollection')} onPress={() => {
        setOpen(false);
        onSaveAsCollection();
      }} />
    </Menu>
  );
};

const styles = StyleSheet.create({
  page: {flex: 1},
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 26,
  },
  input: {
    flex: 1,
    minWidth: 140,
    height: 40,
    paddingHorizontal: 6,
    fontSize: 16,
    ...Platform.select({web: {outlineStyle: 'none' as never}}),
  },
  clear: {margin: 0},
  questions: {gap: 24, paddingTop: 12},
  recent: {marginHorizontal: -16},
  suggestions: {paddingHorizontal: 12, paddingVertical: 5},
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingLeft: 16,
    paddingRight: 8,
  },
  count: {flex: 1, fontWeight: 'bold'},
});
