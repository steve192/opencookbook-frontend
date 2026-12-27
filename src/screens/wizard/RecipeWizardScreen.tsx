import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Keyboard, StyleSheet, View} from 'react-native';
import {Appbar, Button, Divider, Menu, SegmentedButtons, Surface, Text, TextInput} from 'react-native-paper';
import {RecipeImageViewPager} from '../../components/RecipeImageViewPager';
import {SectionTitle} from '../../components/SectionTitle';
import {Option} from '../../components/SelectionPopupModal';
import {
  useCreateRecipeMutation, useDeleteRecipeMutation, useGetIngredientsQuery, useLazyGetRecipeDeletionImpactQuery,
  useOwnRecipes, useUpdateRecipeMutation,
} from '../../api/endpoints/recipes';
import {useGetUnitsQuery} from '../../api/endpoints/catalogue';
import {useReportScanOutcomeMutation} from '../../api/endpoints/scan';
import {Ingredient, IngredientUse, Recipe, RecipeDiet, RecipeWrite} from '../../api/types/recipes';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {missesPlanningDetails, missingDetails} from '../../helper/recipeCompleteness';
import {takeDraft} from '../../helper/recipeDraftHandover';
import {useDerivedDiet} from '../../helper/useDerivedDiet';
import {
  EditedRecipe,
  emptyRecipe,
  forSaving,
  unnamedIngredientTexts,
  withDiet,
  withImageAdded,
  withImageRemoved,
  withImages,
  withIngredientAdded,
  withIngredientChanged,
  withIngredientMoved,
  withIngredientRemoved,
  withIngredientWritten,
  withNumberField,
  withStepAdded,
  withStepChanged,
  withStepMoved,
  withStepRemoved,
  withSuitToggled,
  withTitle,
} from '../../helper/recipeEdits';
import {useServerWithoutCollections} from '../../helper/useCookbook';
import {useIngredientReading} from '../../helper/useIngredientReading';
import {useProgressiveRender} from '../../helper/useProgressiveRender';
import {useWindowSize} from '../../helper/useWindowSize';
import {PromptUtil} from '../../helper/Prompt';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {IngredientEntry, ingredientEntryChosen} from '../../redux/features/settingsSlice';
import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {OfflineSaveHint} from '../../offline/OfflineSaveHint';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {useCollectionChoice} from '../collections/useCollectionChoice';
import {CollectionsSection} from './CollectionsSection';
import {IngredientFormField} from './IngredientFromField';
import {IngredientInput, IngredientTextField} from './IngredientTextField';
import {RecipeFormField} from './PreparationStepFormField';
import {ImportCompletionNotice} from './ImportCompletionNotice';
import {PlanningDetailsSection} from './PlanningDetailsSection';
import {AppScrollView} from '../../components/AppScrollView';
import {shownLanguage} from '../../i18n/languages';


type Props = NativeStackScreenProps<MainNavigationProps, 'RecipeWizardScreen'>;

const NO_INGREDIENTS: Ingredient[] = [];
const NO_UNITS: string[] = [];
const SAVED_ENTRY: Record<IngredientEntry, RecipeWrite['ingredientEntry']> = {text: 'TEXT', fields: 'FIELDS'};

const RecipeWizardScreen = (props: Props) => {
  const theme = useAppTheme();
  const framed = useWindowSize() !== 'narrow';

  const {t, i18n} = useTranslation('translation');
  const online = useIsOnline();
  const existingRecipe: Recipe | undefined = useOwnRecipes().data?.find((recipe) => recipe.id === props.route.params?.recipeId);
  const [createRecipe] = useCreateRecipeMutation();
  const [updateRecipe] = useUpdateRecipeMutation();
  const [reportScanOutcome] = useReportScanOutcomeMutation();
  const [deleteRecipe] = useDeleteRecipeMutation();
  const [getRecipeDeletionImpact] = useLazyGetRecipeDeletionImpactQuery();
  // From the tap on save on: the typed ingredients are read first, then the recipe is sent
  const [saving, setSaving] = useState(false);
  const ingredientEntry = useAppSelector((state) => state.settings.ingredientEntry);
  const dispatch = useAppDispatch();

  // A draft wins over anything in the store: it is why the wizard was opened, and it has no id.
  const [draft] = useState(() => props.route.params?.hasDraft ? takeDraft() : undefined);
  const [recipeData, setRecipeData] = useState<EditedRecipe>(
      () => draft?.recipe ?? existingRecipe ?? emptyRecipe());
  const canSave = online && !saving && recipeData.title.trim().length > 0;

  // A scan opens with a draft: what its source did not say is asked for here
  const opensDraft = props.route.params?.hasDraft === true;
  const [planningExpanded, setPlanningExpanded] = useState(
      () => opensDraft && missesPlanningDetails(missingDetails(recipeData)));
  // A diet the cook chose, or one an existing recipe already has, is never overwritten by the one read
  // from the ingredients
  const [dietChosen, setDietChosen] = useState(
      () => !!recipeData.recipeType || props.route.params?.editing === true);
  const [dietDerived, setDietDerived] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // What the form looked like when it opened, to tell an edit from an untouched visit
  const pristineRecipe = useRef(JSON.stringify(existingRecipe ?? emptyRecipe()));
  const savedOrDiscarded = useRef(false);

  // Read once for the whole screen rather than by every ingredient row.
  const availableIngredients = useGetIngredientsQuery().data ?? NO_INGREDIENTS;

  // Every row used to turn the whole ingredient and unit list into options of its own, on
  // every render, even though the picker only reads them once it is opened.
  const ingredientOptions = useMemo<Option[]>(
      () => availableIngredients.map((ingredient) => ({
        key: ingredient.id ? ingredient.id.toString() : ingredient.name,
        value: ingredient.name,
      })),
      [availableIngredients],
  );
  // Servers before level 3 know no unit words; a unit can still be typed.
  const serverWithoutUnits = useAppSelector(selectServerAtMost(2));
  const units = useGetUnitsQuery({lang: shownLanguage(i18n)}, {skip: serverWithoutUnits}).data ?? NO_UNITS;
  const unitOptions = useMemo<Option[]>(
      () => units.map((unit) => ({key: unit, value: unit})),
      [units],
  );
  const resolveIngredient = useCallback(
      (name: string): Ingredient => availableIngredients.find(
          (ingredient) => ingredient.name.toLowerCase() === name.toLowerCase()) ?? {name},
      [availableIngredients],
  );

  useDerivedDiet(recipeData.neededIngredients.map((use) => use.ingredient.name), !dietChosen, (diet) => {
    setRecipeData((recipe) => withDiet(recipe, diet));
    setDietDerived(diet !== null);
  });

  const chooseDiet = (diet: RecipeDiet | null) => {
    setDietChosen(true);
    setDietDerived(false);
    edit((recipe) => withDiet(recipe, diet));
  };

  const withoutCollections = useServerWithoutCollections();
  const collectionChoice = useCollectionChoice(existingRecipe?.id ? [existingRecipe.id] : []);

  const isDirty = () => collectionChoice.changed || JSON.stringify(recipeData) !== pristineRecipe.current;

  // Each change is a pure function on the recipe; the screen only says when to apply one
  const edit = useCallback((change: (recipe: EditedRecipe) => EditedRecipe) => setRecipeData(change), []);

  const ingredientReading = useIngredientReading(recipeData, resolveIngredient, edit);

  const changeIngredient = useCallback(
      (ingredient: IngredientUse, index: number) =>
        edit((recipe) => withIngredientChanged(recipe, index, ingredient)),
      [edit],
  );
  // The keyboard closes before a row or mode goes: Android hands a removed field's focus to the top one
  const removeIngredient = useCallback(
      (index: number) => {
        Keyboard.dismiss();
        edit((recipe) => withIngredientRemoved(recipe, index));
      },
      [edit],
  );
  const writeIngredient = useCallback(
      (index: number, text: string) => edit((recipe) => withIngredientWritten(recipe, index, text)),
      [edit],
  );

  // Text rows by index, to put the cursor into a row just added or moved
  const ingredientInputs = useRef<(IngredientInput | null)[]>([]);
  const registerIngredientInput = useCallback(
      (index: number, input: IngredientInput | null) => {
        ingredientInputs.current[index] = input;
      },
      [],
  );
  const [ingredientToFocus, setIngredientToFocus] = useState<number>();
  useEffect(() => {
    if (ingredientToFocus !== undefined) {
      ingredientInputs.current[ingredientToFocus]?.focus();
      setIngredientToFocus(undefined);
    }
  }, [ingredientToFocus]);
  const addIngredient = useCallback(
      (index: number) => {
        edit((recipe) => withIngredientAdded(recipe, index));
        setIngredientToFocus(index);
      },
      [edit],
  );
  // Rows are keyed by index, so the cursor would stay behind and type into the row that took the place
  const moveIngredient = useCallback(
      (fromIndex: number, toIndex: number) => {
        edit((recipe) => withIngredientMoved(recipe, fromIndex, toIndex));
        if (ingredientInputs.current[fromIndex]?.isFocused()) {
          setIngredientToFocus(toIndex);
        }
      },
      [edit],
  );

  // Every typed row read, or nothing where a row names no ingredient: that row is named rather than dropped, as
  // field mode refuses an amount without a name
  const readIngredients = async (): Promise<EditedRecipe | undefined> => {
    const read = await ingredientReading.readAll();
    const [unnamed] = unnamedIngredientTexts(read);
    if (unnamed === undefined) {
      return read;
    }
    SnackbarUtil.show({message: t('screens.editRecipe.noIngredientFoundIn', {text: unnamed})});
    return undefined;
  };

  // Field rows show what was read, so whatever was typed is read first
  const chooseIngredientEntry = async (entry: IngredientEntry) => {
    Keyboard.dismiss();
    try {
      if (entry === 'text' || await readIngredients()) {
        dispatch(ingredientEntryChosen(entry));
      }
    } catch (error) {
      SnackbarUtil.show({message: t(errorMessageKey(error, 'screens.editRecipe.readIngredientsFailed'))});
    }
  };

  const changeStep = useCallback(
      (index: number, text: string) => edit((recipe) => withStepChanged(recipe, index, text)),
      [edit],
  );
  const removeStep = useCallback(
      (index: number) => edit((recipe) => withStepRemoved(recipe, index)),
      [edit],
  );
  const moveStep = useCallback(
      (fromIndex: number, toIndex: number) => edit((recipe) => withStepMoved(recipe, fromIndex, toIndex)),
      [edit],
  );

  // Unwrapped so that a rejected request is a rejected promise: a plain dispatch resolves
  // either way, which used to close the screen on a recipe the server never accepted.
  const saveRecipe = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const read = await readIngredients();
      if (!read) {
        setSaving(false);
        return;
      }
      const toSave: RecipeWrite = {...forSaving(read), ingredientEntry: SAVED_ENTRY[ingredientEntry]};
      const saved = await (props.route.params.editing ? updateRecipe(toSave) : createRecipe(toSave)).unwrap();
      if (draft?.donatedScan) {
        // Not waited for, and nobody is told if it fails: the recipe is saved either way.
        void reportScanOutcome({...draft.donatedScan, recipeId: saved.id!});
      }
      // The recipe is saved either way: staying here would save a new one twice.
      await collectionChoice.save([saved.id!]).catch(() =>
        SnackbarUtil.show({message: t('screens.editRecipe.collectionsFailed')}));
      savedOrDiscarded.current = true;
      props.navigation.goBack();
    } catch (error) {
      setSaving(false);
      SnackbarUtil.show({message: t(errorMessageKey(error, 'screens.editRecipe.saveFailed'))});
    }
  };

  const performDelete = () => {
    if (!props.route.params.editing) {
      savedOrDiscarded.current = true;
      props.navigation.goBack();
      return;
    }
    deleteRecipe(recipeData.id!).unwrap().then(() => {
      savedOrDiscarded.current = true;
      props.navigation.goBack();
    }).catch((error) => {
      SnackbarUtil.show({message: t(errorMessageKey(error, 'screens.editRecipe.deleteFailed'))});
    });
  };

  // Always confirm before destroying a recipe: the old behaviour was a single
  // tap on the trash icon with no safety net. It also says which households and plans lose it.
  const onDeleteRecipe = async () => {
    const discarding = !props.route.params.editing;
    const impact = discarding || !recipeData.id ? undefined :
      await getRecipeDeletionImpact(recipeData.id).unwrap().catch(() => undefined);
    const consequences = [
      discarding ? t('screens.editRecipe.discardMessage') : t('screens.editRecipe.deleteMessage'),
      impact?.households ?
        t('screens.recipe.deleteImpactHouseholds', {count: impact.households}) : undefined,
      impact?.plannedMeals ?
        t('screens.recipe.deleteImpactPlanned', {count: impact.plannedMeals}) : undefined,
    ].filter(Boolean).join(' ');

    PromptUtil.show({
      title: discarding ? t('screens.editRecipe.discardTitle') : t('screens.editRecipe.deleteTitle'),
      message: consequences,
      destructive: true,
      confirm: t('common.delete'),
      onConfirm: performDelete,
      cancel: t('common.cancel'),
    });
  };

  // Leaving the screen threw the whole edit away without asking. Delete and discard were
  // already guarded; the back gesture, which is far easier to hit by accident, was not.
  useEffect(() => props.navigation.addListener('beforeRemove', (event) => {
    if (savedOrDiscarded.current || !isDirty()) {
      return;
    }
    event.preventDefault();
    PromptUtil.show({
      title: t('screens.editRecipe.unsavedTitle'),
      message: t('screens.editRecipe.unsavedMessage'),
      destructive: true,
      confirm: t('common.delete'),
      onConfirm: () => {
        savedOrDiscarded.current = true;
        props.navigation.dispatch(event.data.action);
      },
      cancel: t('screens.editRecipe.keepEditing'),
    });
  }), [props.navigation, recipeData, collectionChoice.changed, t]);

  useLayoutEffect(() => {
    setAppbarOptions(props.navigation, {
      title: props.route.params?.editing ? t('screens.editRecipe.screenTitleEdit') : t('screens.editRecipe.screenTitleCreate'),
      actions: (
        <>
          <Appbar.Action
            icon="content-save-outline"
            color={theme.colors.onPrimary}
            disabled={!canSave}
            onPress={saveRecipe}
          />
          <Menu
            visible={menuOpen}
            onDismiss={() => setMenuOpen(false)}
            anchor={
              <Appbar.Action
                icon="dots-vertical"
                color={theme.colors.onPrimary}
                accessibilityLabel={t('screens.recipe.moreActions')}
                onPress={() => setMenuOpen(true)} />
            }>
            <Menu.Item
              leadingIcon="delete-outline"
              disabled={!online && props.route.params?.editing === true}
              title={t('common.delete')}
              onPress={() => {
                setMenuOpen(false);
                void onDeleteRecipe();
              }} />
          </Menu>
        </>
      ),
    });
  }, [props.navigation, recipeData, collectionChoice, menuOpen, canSave, online, theme, t]);

  // Enough to fill the screen at once, the rest as soon as the transition is over
  const renderedIngredients = useProgressiveRender(recipeData.neededIngredients.length, 5);
  const renderedSteps = useProgressiveRender(recipeData.preparationSteps.length, 3);

  const renderIngredientsSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <SectionTitle testID='ingredient-list-title'>{t('screens.editRecipe.ingredients')}</SectionTitle>
        <SegmentedButtons
          density="small"
          style={styles.entrySwitch}
          value={ingredientEntry}
          onValueChange={chooseIngredientEntry}
          buttons={[
            {value: 'text', label: t('screens.editRecipe.entryText')},
            {value: 'fields', label: t('screens.editRecipe.entryFields'), disabled: !online && ingredientReading.unread},
          ]} />
      </View>
      {recipeData.neededIngredients.length === 0 &&
        <Text style={{color: theme.colors.onSurfaceVariant}}>{t('screens.editRecipe.noIngredientsYet')}</Text>
      }
      {recipeData.neededIngredients.slice(0, renderedIngredients).map((neededIngredient, ingredientIndex) =>
        ingredientEntry === 'text' ?
          <IngredientTextField
            key={ingredientIndex}
            ingredient={neededIngredient}
            ingredientIndex={ingredientIndex}
            online={online}
            canMoveUp={ingredientIndex > 0}
            canMoveDown={ingredientIndex < recipeData.neededIngredients.length - 1}
            registerInput={registerIngredientInput}
            onWrite={writeIngredient}
            onAddIngredient={addIngredient}
            onMove={moveIngredient}
            onRemovePress={removeIngredient} /> :
          // A field row is three lines high; without a line between rows, "+ Note" could belong to either
          <React.Fragment key={ingredientIndex}>
            {ingredientIndex > 0 && <Divider />}
            <IngredientFormField
              ingredient={neededIngredient}
              ingredientIndex={ingredientIndex}
              ingredientOptions={ingredientOptions}
              unitOptions={unitOptions}
              resolveIngredient={resolveIngredient}
              canMoveUp={ingredientIndex > 0}
              canMoveDown={ingredientIndex < recipeData.neededIngredients.length - 1}
              onIngredientChange={changeIngredient}
              onMove={moveIngredient}
              onRemovePress={removeIngredient} />
          </React.Fragment>,
      )}
      <Button icon="plus" onPress={() => addIngredient(recipeData.neededIngredients.length)}>
        {t('screens.editRecipe.addIngredient')}
      </Button>
    </View>
  );

  const renderPreparationStepsSection = () => (
    <View style={styles.section}>
      <SectionTitle>{t('screens.editRecipe.preparationSteps')}</SectionTitle>
      {recipeData.preparationSteps.length === 0 &&
        <Text style={{color: theme.colors.onSurfaceVariant}}>{t('screens.editRecipe.noStepsYet')}</Text>
      }
      {recipeData.preparationSteps.slice(0, renderedSteps).map((preparationStep, preparationStepIndex) => (
        <RecipeFormField
          key={preparationStepIndex}
          label={t('screens.editRecipe.stepNumber', {number: preparationStepIndex + 1})}
          multiline={true}
          numberOfLines={4}
          value={preparationStep}
          canMoveUp={preparationStepIndex > 0}
          canMoveDown={preparationStepIndex < recipeData.preparationSteps.length - 1}
          onMoveUp={() => moveStep(preparationStepIndex, preparationStepIndex - 1)}
          onMoveDown={() => moveStep(preparationStepIndex, preparationStepIndex + 1)}
          onRemovePress={() => removeStep(preparationStepIndex)}
          onChangeText={(newText: string) => changeStep(preparationStepIndex, newText)}
          placeholder={t('screens.editRecipe.preparationStepPlaceholder')} />
      ))}
      <Button icon="plus" onPress={() => edit(withStepAdded)}>{t('screens.editRecipe.addStep')}</Button>
    </View>
  );

  // Servings and the two times describe the recipe, so they sit together under the title
  // instead of servings being a lone number field between ingredients and steps.
  const renderFactsSection = () => (
    <View style={styles.section}>
      <View style={styles.factsRow}>
        <TextInput
          mode='outlined'
          dense={true}
          style={styles.fact}
          label={t('screens.editRecipe.servings')}
          keyboardType='numeric'
          value={recipeData.servings === undefined ? '' : recipeData.servings?.toString()}
          onChangeText={(newText) => edit((recipe) => withNumberField(recipe, 'servings', newText))} />
        <TextInput
          mode='outlined'
          dense={true}
          style={styles.fact}
          label={t('screens.editRecipe.preparationTime')}
          keyboardType='numeric'
          value={recipeData.preparationTime ? String(recipeData.preparationTime) : ''}
          onChangeText={(newText) => edit((recipe) => withNumberField(recipe, 'preparationTime', newText))} />
        <TextInput
          mode='outlined'
          dense={true}
          style={styles.fact}
          label={t('screens.editRecipe.totalTimeField')}
          keyboardType='numeric'
          value={recipeData.totalTime ? String(recipeData.totalTime) : ''}
          onChangeText={(newText) => edit((recipe) => withNumberField(recipe, 'totalTime', newText))} />
      </View>
    </View>
  );

  return (
    <Surface style={styles.screen}>
      <AppScrollView keyboardShouldPersistTaps='handled' contentContainerStyle={styles.scrollContent}>
        <View style={framed && [CentralStyles.contentContainer, CentralStyles.framedImageArea]}>
          <RecipeImageViewPager
            style={framed ? CentralStyles.framedImage : styles.image}
            onImageAdded={(uuid) => edit((recipe) => withImageAdded(recipe, uuid))}
            onImageRemoved={(uuid) => edit((recipe) => withImageRemoved(recipe, uuid))}
            onImagesReordered={(images) => edit((recipe) => withImages(recipe, images))}
            images={recipeData.images}
            allowEdit={true}
          />
        </View>
        <View style={[CentralStyles.contentContainer, styles.form]}>
          <TextInput
            label={t('screens.editRecipe.title')}
            value={recipeData.title}
            mode="outlined"
            onChangeText={(newText) => edit((recipe) => withTitle(recipe, newText))}
            placeholder={t('screens.editRecipe.name')} />
          {opensDraft && <ImportCompletionNotice missing={missingDetails(recipeData)} />}
          {renderFactsSection()}
          <Divider />
          {renderIngredientsSection()}
          <Divider />
          <PlanningDetailsSection
            recipe={recipeData}
            expanded={planningExpanded}
            onToggleExpanded={() => setPlanningExpanded(!planningExpanded)}
            dietDerived={dietDerived}
            onDietChosen={chooseDiet}
            onSuitToggled={(suit) => edit((recipe) => withSuitToggled(recipe, suit))} />
          <Divider />
          {renderPreparationStepsSection()}
          {!withoutCollections &&
            <>
              <Divider />
              <CollectionsSection choice={collectionChoice} />
            </>}
          <OfflineSaveHint />
          <Button
            mode="contained"
            loading={saving}
            disabled={!canSave}
            onPress={saveRecipe}>
            {props.route.params?.editing ? t('common.save') : t('common.create')}
          </Button>
        </View>
      </AppScrollView>
    </Surface>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  image: {height: 260},
  form: {
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  entrySwitch: {
    flexShrink: 1,
    width: 200,
  },
  factsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  fact: {
    flex: 1,
  },
});


export default RecipeWizardScreen;
