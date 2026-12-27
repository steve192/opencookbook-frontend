import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, TextInput} from 'react-native-paper';
import {
  useCreateCollectionMutation, useDeleteCollectionMutation, useGetCollectionsQuery, useUpdateCollectionMutation,
} from '../../api/endpoints/collections';
import {CollectionSettings, RecipeCollection, RecipeFilters} from '../../api/types/collections';
import {FilterQuestions} from '../../components/cookbook/FilterQuestions';
import {ListGroup} from '../../components/ListGroup';
import {ListRow, SwitchListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {QueryFallback} from '../../components/QueryFallback';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {toggledIn} from '../../helper/choices';
import {Cookbook, fillableByHand} from '../../helper/cookbook';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {COLLECTION_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {PromptUtil} from '../../helper/Prompt';
import {meeting, narrowsDown, NO_FILTERS} from '../../helper/recipeSearch';
import {useCookbook} from '../../helper/useCookbook';
import {todayKey} from '../../helper/weekplan';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {OfflineSaveHint} from '../../offline/OfflineSaveHint';
import {useIsOnline} from '../../offline/useIsOnline';
import {useHouseholds} from '../households/useHouseholds';
import {openCollection} from './openCollection';

type Props = NativeStackScreenProps<MainNavigationProps, 'CollectionEditScreen'>;

// A new collection, or the settings of one of yours. Which recipes one filled by hand has is not asked here.
export const CollectionEditScreen = (props: Props) => {
  const {data: collections} = useGetCollectionsQuery();
  const {cookbook, error, refreshing, refetch} = useCookbook();
  const {collectionId, filters, automatic} = props.route.params ?? {};
  const existing = collections?.find(({id}) => id === collectionId);

  // Deleted meanwhile, also by yourself on the way out.
  const gone = collections !== undefined && !refreshing && collectionId !== undefined && !existing;
  useEffect(() => {
    if (gone && props.navigation.isFocused()) {
      props.navigation.goBack();
    }
  }, [gone]);

  if (!cookbook || !collections || (collectionId !== undefined && !existing)) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  // One deleted meanwhile cannot be saved again, and the form could not show it.
  const usable = new Set(fillableByHand(collections).map(({id}) => id));
  const withUsable = (rule: RecipeFilters | null) =>
    rule && {...rule, collectionIds: rule.collectionIds.filter((id) => usable.has(id))};

  return <CollectionForm {...props} cookbook={cookbook} existing={existing} initial={existing ? {
    title: existing.title,
    onStartPage: existing.onStartPage,
    rule: withUsable(existing.rule),
    hiddenInHouseholdIds: existing.hiddenInHouseholdIds ?? [],
  } : {
    title: '',
    onStartPage: true,
    rule: withUsable(filters ?? (automatic ? NO_FILTERS : null)),
    hiddenInHouseholdIds: [],
  }} />;
};

interface FormProps extends Props {
  cookbook: Cookbook;
  existing?: RecipeCollection;
  initial: CollectionSettings;
}

const CollectionForm = ({navigation, cookbook, existing, initial}: FormProps) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  // A cookbook that is not shared shows nobody its collections.
  const households = useHouseholds().households.filter(({shareRecipes}) => shareRecipes);
  const [settings, setSettings] = useState(initial);
  const [createCollection, creating] = useCreateCollectionMutation();
  const [updateCollection, updating] = useUpdateCollectionMutation();
  const [deleteCollection] = useDeleteCollectionMutation();
  const saving = creating.isLoading || updating.isLoading;
  const {rule, hiddenInHouseholdIds} = settings;
  const change = (changed: Partial<CollectionSettings>) => setSettings({...settings, ...changed});

  const today = todayKey();
  const recipeCount = useMemo(() => rule && meeting(cookbook.searched, rule, cookbook.members, today).length,
      [cookbook, rule, today]);
  const ruleEmpty = rule !== null && !narrowsDown(rule);
  const canSave = online && !saving && settings.title.trim() !== '' && !ruleEmpty;

  const save = async () => {
    const saved = {...settings, title: settings.title.trim()};
    try {
      if (existing) {
        await updateCollection({id: existing.id, settings: saved}).unwrap();
        navigation.goBack();
      } else {
        openCollection(navigation, String((await createCollection(saved).unwrap()).id));
      }
    } catch (error) {
      SnackbarUtil.show({message: t(errorMessageKey(error))});
    }
  };

  const askToDelete = ({id}: RecipeCollection) => PromptUtil.show({
    title: t('screens.collections.deleteTitle'),
    message: t('screens.collections.deleteMessage'),
    destructive: true,
    confirm: t('common.delete'),
    cancel: t('common.cancel'),
    onConfirm: () => deleteCollection(id).unwrap().then(
        // Out of the collection as well, which is gone.
        () => navigation.popTo('OverviewScreen', {
          screen: 'RecipesListScreen',
          params: {screen: 'RecipeListDetailScreen', pop: true, params: {}},
        }),
        (error) => SnackbarUtil.show({message: t(errorMessageKey(error))})),
  });

  return (
    <PageFrame grouped>
      <TextInput
        testID='collection-name'
        mode="outlined"
        autoFocus={!existing}
        label={t('screens.collections.name')}
        value={settings.title}
        maxLength={COLLECTION_NAME_MAX_LENGTH}
        onChangeText={(title) => change({title})} />
      {rule &&
        <View style={styles.rule}>
          <HintText>{ruleEmpty ?
            t('screens.collections.chooseFilters') :
            t('screens.collections.currentlyIn', {count: recipeCount ?? 0})}</HintText>
          <FilterQuestions cookbook={cookbook} filters={rule} onChange={(filters) => change({rule: filters})} />
        </View>}
      <ListGroup>
        <SwitchListRow icon="home-outline" title={t('screens.collections.showOnStartPage')}
          value={settings.onStartPage} onChange={(onStartPage) => change({onStartPage})} />
        {households.map(({id, name}) => (
          <SwitchListRow key={id} icon="account-group-outline" title={t('screens.collections.showIn', {name})}
            value={!hiddenInHouseholdIds.includes(id)}
            onChange={() => change({hiddenInHouseholdIds: toggledIn(hiddenInHouseholdIds, id)})} />
        ))}
      </ListGroup>
      <View style={styles.save}>
        <OfflineSaveHint />
        <Button testID='save-collection' mode="contained" loading={saving} disabled={!canSave} onPress={save}>
          {t(existing ? 'common.save' : 'common.create')}
        </Button>
      </View>
      {existing &&
        <ListGroup>
          <ListRow tone="destructive" icon="delete-outline" title={t('screens.collections.delete')} disabled={!online}
            onPress={() => askToDelete(existing)} />
        </ListGroup>}
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  rule: {gap: 20},
  save: {gap: 8},
});
