import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {ScrollViewInstance, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Button, List, Surface, Switch, Text} from 'react-native-paper';
import XDate from 'xdate';
import {ChoiceChips} from '../../components/ChoiceChips';
import {IngredientChips} from '../../components/IngredientChips';
import {MealTypeCoverageWarning} from '../../components/MealTypeCoverageWarning';
import {NumberInput} from '../../components/NumberInput';
import {HintText, QuestionSection} from '../../components/QuestionSection';
import {ScreenFooter} from '../../components/ScreenFooter';
import {SectionTitle} from '../../components/SectionTitle';
import {useSuggestRecipesMutation} from '../../api/endpoints/recipes';
import {useScanIngredientsMutation} from '../../api/endpoints/scan';
import {useGetWeekplanWeekQuery, useSetWeekplanDayMutation} from '../../api/endpoints/weekplan';
import {RecipeSuggestionRequest, RecipeSuggestions, SuggestedRecipe} from '../../api/types/planning';
import {Recipe} from '../../api/types/recipes';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {withToggled} from '../../helper/choices';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {MACRO_STYLES, macroStyleLabel} from '../../helper/macroStyles';
import {MEAL_TYPES, mealTypeLabel} from '../../helper/mealTypes';
import {
  NO_PHOTO_INGREDIENTS, withDecidedByHand, withNewPhoto, withoutLatestPhoto, withRecognised,
} from '../../helper/photoIngredients';
import {PhotoSource, pickPhoto} from '../../helper/pickPhoto';
import {RECIPE_DIETS, dietLabel} from '../../helper/recipeDiet';
import {
  TIME_LIMITS,
  answersSummary,
  emptyMessage,
  forNewDraw,
  forNextDraw,
  hasAnswers,
  hasSeenAll,
  initialSuggestionRequest,
  maxSuggestionIngredients,
  modeHint,
  moreFilterCount,
  offersMode,
  poolSummary,
  withIngredientToggled,
  withMealTypeWanted,
  withMode,
  usesHouseholdRecipes,
  withHouseholdRecipes,
  withTargetKcal,
} from '../../helper/recipeSuggestion';
import {shrinkPhoto} from '../../helper/shrinkPhoto';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {useOwnIngredients} from '../../helper/useOwnIngredients';
import {useScanJob} from '../../helper/useScanJob';
import {useHouseholds} from '../households/useHouseholds';
import {toDayKey, weekKeyOf} from '../../helper/weekplan';
import {emptyWeekplanDay, withRecipeAdded} from '../../helper/weekplanDay';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../../redux/hooks';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';
import {IngredientPhotoCard} from './IngredientPhotoCard';
import {PhotoChip} from './PhotoChip';
import {PhotoInviteCard} from './PhotoInviteCard';
import {SuggestionResultCard} from './SuggestionResultCard';
import {AppScrollView} from '../../components/AppScrollView';

type Props = NativeStackScreenProps<MainNavigationProps, 'RecipeSuggestionScreen'>;

// Asks a few questions, then shows the answers in one line above the results; changing them goes back to the questions.
export const RecipeSuggestionScreen = (props: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const todayKey = toDayKey(new XDate());
  const thisWeek = useGetWeekplanWeekQuery(weekKeyOf(todayKey)).data;
  const [suggestRecipes, {isLoading: searching}] = useSuggestRecipesMutation();
  const [setWeekplanDay] = useSetWeekplanDayMutation();
  const ingredients = useOwnIngredients();
  const {households} = useHouseholds();
  const {ingredientScanEnabled} = useInstanceFeatures();
  const maxIngredients = maxSuggestionIngredients(useAppSelector(selectServerAtMost(1)));
  const [scanIngredients] = useScanIngredientsMutation();
  const {scan, start: startScan, cancel: cancelScan} = useScanJob();

  const [{request, fromPhotos}, setAnswers] = useState(() =>
    ({request: initialSuggestionRequest(new XDate().getHours()), fromPhotos: NO_PHOTO_INGREDIENTS}));
  const [photoUri, setPhotoUri] = useState<string>();
  const [suggestions, setSuggestions] = useState<RecipeSuggestions>();
  const [asking, setAsking] = useState(true);
  const [addedRecipeIds, setAddedRecipeIds] = useState(new Set<number>());
  const scrollRef = useRef<ScrollViewInstance>(null);

  const setRequest = (changed: RecipeSuggestionRequest) => setAnswers((answers) => ({...answers, request: changed}));

  const toggleIngredient = (id: number) => setAnswers((answers) => ({
    request: withIngredientToggled(answers.request, id),
    fromPhotos: withDecidedByHand(answers.fromPhotos, id),
  }));

  const readPhoto = async (uri: string) => {
    setPhotoUri(uri);
    setAnswers(withNewPhoto);
    const job = await startScan(() => scanIngredients(uri).unwrap());
    if (job) {
      const recognised = (job.ingredients ?? []).map((ingredient) => ingredient.id);
      setAnswers((answers) => withRecognised(answers, recognised, maxIngredients));
    }
  };

  const addPhoto = async (source: PhotoSource) => {
    const picked = await pickPhoto(t, source);
    if (!picked) {
      return;
    }
    let shrunk: string;
    try {
      shrunk = await shrinkPhoto(picked);
    } catch {
      SnackbarUtil.show({message: t('screens.suggestion.photo.openFailed')});
      return;
    }
    await readPhoto(shrunk);
  };

  const showingResults = !asking && suggestions !== undefined;

  // The results replace the questions on this screen, so going back returns to them first.
  useEffect(() => props.navigation.addListener('beforeRemove', (event) => {
    if (showingResults && ['GO_BACK', 'POP'].includes(event.data.action.type)) {
      event.preventDefault();
      setAsking(true);
    }
  }), [props.navigation, showingResults]);

  const takePhoto = props.route.params?.takePhoto ?? false;
  useEffect(() => {
    if (takePhoto) {
      // Taken out first, so going back or reloading does not open the camera again.
      props.navigation.setParams({takePhoto: undefined});
      if (ingredientScanEnabled && online) {
        void addPhoto('camera');
      }
    }
  }, [takePhoto]);

  const removePhoto = () => {
    cancelScan();
    setPhotoUri(undefined);
    setAnswers(withoutLatestPhoto);
  };

  const draw = async (asked: RecipeSuggestionRequest) => {
    setRequest(asked);
    try {
      setSuggestions(await suggestRecipes(asked).unwrap());
      setAsking(false);
      scrollRef.current?.scrollTo({y: 0, animated: false});
    } catch (e) {
      SnackbarUtil.show({message: t(errorMessageKey(e, 'screens.suggestion.failed'))});
    }
  };

  const search = () => draw(forNewDraw(request));

  const addToToday = async (recipe: Recipe) => {
    const planned = thisWeek?.find((day) => day.day === todayKey && !day.householdId);
    try {
      await setWeekplanDay(withRecipeAdded(planned ?? emptyWeekplanDay(todayKey), recipe)).unwrap();
      setAddedRecipeIds((added) => new Set(added).add(recipe.id!));
    } catch (e) {
      SnackbarUtil.show({message: t(errorMessageKey(e))});
    }
  };

  const readingPhoto = scan.state === 'running';
  const chosenIds = request.ingredientIds ?? [];
  const invitingPhoto = ingredientScanEnabled && !photoUri && chosenIds.length === 0;

  const chosenIngredientNames = () => ingredients
      .filter((ingredient) => chosenIds.includes(ingredient.id))
      .map((ingredient) => ingredient.name);

  const renderQuestions = () => (
    <>
      <MealTypeCoverageWarning />
      <ChoiceChips
        title={t('screens.suggestion.meal')}
        values={MEAL_TYPES}
        isChosen={(meal) => request.mealTypes?.includes(meal) ?? false}
        label={(meal) => mealTypeLabel(t, meal)}
        onToggle={(meal) => setRequest(withMealTypeWanted(request, meal))} />
      <QuestionSection title={t('screens.suggestion.cookWith')} hint={t('screens.suggestion.cookWithHint')}>
        {photoUri &&
          <IngredientPhotoCard photoUri={photoUri} scan={scan} canRetry={online}
            onRetry={() => readPhoto(photoUri)} onRemove={removePhoto} />}
        {invitingPhoto && <PhotoInviteCard disabled={!online} onChoose={addPhoto} />}
        <IngredientChips
          ingredients={ingredients}
          chosenIds={chosenIds}
          max={maxIngredients}
          photoIds={fromPhotos.all}
          addLabel={t('screens.suggestion.addIngredients')}
          onToggle={toggleIngredient}>
          {ingredientScanEnabled && !invitingPhoto && !readingPhoto &&
            <PhotoChip disabled={!online || chosenIds.length >= maxIngredients} onChoose={addPhoto}
              label={t(photoUri ? 'screens.suggestion.photo.another' : 'screens.suggestion.photo.add')} />}
        </IngredientChips>
        {offersMode(request) &&
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text variant="bodyLarge">{t('screens.suggestion.modeMustContain')}</Text>
              <HintText>{modeHint(t, request.mode)}</HintText>
            </View>
            <Switch
              value={request.mode === 'MUST_CONTAIN'}
              onValueChange={(mustContain) => setRequest(withMode(request, mustContain ? 'MUST_CONTAIN' : 'ANY_RANKED'))} />
          </View>
        }
      </QuestionSection>
      <ChoiceChips
        title={t('screens.suggestion.time')}
        values={TIME_LIMITS}
        isChosen={(minutes) => request.maxTotalTimeMinutes === minutes}
        label={(minutes) => t('screens.suggestion.minutes', {minutes})}
        onToggle={(minutes) => setRequest(withToggled(request, 'maxTotalTimeMinutes', minutes))} />
      {households.length > 0 &&
        <QuestionSection title={t('screens.suggestion.cookbooks')}>
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text variant="bodyLarge">{t('screens.suggestion.includeHouseholds')}</Text>
              <HintText>
                {t('screens.suggestion.includeHouseholdsHint',
                    {names: households.map((household) => household.name).join(', ')})}
              </HintText>
            </View>
            <Switch
              value={usesHouseholdRecipes(request)}
              onValueChange={(include) => setRequest(withHouseholdRecipes(request, include))} />
          </View>
        </QuestionSection>
      }
      {renderMoreFilters()}
    </>
  );

  const renderMoreFilters = () => {
    const count = moreFilterCount(request);
    return (
      <List.Accordion
        title={count > 0 ? t('screens.suggestion.moreFiltersActive', {count}) : t('screens.suggestion.moreFilters')}
        left={(listProps) => <List.Icon {...listProps} icon="tune-variant" />}
        style={styles.accordion}>
        <View style={styles.accordionContent}>
          <ChoiceChips
            title={t('screens.suggestion.diet')}
            values={RECIPE_DIETS}
            isChosen={(diet) => request.diet === diet}
            label={(diet) => dietLabel(t, diet) ?? diet}
            onToggle={(diet) => setRequest(withToggled(request, 'diet', diet))} />
          <ChoiceChips
            title={t('screens.suggestion.macroStyle')}
            values={MACRO_STYLES}
            isChosen={(style) => request.macroStyle === style}
            label={(style) => macroStyleLabel(t, style)}
            onToggle={(style) => setRequest(withToggled(request, 'macroStyle', style))} />
          <NumberInput
            label={t('screens.suggestion.targetKcal')}
            value={request.targetKcalPerServing}
            onChangeText={(text) => setRequest(withTargetKcal(request, text))} />
        </View>
      </List.Accordion>
    );
  };

  const renderResults = (found: RecipeSuggestions) => (
    <>
      <Surface style={styles.summary} elevation={1}>
        <Text variant="bodyMedium" style={styles.summaryText}>{answersSummary(t, request, chosenIngredientNames())}</Text>
        <Button compact icon="pencil-outline" onPress={() => setAsking(true)}>{t('screens.suggestion.change')}</Button>
      </Surface>
      {renderFound(found)}
    </>
  );

  const renderFound = (found: RecipeSuggestions) => {
    if (hasSeenAll(found)) {
      return renderNothingToShow(t('screens.suggestion.seenAllTitle'), t('screens.suggestion.seenAllMessage'),
          t('screens.suggestion.showSeenAgain'), search);
    }
    if (found.results.length === 0 && found.nearMisses.length === 0) {
      return renderNothingToShow(t('screens.suggestion.emptyTitle'), emptyMessage(t, found.poolStats),
          t('screens.suggestion.changeAnswers'), () => setAsking(true));
    }
    return (
      <>
        <HintText>{poolSummary(t, found.poolStats)}</HintText>
        {found.results.map(renderCard)}
        {found.nearMisses.length > 0 &&
          <>
            {/* Kept apart so "must contain all" still means what it said */}
            <SectionTitle>{t('screens.suggestion.nearMissesTitle')}</SectionTitle>
            {found.nearMisses.map(renderCard)}
          </>
        }
      </>
    );
  };

  const renderNothingToShow = (title: string, message: string, action: string, onAction: () => void) => (
    <QuestionSection title={title}>
      <Text variant="bodyMedium">{message}</Text>
      <Button mode="outlined" style={styles.inlineButton} onPress={onAction}>{action}</Button>
    </QuestionSection>
  );

  const renderCard = (suggestion: SuggestedRecipe) => {
    const recipeId = suggestion.recipe.id!;
    return (
      <SuggestionResultCard
        key={recipeId}
        suggestion={suggestion}
        added={addedRecipeIds.has(recipeId)}
        canAdd={online && thisWeek !== undefined}
        onOpen={() => props.navigation.navigate('RecipeScreen', {recipeId})}
        onAddToToday={() => addToToday(suggestion.recipe)} />
    );
  };

  const unaskedLabel = hasAnswers(request) ? 'screens.suggestion.search' : 'screens.suggestion.surpriseMe';
  const askingLabel = readingPhoto ? 'screens.suggestion.photo.waiting' : unaskedLabel;
  const searchLabel = showingResults ? 'screens.suggestion.searchAgain' : askingLabel;

  return (
    <Surface style={styles.screen}>
      <AppScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
        <View style={[CentralStyles.contentContainer, styles.content]}>
          {searching && <ActivityIndicator accessibilityLabel={t('screens.suggestion.searching')} />}
          {showingResults ? renderResults(suggestions) : renderQuestions()}
        </View>
      </AppScrollView>
      <ScreenFooter>
        <Button mode="contained" icon={showingResults ? 'dice-multiple-outline' : 'chef-hat'}
          onPress={showingResults ? () => draw(forNextDraw(request, suggestions)) : search}
          disabled={searching || readingPhoto || !online}>
          {t(searchLabel)}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  scrollContent: {paddingBottom: 16},
  content: {gap: 20, paddingTop: 16},
  switchRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  switchText: {flex: 1},
  accordion: {paddingHorizontal: 0},
  accordionContent: {gap: 20, paddingBottom: 8},
  summary: {flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, gap: 8},
  summaryText: {flex: 1},
  inlineButton: {alignSelf: 'flex-start'},
});
