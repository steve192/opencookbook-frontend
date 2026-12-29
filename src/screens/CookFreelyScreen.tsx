import {skipToken} from '@reduxjs/toolkit/query';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Checkbox, Icon, Surface, Text, TextInput} from 'react-native-paper';
import {useGetOpenDishesQuery} from '../api/endpoints/diary';
import {
  useChangeCookedDishMutation, useKeepAsRecipeMutation, useRemoveCookedIngredientMutation, useSaveCookedIngredientMutation,
  useStartCookingMutation,
} from '../api/endpoints/diaryCooking';
import {CookedDish} from '../api/types/diaryCooking';
import {AddIngredientButton, CookedIngredients} from '../components/cooking/CookedIngredients';
import {DishTotal} from '../components/cooking/DishTotal';
import {FinishedDish} from '../components/cooking/FinishedDish';
import {useIngredientDialog} from '../components/cooking/useIngredientDialog';
import {WeighDish} from '../components/cooking/WeighDish';
import {CountStepper} from '../components/CountStepper';
import {PageFrame} from '../components/PageFrame';
import {QueryFallback} from '../components/QueryFallback';
import {HintText} from '../components/QuestionSection';
import {ScreenFooter} from '../components/ScreenFooter';
import {errorMessageKey} from '../helper/apiErrorMessage';
import {beingCooked, MOST_COOKED_SERVINGS, usedIngredients, USUAL_SERVINGS} from '../helper/diary/cooking';
import {useCookedDish} from '../helper/diary/useCookedDish';
import {SnackbarUtil} from '../helper/GlobalSnackbar';
import {DISH_NAME_MAX_LENGTH} from '../helper/nameLimits';
import {useDelayed} from '../helper/useDelayed';
import {todayKey} from '../helper/weekplan';
import {MainNavigationProps} from '../navigation/NavigationRoutes';
import {useIsOnline} from '../offline/useIsOnline';
import CentralStyles, {useAppTheme} from '../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'CookFreelyScreen'>;

// Cooking without a recipe for the diary: whatever goes in, one after the other.
export const CookFreelyScreen = (props: Props) => {
  const {dishId, plannedMealId, day} = props.route.params ?? {};
  // Somebody may have started this meal of the week plan already.
  const {currentData: open, isLoading} = useGetOpenDishesQuery(
      plannedMealId !== undefined && dishId === undefined ? cookedOn(day) : skipToken);
  const started = dishId ?? beingCooked(open, (dish) => dish.plannedMealId === plannedMealId);
  // It stays the one on this page, also once somebody else ate from it.
  useEffect(() => {
    if (dishId === undefined && started !== undefined) {
      props.navigation.setParams({dishId: started});
    }
  }, [started]);
  const {currentData: dish, error, refetch} = useCookedDish(started);
  if (isLoading || (started !== undefined && !dish)) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  return <FreeCooking {...props} dish={dish} />;
};

// A meal planned for later is cooked now.
const cookedOn = (day: string | undefined): string => {
  const today = todayKey();
  return day !== undefined && day < today ? day : today;
};

const FreeCooking = ({navigation, route, dish}: Props & {dish?: CookedDish}) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {day, meal, plannedMealId, title: planned} = route.params ?? {};
  const [startCooking] = useStartCookingMutation();
  const [changeCookedDish] = useChangeCookedDishMutation();
  const [saveIngredient] = useSaveCookedIngredientMutation();
  const [removeIngredient] = useRemoveCookedIngredientMutation();
  const [keepAsRecipe] = useKeepAsRecipeMutation();
  // Only what somebody typed or chose here, as others at home may change the dish as well.
  const [typedTitle, setTypedTitle] = useState<string>();
  const [chosenServings, setChosenServings] = useState<number>();
  const savedTitle = useRef<string>(undefined);
  const [keeping, setKeeping] = useState(false);
  const [finished, setFinished] = useState(false);
  const title = typedTitle ?? dish?.title ?? planned ?? '';
  const servings = chosenServings ?? dish?.servings ?? USUAL_SERVINGS;
  const named = title.trim() !== '';
  const settledTitle = useDelayed(title);
  const settledServings = useDelayed(String(servings));

  const failed = (error: unknown) => SnackbarUtil.show({message: t(errorMessageKey(error))});
  const save = async (of: CookedDish) => {
    const typed = typedTitle?.trim();
    const isRenamed = typed !== undefined && typed !== savedTitle.current;
    if (!isRenamed && chosenServings === undefined) {
      return;
    }
    try {
      await changeCookedDish({id: of.id, change: {title: isRenamed ? typed : undefined, servings: chosenServings}}).unwrap();
      savedTitle.current = typed;
    } finally {
      setChosenServings((chosen) => chosen === chosenServings ? undefined : chosen);
    }
  };
  const saveInBackground = () => {
    if (dish) {
      save(dish).catch(failed);
    }
  };

  // As nobody has to say when they are done typing.
  useEffect(saveInBackground, [settledTitle, settledServings]);
  useEffect(() => navigation.addListener('beforeRemove', saveInBackground));

  // The first ingredient starts the dish, so looking at this page leaves nothing behind.
  const startedDishId = async (): Promise<number> => {
    if (dish) {
      return dish.id;
    }
    const {id} = await startCooking({title: title.trim(), servings, cookedOn: cookedOn(day), plannedMealId}).unwrap();
    savedTitle.current = title.trim();
    setChosenServings(undefined);
    navigation.setParams({dishId: id});
    return id;
  };
  const {change, scan, add, dialog} = useIngredientDialog(
      async (id, changed) => saveIngredient({dishId: await startedDishId(), id, change: changed}).unwrap(),
      (id) => removeIngredient({dishId: dish!.id, id}).unwrap());

  const finish = async (of: CookedDish) => {
    await save(of);
    setFinished(true);
  };
  const keepIfWanted = (of: CookedDish) => {
    if (keeping && named) {
      keepAsRecipe(of.id).unwrap().catch(failed);
    }
  };

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        <TextInput testID='dish-name' mode="outlined" label={t('diary.cooking.name')} placeholder={t('diary.cooking.namePlaceholder')}
          value={title} maxLength={DISH_NAME_MAX_LENGTH} onChangeText={setTypedTitle} />
        <CountStepper label={t('diary.cooking.forHowMany')} value={String(servings)}
          decreaseLabel={t('diary.cooking.fewer')} increaseLabel={t('diary.cooking.more')}
          canDecrease={servings > 1} canIncrease={servings < MOST_COOKED_SERVINGS}
          onDecrease={() => setChosenServings(servings - 1)} onIncrease={() => setChosenServings(servings + 1)} />
        {dish && dish.ingredients.length > 0 ?
          <>
            <View>
              <CookedIngredients explained hasRecipe={false} ingredients={dish.ingredients} onChange={change} onScan={scan} />
              <AddIngredientButton onPress={() => add(null)} />
            </View>
            <DishTotal shown dish={dish} />
            {!dish.remembered &&
              <View>
                <Checkbox.Item testID='keep-as-recipe' mode="android" position="leading" style={styles.keep} labelStyle={styles.keepLabel} disabled={!named}
                  label={t('diary.cooking.keepAsRecipe')} status={keeping && named ? 'checked' : 'unchecked'}
                  onPress={() => setKeeping(!keeping)} />
                {!named && <HintText>{t('diary.cooking.needsName')}</HintText>}
              </View>}
            <WeighDish shown dish={dish} />
          </> :
          <EmptyPot onAdd={() => add(null)} />}
      </PageFrame>
      <ScreenFooter>
        <Button testID='finish-cooking' mode="contained" icon="check" disabled={!online || !dish || usedIngredients(dish).length === 0}
          onPress={() => dish && finish(dish).catch(failed)}>
          {t('screens.guidedCooking.finish')}
        </Button>
      </ScreenFooter>
      {dialog}
      {finished && dish &&
        <FinishedDish dish={dish} plannedMealId={plannedMealId} day={cookedOn(day)} meal={meal}
          onBack={() => setFinished(false)} onDone={() => keepIfWanted(dish)} onEatLater={navigation.goBack} />}
    </Surface>
  );
};

const EmptyPot = ({onAdd}: {onAdd: () => void}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return (
    <View style={styles.empty}>
      <Icon source="pot-steam-outline" size={56} color={colors.primary} />
      <Text variant="titleMedium">{t('diary.cooking.emptyPot')}</Text>
      <Text variant="bodyMedium" style={[styles.emptyHint, {color: colors.onSurfaceVariant}]}>{t('diary.cooking.emptyPotHint')}</Text>
      <AddIngredientButton first onPress={onAdd} />
    </View>
  );
};

const styles = StyleSheet.create({
  keep: {paddingHorizontal: 0},
  keepLabel: {textAlign: 'left'},
  empty: {alignItems: 'center', gap: 8, paddingVertical: 24},
  emptyHint: {textAlign: 'center', maxWidth: 360},
});
