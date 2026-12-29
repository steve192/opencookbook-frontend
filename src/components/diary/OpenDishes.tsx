import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, IconButton} from 'react-native-paper';
import {useGetOpenDishesQuery} from '../../api/endpoints/diary';
import {useDeleteCookedDishMutation} from '../../api/endpoints/diaryCooking';
import {useRecipe} from '../../api/endpoints/recipes';
import {DiaryEntry, DiaryMeal, OpenDish} from '../../api/types/diary';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {isInDiary, servingOf, total} from '../../helper/diary/dishes';
import {dishEntry, usualMeal} from '../../helper/diary/entries';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useCooksFirst} from '../../helper/diary/useCooksFirst';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {lastCookedShort} from '../../helper/lastCooked';
import {PromptUtil} from '../../helper/Prompt';
import {todayKey} from '../../helper/weekplan';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {showDiaryDay} from '../../navigation/showDiaryDay';
import {useIsOnline} from '../../offline/useIsOnline';
import {ListGroup} from '../ListGroup';
import {ListRow} from '../ListRow';
import {FoodThumbnail} from './FoodThumbnail';
import {PortionSheet} from './PortionSheet';

const pictureOf = ({recipeId, picture}: OpenDish) => <FoodThumbnail recipeId={recipeId} picture={picture} />;

const isUnfinished = ({state}: OpenDish): boolean => state === 'COOKING';
// Servers before level 9 know no state.
const isCooked = ({state}: OpenDish): boolean => state === 'KEPT' || state === 'FINISHED';

const DeleteDishButton = ({dish}: {dish: OpenDish}) => {
  const {t} = useTranslation('translation');
  const name = useDiaryTexts().dishName(dish);
  const online = useIsOnline();
  const [deleteCookedDish, {isLoading: deleting}] = useDeleteCookedDishMutation();
  const askToDelete = () => PromptUtil.show({
    title: t('diary.unfinished.delete', {name}),
    message: [
      t(isUnfinished(dish) ? 'diary.unfinished.deleteHint' : 'diary.unfinished.deleteCookedHint'),
      ...(dish.recipeId === null ? [] : [t('diary.unfinished.recipeStays')]),
    ].join(' '),
    cancel: t('common.cancel'),
    confirm: t('common.delete'),
    destructive: true,
    onConfirm: () => {
      deleteCookedDish(dish.dishId!).unwrap().catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
    },
  });
  return (
    <IconButton icon="delete-outline" size={20} style={styles.delete} disabled={!online || deleting} testID='delete-dish'
      accessibilityLabel={t('common.removeNamed', {name})} onPress={askToDelete} />
  );
};

interface RowProps {
  dish: OpenDish;
  meal?: DiaryMeal;
  onAskHowMuch: () => void;
  onAddPlate: (plate: NonNullable<OpenDish['plate']>) => void;
}

const OpenDishRow = ({dish, meal, onAskHowMuch, onAddPlate}: RowProps) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {data: recipe} = useRecipe(dish.recipeId);
  const energy = recipe && servingOf(recipe)?.energyKcal;
  const navigation = useNavigation<NativeStackNavigationProp<MainNavigationProps>>();
  const cooksFirst = useCooksFirst();
  const {plate, recipeId, plannedMealId, servings} = dish;
  const toCook = recipeId !== null && plannedMealId !== null && dish.state === null && !plate && cooksFirst(recipe, dish.cookedOn);
  const cook = () => navigation.navigate('GuidedCookingScreen',
      {recipeId: recipeId!, scaledServings: servings ?? undefined, forDiary: true, plannedMealId: plannedMealId!, meal});
  const serving = energy == null ? undefined : t('diary.open.serving', {energy: texts.kcal(energy)});
  // How long ago it was cooked says more than what the recipe has.
  const cooked = isCooked(dish) ? lastCookedShort(t, dish.cookedOn, todayKey()) : serving;
  const description = plate ?
    t('diary.open.plate', {name: plate.servedBy, amount: texts.grams(total(plate.grams))}) :
    cooked;
  return (
    <ListRow title={texts.dishName(dish)} description={description} left={pictureOf(dish)}
      onPress={toCook ? cook : onAskHowMuch}
      right={
        <View style={styles.actions}>
          {dish.state === 'KEPT' && <DeleteDishButton dish={dish} />}
          {plate?.nutrients ?
            <Button compact mode="contained" testID='add-plate' onPress={() => onAddPlate(plate)}>{t('diary.open.add')}</Button> :
            <Button compact mode="contained-tonal" testID={toCook ? 'cook-planned' : 'how-much'} onPress={toCook ? cook : onAskHowMuch}>
              {t(toCook ? 'diary.weekplan.cook' : 'diary.open.add')}
            </Button>}
        </View>} />
  );
};

// Still being cooked, by anybody at home.
const UnfinishedRow = ({dish, meal}: {dish: OpenDish, meal?: DiaryMeal}) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const navigation = useNavigation<NativeStackNavigationProp<MainNavigationProps>>();
  const {recipeId, plannedMealId} = dish;
  const dishId = dish.dishId!;
  const today = todayKey();

  const goOn = () => recipeId === null ?
    navigation.navigate('CookFreelyScreen', {dishId, plannedMealId: plannedMealId ?? undefined, meal}) :
    navigation.navigate('GuidedCookingScreen', {recipeId, dishId, plannedMealId: plannedMealId ?? undefined, meal});

  return (
    <ListRow title={texts.dishName(dish)} left={pictureOf(dish)} onPress={goOn} disabled={!online}
      description={dish.cookedOn === today ? undefined : lastCookedShort(t, dish.cookedOn, today)}
      right={
        <View style={styles.actions}>
          <DeleteDishButton dish={dish} />
          <Button compact mode="contained-tonal" testID='continue-dish' disabled={!online} onPress={goOn}>
            {t('diary.unfinished.continue')}
          </Button>
        </View>} />
  );
};

const keyOf = ({plannedMealId, dishId, recipeId, cookedOn}: OpenDish): string =>
  [plannedMealId, dishId, recipeId, cookedOn].join();

interface Props {
  day: string;
  /** Left out, the time of day decides. */
  meal?: DiaryMeal;
  /** What is in the diary that day. */
  entries: DiaryEntry[];
}

// What is being cooked, was cooked or is planned for a day, and is not in the diary yet.
export const OpenDishes = ({day, meal, entries}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {add} = useDiaryChanges();
  const meals = useDiaryMeals();
  const {currentData: dishes = []} = useGetOpenDishesQuery(day);
  const [asked, setAsked] = useState<OpenDish>();
  const today = todayKey();
  const unfinished = dishes.filter(isUnfinished);
  const cookingNow = unfinished.filter(({cookedOn}) => cookedOn === today);
  const notFinished = unfinished.filter(({cookedOn}) => cookedOn !== today);
  const open = dishes.filter((dish) => !isUnfinished(dish) && !isInDiary(entries, dish));
  const cooked = open.filter(isCooked);
  const planned = open.filter((dish) => !isCooked(dish));

  const addPlate = (dish: OpenDish, {grams, nutrients}: NonNullable<OpenDish['plate']>) => {
    add([dishEntry({...dish, name: texts.dishName(dish)}, total(grams), 'GRAM', nutrients!, day, meal ?? usualMeal(day, meals))]);
    showDiaryDay(day);
  };

  const group = (title: string, rows: OpenDish[]) => rows.length > 0 &&
    <ListGroup title={title}>
      {rows.map((dish) => (
        <OpenDishRow key={keyOf(dish)} dish={dish} meal={meal} onAskHowMuch={() => setAsked(dish)}
          onAddPlate={(plate) => addPlate(dish, plate)} />
      ))}
    </ListGroup>;
  const unfinishedGroup = (title: string, rows: OpenDish[]) => rows.length > 0 &&
    <ListGroup title={title}>{rows.map((dish) => <UnfinishedRow key={keyOf(dish)} dish={dish} meal={meal} />)}</ListGroup>;

  return (
    <>
      {unfinishedGroup(t('diary.unfinished.now'), cookingNow)}
      {unfinishedGroup(t('diary.unfinished.earlier'), notFinished)}
      {group(t('diary.open.cooked'), cooked)}
      {group(t(day === today ? 'diary.open.today' : 'diary.open.thatDay'), planned)}
      {asked &&
        <PortionSheet of={{...asked, plate: asked.plate?.grams}} day={day} meal={meal} onClose={() => setAsked(undefined)} />}
    </>
  );
};

const styles = StyleSheet.create({
  actions: {flexDirection: 'row', alignItems: 'center'},
  delete: {margin: 0},
});
