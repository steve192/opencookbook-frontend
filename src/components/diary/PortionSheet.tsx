import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {ActivityIndicator, Button, Portal, SegmentedButtons, Text} from 'react-native-paper';
import {useGetDishQuery, useServePlatesMutation} from '../../api/endpoints/diary';
import {useRecipe} from '../../api/endpoints/recipes';
import {DiaryMeal, Dish} from '../../api/types/diary';
import {Nutrients} from '../../api/types/nutrition';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {
  A_BIT, A_LOT, cookedLately, dishServing, holdsTooMuch, plateNutrients, potName, servingOf, total,
} from '../../helper/diary/dishes';
import {isSavable, recipeEntry, usualMeal} from '../../helper/diary/entries';
import {NewDiaryEntry, useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {scaleNutrients} from '../../helper/nutrition';
import {typedAmount} from '../../helper/typedNumber';
import {withPortal} from '../../helper/withPortal';
import {useIsOnline} from '../../offline/useIsOnline';
import {portionWayChosen} from '../../redux/features/diarySlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {useAppTheme} from '../../styles/CentralStyles';
import {Popup, PopupButton} from '../Popup';
import {HintText} from '../QuestionSection';
import {AmountField} from './AmountField';
import {DishPots} from './DishPots';
import {DishWeight, dishWeightText} from './DishWeight';
import {EnergyLine} from './EnergyLine';
import {JustCaloriesDialog} from './JustCaloriesDialog';
import {MealChips} from './MealChips';
import {ServingsChoice} from './ServingsChoice';

/** What was cooked, and what of it to add. */
export interface PortionOf {
  recipeId: number;
  title: string;
  plannedMealId: string | null;
  /** Left out where only the recipe can tell. */
  cookedOn?: string;
  /** What somebody else already put on the plate, in grams per pot. */
  plate?: number[];
}

interface Props {
  of: PortionOf;
  /** The day it is eaten. */
  day: string;
  /** Left out, the time of day decides. */
  meal?: DiaryMeal;
  onClose: () => void;
}

/**
 * Asks how much somebody had of a recipe. Without knowing its calories, it asks for those instead.
 *
 * @param {Props} props what was cooked, and when it was eaten
 * @return {JSX.Element} the sheet
 */
export const PortionSheet = (props: Props) => {
  const {t} = useTranslation('translation');
  const {of} = props;
  const {data: recipe} = useRecipe(of.recipeId);
  const cookedOn = of.cookedOn ?? cookedLately(recipe?.lastCookedOn, props.day);
  const {currentData: dish, error} = useGetDishQuery({recipeId: of.recipeId, cookedOn});
  const meal = props.meal ?? usualMeal(props.day);

  // Offline there is still the recipe, which is enough to judge by eye.
  if (!dish && !error) {
    return <Portal><Popup title={t('diary.portion.title')} onDismiss={props.onClose}><ActivityIndicator /></Popup></Portal>;
  }
  const serving = dish ?
    (dish.quality === 'UNAVAILABLE' ? undefined : dishServing(dish)) :
    recipe && servingOf(recipe);
  if (!serving) {
    return (
      <JustCaloriesDialog of={{name: of.title, recipeId: of.recipeId, plannedMealId: of.plannedMealId}}
        why={t('diary.portion.unknown')} day={props.day} meal={meal} onClose={props.onClose} />
    );
  }
  return <PortionDialog {...props} meal={meal} cookedOn={cookedOn} dish={dish} serving={serving} />;
};

type Page = 'portion' | 'weight' | 'pots';

interface DialogProps extends Props {
  meal: DiaryMeal;
  cookedOn: string;
  /** Undefined offline. */
  dish: Dish | undefined;
  /** What one serving has. */
  serving: Nutrients;
}

const amountsOf = (typed: string[]): number[] => typed.map((text) => typedAmount(text) ?? 0);

const divisionOf = (dish: Dish): string => dish.pots.map(({ingredients}) => ingredients.map(({id}) => id).join()).join(';');

const PortionDialog = withPortal(function PortionDialog({of, day, cookedOn, dish, serving, ...props}: DialogProps) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const dispatch = useAppDispatch();
  const online = useIsOnline();
  const {add} = useDiaryChanges();
  const [servePlates, {isLoading: saving}] = useServePlatesMutation();
  const weighedLast = useAppSelector((state) => state.diary.weighing);

  const [page, setPage] = useState<Page>('portion');
  const [meal, setMeal] = useState(props.meal);
  const [wantsToWeigh, setWantsToWeigh] = useState(weighedLast || of.plate !== undefined);
  const usual = dish?.lastServings ?? 1;
  const [servings, setServings] = useState(usual);
  const [plate, setPlate] = useState<string[]>(of.plate?.map(String) ?? []);
  const [others, setOthers] = useState<Record<number, string[]>>({});
  const [failure, setFailure] = useState<string>();
  const division = dish && divisionOf(dish);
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
  const totalGrams = total(grams);
  const otherPlates = Object.entries(others)
      .filter(([, typed]) => typed.some((text) => typedAmount(text) !== undefined))
      .map(([memberId, typed]) => ({memberId: Number(memberId), grams: amountsOf(typed)}));
  const tooMuch = weighing && holdsTooMuch(dish.pots, [grams, ...otherPlates.map((other) => other.grams)]);
  const nutrients = weighing ?
    (totalGrams > 0 ? plateNutrients(dish.pots, grams) : undefined) :
    scaleNutrients(serving, servings);
  const recipe = {recipeId: of.recipeId, name: of.title, plannedMealId: of.plannedMealId};
  const entry = nutrients && (weighing ?
    recipeEntry(recipe, totalGrams, 'GRAM', nutrients, day, meal) :
    recipeEntry(recipe, servings, 'SERVING', nutrients, day, meal));

  const addIt = async (added: NewDiaryEntry) => {
    setFailure(undefined);
    if (weighing && otherPlates.length > 0) {
      try {
        await servePlates({dish: {recipeId: of.recipeId, cookedOn}, served: {servedOn: day, plates: otherPlates}}).unwrap();
      } catch (error) {
        setFailure(t(errorMessageKey(error)));
        return;
      }
    }
    dispatch(portionWayChosen({weighing}));
    add(added);
    props.onClose();
  };

  if (dish && page === 'pots') {
    return <DishPots dish={dish} onDismiss={props.onClose} onBack={() => setPage('weight')} />;
  }
  if (dish && page === 'weight') {
    return (
      <DishWeight key={division} dish={dish} onDismiss={props.onClose} onBack={() => setPage('portion')}
        plates={dish.pots.map((_, index) => total([grams, ...otherPlates.map((other) => other.grams)].map((each) => each[index] ?? 0)))}
        onPotsPress={() => setPage('pots')} />
    );
  }

  const shortcuts = [
    {servings: A_BIT, label: t('diary.portion.aBit')},
    {servings: usual, label: dish?.lastServings ? t('diary.portion.likeLastTime') : t('diary.portion.oneServing')},
    {servings: A_LOT, label: t('diary.portion.aLot')},
  ].filter((shortcut, index) => index === 1 || shortcut.servings !== usual);

  const plateFields = (typed: string[], onChange: (typed: string[]) => void, label: (pot: string | undefined) => string) => (
    <View style={styles.fields}>
      {dish!.pots.map((_, index) => (
        <AmountField key={index} wide testID={`plate-${index}`} unit="g" value={typed[index] ?? ''}
          label={label(dish!.pots.length > 1 ? potName(dish!, index) : undefined)}
          onChange={(text) => onChange(dish!.pots.map((_pot, each) => each === index ? text : typed[each] ?? ''))} />
      ))}
    </View>
  );

  return (
    <Popup testID='portion' title={t('diary.portion.title')} busy={saving} onDismiss={props.onClose}
      actions={
        <PopupButton testID='portion-add' mode="contained" loading={saving}
          disabled={!entry || !isSavable(entry) || tooMuch || saving} onPress={() => entry && addIt(entry)}>
          {texts.addTo(meal)}
        </PopupButton>}>
      <Text variant="bodyMedium" style={{color: colors.onSurfaceVariant}}>
        {dish ? t('diary.portion.cookedFor', {title: of.title, count: dish.servings}) : of.title}
      </Text>
      {dish &&
        <SegmentedButtons value={weighing ? 'scale' : 'eye'} onValueChange={(way) => setWantsToWeigh(way === 'scale')}
          buttons={[
            {value: 'eye', icon: 'eye-outline', label: t('diary.portion.byEye')},
            {value: 'scale', icon: 'scale', label: t('diary.portion.weighIt'), testID: 'portion-weigh'},
          ]} />}
      {weighing ?
        <>
          {plateFields(plate, setPlate, (pot) => pot ? t('diary.portion.onYourPlateOf', {pot}) : t('diary.portion.onYourPlate'))}
          <View style={[styles.weight, {borderColor: colors.outlineVariant}]}>
            <Text variant="bodyMedium" style={styles.weightText}>{dishWeightText(t, texts, dish)}</Text>
            <Button compact testID='weigh-dish' disabled={!online} onPress={() => setPage('weight')}>
              {t(dish.pots.some(({source}) => source === 'WEIGHED') ? 'common.change' : 'diary.portion.weighIt')}
            </Button>
          </View>
          {dish.members.map((member) => others[member.id] ?
            <View key={member.id} style={styles.other}>
              {plateFields(others[member.id], (typed) => setOthers({...others, [member.id]: typed}), (pot) => pot ?
                t('diary.portion.onPlateOfOf', {name: member.name, pot}) : t('diary.portion.onPlateOf', {name: member.name}))}
              <HintText>{t('diary.portion.waitsForThem', {name: member.name})}</HintText>
            </View> :
            <Button key={member.id} compact icon="plus" style={styles.addOther} disabled={!online}
              onPress={() => setOthers({...others, [member.id]: []})}>
              {t('diary.portion.addPlateOf', {name: member.name})}
            </Button>)}
        </> :
        <ServingsChoice servings={servings} onChange={setServings} shortcuts={shortcuts} />}
      <EnergyLine nutrients={nutrients} />
      {tooMuch && <Text style={{color: colors.error}}>{t('diary.portion.tooMuch')}</Text>}
      {failure && <Text style={{color: colors.error}}>{failure}</Text>}
      <MealChips meal={meal} onChange={setMeal} />
    </Popup>
  );
});

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  weight: {flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingLeft: 14,
    paddingRight: 6, paddingVertical: 6},
  weightText: {flex: 1},
  other: {gap: 4},
  addOther: {alignSelf: 'flex-start'},
});
