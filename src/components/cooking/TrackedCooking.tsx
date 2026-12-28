import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Checkbox, Divider} from 'react-native-paper';
import {
  useChangeCookingMutation, useChangePotMutation, useRemoveCookedIngredientMutation, useSaveCookedIngredientMutation,
} from '../../api/endpoints/diaryCooking';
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
import {PotRow} from './PotRow';
import {useIngredientDialog} from './useIngredientDialog';

interface Props {
  recipe: Recipe;
  dishId: number;
  navigation: NativeStackNavigationProp<MainNavigationProps, 'GuidedCookingScreen'>;
  initialStep?: number;
}

// Cooking a recipe for the diary: what goes in can be changed in every step, and is eaten at the end.
export const TrackedCooking = ({dishId, ...props}: Props) => {
  const {data: dish, error, refetch} = useCooking(dishId);
  return dish ? <Steps {...props} dish={dish} /> : <QueryFallback error={error} onRetry={refetch} />;
};

const Steps = ({recipe, dish, navigation, initialStep}: Omit<Props, 'dishId'> & {dish: Cooking}) => {
  const {t} = useTranslation('translation');
  const [changeCooking] = useChangeCookingMutation();
  const [changePot] = useChangePotMutation();
  const [saveIngredient] = useSaveCookedIngredientMutation();
  const [removeIngredient] = useRemoveCookedIngredientMutation();
  const markAsCooked = useMarkAsCooked();
  const checklist = useCheckedIngredients<string>();
  const [finished, setFinished] = useState(false);
  const {id: dishId, cookedOn} = dish;
  const {change, add, dialog} = useIngredientDialog(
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

  const pot = (
    <PotRow potId={dish.potId} onChange={(potId) => changePot({id: dishId, potId}).unwrap()} />
  );
  const list = (ingredients: Cooking['ingredients'], ticked = true) =>
    <CookedIngredients hasRecipe ingredients={ingredients} onChange={change} checklist={ticked ? checklist : undefined} />;

  return (
    <>
      <CookingSteps recipe={recipe} navigation={navigation} initialStep={initialStep} before={pot} onFinish={finish}
        renderStepIngredients={(indexes, step) => {
          const ingredients = [...cookedAt(dish, indexes), ...addedIn(dish, step)];
          return (
            <>
              {ingredients.length > 0 ? list(ingredients) : <NothingForStep />}
              <AddIngredientButton onPress={() => add(step)} />
            </>
          );
        }}
        renderOtherIngredients={(indexes) => list(cookedAt(dish, indexes))}
        lastPage={{title: t('diary.cooking.allIngredients'), content: (
          <>
            {list(dish.ingredients, false)}
            <AddIngredientButton onPress={() => add(null)} />
            <Divider />
            {pot}
            <DishTotal dish={dish} />
            {dish.ingredients.some(isDifferent) &&
              <Checkbox.Item testID='remember-cooking' mode="android" position="leading" labelStyle={{textAlign: 'left'}}
                label={t('diary.cooking.remember')} status={dish.remembered ? 'checked' : 'unchecked'} onPress={remember} />}
          </>
        )}} />
      {dialog}
      {finished &&
        <FinishedDish dish={dish} day={todayKey()} onBack={() => setFinished(false)} onDone={navigation.goBack} />}
    </>
  );
};
