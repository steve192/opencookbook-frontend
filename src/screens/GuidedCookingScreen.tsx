import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {useRecipe} from '../api/endpoints/recipes';
import {Recipe} from '../api/types/recipes';
import {CookingQuestion} from '../components/cooking/CookingQuestion';
import {CookingSteps} from '../components/cooking/CookingSteps';
import {JoinCooking} from '../components/cooking/JoinCooking';
import {NothingForStep} from '../components/cooking/NothingForStep';
import {TrackedCooking} from '../components/cooking/TrackedCooking';
import {IngredientList} from '../components/IngredientList';
import {QueryFallback} from '../components/QueryFallback';
import {useTracksCooking} from '../helper/diary/useTracksCooking';
import {useCheckedIngredients} from '../helper/useCheckedIngredients';
import {useAskWhetherCooked, useMarkAsCooked} from '../helper/useCookedQuestion';
import {todayKey} from '../helper/weekplan';
import {MainNavigationProps} from '../navigation/NavigationRoutes';
import {useIsOnline} from '../offline/useIsOnline';
import {useAppSelector} from '../redux/hooks';

type Props = NativeStackScreenProps<MainNavigationProps, 'GuidedCookingScreen'>;

export const GuidedCookingScreen = (props: Props) => {
  const {data: recipe, notFound, error, refetch} = useRecipe(props.route.params.recipeId);

  useEffect(() => {
    if (notFound) {
      props.navigation.goBack();
    }
  }, [notFound]);

  if (!recipe) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  return <GuidedCooking {...props} recipe={recipe} />;
};

const GuidedCooking = ({navigation, route, recipe}: Props & {recipe: Recipe}) => {
  const {recipeId, initialStep, scaledServings = recipe.servings, plannedMealId, meal} = route.params;
  // Without steps there is nothing to just cook.
  const forDiary = route.params.forDiary || recipe.preparationSteps.length === 0;
  // Kept here, as a timer notification opens the screen anew without it.
  const [dishId, setDishId] = useState(route.params.dishId);
  // From a timer's notification.
  const comesBack = initialStep !== undefined;
  const [justCooking, setJustCooking] = useState(false);
  const tracksCooking = useTracksCooking();
  const asks = useAppSelector((state) => state.diary.askWhenCooking);
  // Coming online in the middle of cooking is no reason to ask.
  const [startedOnline] = useState(useIsOnline());
  const askWhetherCooked = useAskWhetherCooked(recipeId);
  const markAsCooked = useMarkAsCooked();
  // Ticking off what has gone into the pot is at least as useful here as on the recipe page
  const checklist = useCheckedIngredients();

  if (dishId !== undefined) {
    return (
      <TrackedCooking dishId={dishId} recipe={recipe} navigation={navigation} initialStep={initialStep} plannedMealId={plannedMealId}
        meal={meal} />
    );
  }

  const finish = () => {
    const today = todayKey();
    if (!tracksCooking || (asks && !justCooking)) {
      askWhetherCooked();
    } else if (recipe.lastCookedOn !== today) {
      markAsCooked.withUndo(recipe, today);
    }
    navigation.goBack();
  };
  const list = (indexes: number[], greyedOut = false) => (
    <IngredientList
      greyedOutStyle={greyedOut}
      ingredients={indexes.map((index) => recipe.neededIngredients[index])}
      ingredientIndexes={indexes}
      checkedIngredients={checklist.checked}
      onIngredientToggle={checklist.toggle}
      scaledServings={scaledServings}
      servings={recipe.servings} />
  );

  return (
    <>
      <CookingSteps recipe={recipe} navigation={navigation} initialStep={initialStep} onFinish={finish}
        renderStepIngredients={(indexes) => indexes.length > 0 ? list(indexes) : <NothingForStep />}
        renderOtherIngredients={list} />
      {tracksCooking && comesBack && !justCooking && <JoinCooking recipeId={recipeId} onTrack={setDishId} />}
      {tracksCooking && !comesBack && (asks || forDiary) && startedOnline && !justCooking &&
        <CookingQuestion recipe={recipe} servings={scaledServings} forDiary={forDiary} onTrack={setDishId}
          onJustCook={() => setJustCooking(true)} onBack={navigation.goBack} />}
    </>
  );
};
