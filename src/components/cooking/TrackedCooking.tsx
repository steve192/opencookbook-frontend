import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Checkbox} from 'react-native-paper';
import {
  useChangeCookingMutation, useRemoveCookedIngredientMutation, useSaveCookedIngredientMutation,
} from '../../api/endpoints/diaryCooking';
import {DiaryMeal} from '../../api/types/diary';
import {Cooking} from '../../api/types/diaryCooking';
import {Recipe} from '../../api/types/recipes';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {addedIn, cookedAt, isDifferent} from '../../helper/diary/cooking';
import {useCooking} from '../../helper/diary/useCooking';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {useCheckedIngredients} from '../../helper/useCheckedIngredients';
import {useMarkAsCooked} from '../../helper/useCookedQuestion';
import {todayKey} from '../../helper/weekplan';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {QueryFallback} from '../QueryFallback';
import {AddIngredientButton, CookedIngredients} from './CookedIngredients';
import {CookingSteps} from './CookingSteps';
import {DishTotal} from './DishTotal';
import {FinishedDish} from './FinishedDish';
import {NothingForStep} from './NothingForStep';
import {useIngredientDialog} from './useIngredientDialog';
import {WeighDish} from './WeighDish';

interface Props {
  recipe: Recipe;
  dishId: number;
  navigation: NativeStackNavigationProp<MainNavigationProps, 'GuidedCookingScreen'>;
  initialStep?: number;
  plannedMealId?: string;
  /** Left out, the time of day decides. */
  meal?: DiaryMeal;
}

// Cooking a recipe for the diary: what goes in can be changed in every step, and is eaten at the end.
export const TrackedCooking = ({dishId, ...props}: Props) => {
  const {data: dish, error, refetch} = useCooking(dishId);
  return dish ? <Steps {...props} dish={dish} /> : <QueryFallback error={error} onRetry={refetch} />;
};

const Steps = ({recipe, dish, navigation, initialStep, plannedMealId, meal}: Omit<Props, 'dishId'> & {dish: Cooking}) => {
  const {t} = useTranslation('translation');
  const [changeCooking] = useChangeCookingMutation();
  const [saveIngredient] = useSaveCookedIngredientMutation();
  const [removeIngredient] = useRemoveCookedIngredientMutation();
  const markAsCooked = useMarkAsCooked();
  const checklist = useCheckedIngredients<string>();
  const [finished, setFinished] = useState(false);
  const {id: dishId, cookedOn} = dish;
  const {change, scan, add, dialog} = useIngredientDialog(
      (id, changed) => saveIngredient({dishId, id, change: changed}).unwrap(),
      (id) => removeIngredient({dishId, id}).unwrap());

  const remember = () => {
    changeCooking({id: dishId, change: {remembered: !dish.remembered}}).unwrap()
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  const finish = () => {
    if (recipe.lastCookedOn !== cookedOn) {
      markAsCooked.quietly(recipe, cookedOn);
    }
    setFinished(true);
  };

  const list = (ingredients: Cooking['ingredients'], look: {ticked?: boolean, explained?: boolean} = {}) => (
    <CookedIngredients hasRecipe explained={look.explained} ingredients={ingredients} onChange={change} onScan={scan}
      checklist={look.ticked ? checklist : undefined} />
  );

  return (
    <>
      <CookingSteps recipe={recipe} navigation={navigation} initialStep={initialStep} onFinish={finish}
        renderStepIngredients={(indexes, step) => {
          const ingredients = [...cookedAt(dish, indexes), ...addedIn(dish, step)];
          return (
            <>
              {ingredients.length > 0 ? list(ingredients, {ticked: true, explained: true}) : <NothingForStep />}
              <AddIngredientButton onPress={() => add(step)} />
            </>
          );
        }}
        renderOtherIngredients={(indexes) => list(cookedAt(dish, indexes), {ticked: true})}
        lastPage={{title: t('diary.cooking.allIngredients'), content: (shown) => (
          <>
            {list(dish.ingredients, {explained: true})}
            <AddIngredientButton onPress={() => add(null)} />
            <DishTotal dish={dish} />
            {dish.ingredients.some(isDifferent) &&
              <Checkbox.Item testID='remember-cooking' mode="android" position="leading" labelStyle={{textAlign: 'left'}}
                label={t('diary.cooking.remember')} status={dish.remembered ? 'checked' : 'unchecked'} onPress={remember} />}
            <WeighDish dish={dish} shown={shown} />
          </>
        )}} />
      {dialog}
      {finished &&
        <FinishedDish dish={dish} plannedMealId={plannedMealId} day={todayKey()} meal={meal} onBack={() => setFinished(false)}
          onEatLater={navigation.goBack} />}
    </>
  );
};
