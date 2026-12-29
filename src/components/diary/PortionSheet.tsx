import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {ActivityIndicator, Portal, SegmentedButtons, Text} from 'react-native-paper';
import {DishRef, useGetDishQuery, useServePlatesMutation} from '../../api/endpoints/diary';
import {useRecipe} from '../../api/endpoints/recipes';
import {DiaryEntry, DiaryMeal, Dish} from '../../api/types/diary';
import {Nutrients} from '../../api/types/nutrition';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {
  A_BIT, A_LOT, cookedLately, dishServing, divisionKey, holdsTooMuch, ownPotsOf, plateNutrients, servingGrams, servingOf,
  total,
} from '../../helper/diary/dishes';
import {dishEntry, Eaten, isSavable, NewDiaryEntry, usualMeal} from '../../helper/diary/entries';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {scaleNutrients} from '../../helper/nutrition';
import {typedAmount} from '../../helper/typedNumber';
import {withPortal} from '../../helper/withPortal';
import {showDiaryDay} from '../../navigation/showDiaryDay';
import {portionWayChosen} from '../../redux/features/diarySlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {useAppTheme} from '../../styles/CentralStyles';
import {Popup, PopupButton} from '../Popup';
import {DishWeight} from './DishWeight';
import {DishWeightLink} from './DishWeightLink';
import {EnergyLine} from './EnergyLine';
import {JustCaloriesDialog} from './JustCaloriesDialog';
import {MealChips} from './MealChips';
import {MealTargetBar} from './MealTargetBar';
import {AfterCooking, NotEatingYetButton} from './NotEatingYetButton';
import {amountsOf, OwnPlate, PlatesOfOthers, TypedPlates} from './Plates';
import {ServingsChoice} from './ServingsChoice';

/** What was cooked, and what of it to add. */
export interface PortionOf {
  /** Null for a dish without a recipe. */
  recipeId: number | null;
  /** What was tracked while cooking; without it, the recipe and the day tell. */
  dishId?: number | null;
  /** Empty for a dish nobody named. */
  title: string;
  plannedMealId: string | null;
  /** Left out where only the recipe can tell. */
  cookedOn?: string;
  /** What somebody else already put on the plate, in grams per pot. */
  plate?: number[];
  /** How much of it somebody had last time, to start from. */
  last?: Pick<DiaryEntry, 'amount' | 'unit'>;
}

interface Props extends AfterCooking {
  of: PortionOf;
  /** The day it is eaten. */
  day: string;
  /** Left out, the time of day decides. */
  meal?: DiaryMeal;
  onClose: () => void;
}

/**
 * Asks how much somebody had of what was cooked and then shows it in the diary. Without knowing its calories, it asks
 * for those instead.
 *
 * @param {Props} props what was cooked, and when it was eaten
 * @return {JSX.Element} the sheet
 */
export const PortionSheet = (props: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {of} = props;
  const {data: recipe} = useRecipe(of.recipeId);
  const cookedOn = of.cookedOn ?? cookedLately(recipe?.lastCookedOn, props.day);
  const name = texts.dishName({title: of.title, cookedOn});
  const ref: DishRef = of.dishId == null ? {recipeId: of.recipeId!, cookedOn} : {dishId: of.dishId};
  const {currentData, error} = useGetDishQuery(ref);
  const dish = currentData && {...currentData, title: name};
  const meals = useDiaryMeals();
  const meal = props.meal ?? usualMeal(props.day, meals);

  // Offline there is still the recipe, which is enough to judge by eye.
  if (!dish && !error) {
    return <Portal><Popup title={t('diary.portion.title')} onDismiss={props.onClose}><ActivityIndicator /></Popup></Portal>;
  }
  const eaten = {recipeId: of.recipeId, dishId: of.dishId ?? dish?.dishId ?? null, name, plannedMealId: of.plannedMealId};
  const serving = dish ? dishServing(dish) : recipe && servingOf(recipe);
  if (!serving) {
    return (
      <JustCaloriesDialog of={eaten}
        why={t('diary.portion.unknown')} day={props.day} meal={meal} onClose={props.onClose}
        onAdded={() => {
          props.onAdded?.();
          showDiaryDay(props.day);
        }}
        onNotEatingYet={props.onNotEatingYet} />
    );
  }
  return <PortionDialog {...props} meal={meal} eaten={eaten} dishRef={ref} dish={dish} serving={serving} />;
};

interface DialogProps extends Props {
  meal: DiaryMeal;
  eaten: Eaten;
  dishRef: DishRef;
  /** Undefined offline. */
  dish: Dish | undefined;
  /** What one serving has. */
  serving: Nutrients;
}

const PortionDialog = withPortal(function PortionDialog({of, day, eaten, dishRef, dish, serving, ...props}: DialogProps) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const dispatch = useAppDispatch();
  const {add} = useDiaryChanges();
  const [servePlates, {isLoading: saving}] = useServePlatesMutation();
  const weighedLast = useAppSelector((state) => state.diary.weighing);

  const [weighingDish, setWeighingDish] = useState(false);
  const [meal, setMeal] = useState(props.meal);
  const weighedBefore = of.last?.unit === 'GRAM';
  const [wantsToWeigh, setWantsToWeigh] = useState(of.last ? weighedBefore : weighedLast || of.plate !== undefined);
  const usual = (of.last?.unit === 'SERVING' ? of.last.amount : dish?.lastServings) ?? 1;
  const [servings, setServings] = useState(usual);
  const [plate, setPlate] = useState<string[]>(() => {
    // Of several pots nobody knows what came from which.
    const before = weighedBefore && dish?.pots.length === 1 ? [Math.round(of.last!.amount!)] : [];
    return (of.plate ?? before).map(String);
  });
  const [others, setOthers] = useState<TypedPlates>({});
  const [failure, setFailure] = useState<string>();
  const division = dish && divisionKey(ownPotsOf(dish));
  const [weighedDivision, setWeighedDivision] = useState(division);

  // What was typed is per pot, so it means nothing once the pots are divided differently.
  if (division !== weighedDivision) {
    setWeighedDivision(division);
    if (weighedDivision !== undefined) {
      setPlate([]);
      setOthers({});
    }
  }

  const weighing = wantsToWeigh && dish !== undefined;
  const grams = amountsOf(plate);
  const otherPlates = Object.entries(others)
      .filter(([, typed]) => typed.some((text) => typedAmount(text) !== undefined))
      .map(([memberId, typed]) => ({memberId: Number(memberId), grams: amountsOf(typed)}));
  const plates = [grams, ...otherPlates.map((other) => other.grams)];
  const {amount, unit, nutrients, tooMuch} = weighing ?
    {amount: total(grams), unit: 'GRAM' as const, nutrients: plateNutrients(dish.pots, grams), tooMuch: holdsTooMuch(dish.pots, plates)} :
    {amount: servings, unit: 'SERVING' as const, nutrients: scaleNutrients(serving, servings), tooMuch: false};
  const gramsPerServing = dish && servingGrams(dish);
  const entry = nutrients && dishEntry(eaten, amount, unit, nutrients, day, meal);

  const addIt = async (added: NewDiaryEntry) => {
    setFailure(undefined);
    if (weighing && otherPlates.length > 0) {
      try {
        await servePlates({dish: dishRef, served: {servedOn: day, plates: otherPlates}}).unwrap();
      } catch (error) {
        setFailure(t(errorMessageKey(error)));
        return;
      }
    }
    dispatch(portionWayChosen({weighing}));
    add([added]);
    props.onAdded?.();
    props.onClose();
    showDiaryDay(day);
  };

  if (dish && weighingDish) {
    return (
      <DishWeight dishRef={dishRef} dish={dish} onDismiss={props.onClose}
        onSaved={() => setWeighingDish(false)} onBack={() => setWeighingDish(false)} />
    );
  }

  const shortcuts = [
    {servings: A_BIT, label: t('diary.portion.aBit')},
    {servings: usual, label: of.last || dish?.lastServings ? t('diary.portion.likeLastTime') : t('diary.portion.oneServing')},
    {servings: A_LOT, label: t('diary.portion.aLot')},
  ].filter((shortcut, index) => index === 1 || shortcut.servings !== usual);

  return (
    <Popup testID='portion' title={t('diary.portion.title')} busy={saving} onDismiss={props.onClose}
      actions={<>
        <NotEatingYetButton onPress={props.onNotEatingYet} disabled={saving} />
        <PopupButton testID='portion-add' mode="contained" loading={saving}
          disabled={!entry || !isSavable(entry) || tooMuch || saving} onPress={() => entry && addIt(entry)}>
          {texts.addTo(meal)}
        </PopupButton>
      </>}>
      <Text variant="bodyMedium" style={{color: colors.onSurfaceVariant}}>
        {dish ? t('diary.portion.cookedFor', {title: eaten.name, count: dish.servings}) : eaten.name}
        {weighing && <DishWeightLink dish={dish} onPress={() => setWeighingDish(true)} />}
      </Text>
      {dish &&
        <SegmentedButtons value={weighing ? 'scale' : 'eye'} onValueChange={(way) => setWantsToWeigh(way === 'scale')}
          buttons={[
            {value: 'eye', icon: 'eye-outline', label: t('diary.portion.byEye')},
            {value: 'scale', icon: 'scale', label: t('diary.portion.weighIt'), testID: 'portion-weigh'},
          ]} />}
      {weighing ?
        <OwnPlate dish={dish} typed={plate} onChange={setPlate} /> :
        <ServingsChoice servings={servings} onChange={setServings} shortcuts={shortcuts} />}
      <EnergyLine nutrients={nutrients}
        note={weighing || gramsPerServing === undefined ? undefined :
          t('diary.portion.about', {amount: texts.roughGrams(gramsPerServing * servings)})}>
        <MealTargetBar day={day} meal={meal} energyKcal={nutrients?.energyKcal ?? 0} />
      </EnergyLine>
      {tooMuch && <Text style={{color: colors.error}}>{t('diary.portion.tooMuch')}</Text>}
      {failure && <Text style={{color: colors.error}}>{failure}</Text>}
      <MealChips meal={meal} onChange={setMeal} />
      {weighing && <PlatesOfOthers dish={dish} plates={others} onChange={setOthers} />}
    </Popup>
  );
});
