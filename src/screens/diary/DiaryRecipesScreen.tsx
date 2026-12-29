import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {Surface} from 'react-native-paper';
import {CookbookSearch} from '../../components/cookbook/CookbookSearch';
import {PortionOf, PortionSheet} from '../../components/diary/PortionSheet';
import {energyOf} from '../../helper/diary/entries';
import {targetOn} from '../../helper/diary/targets';
import {useDiaryDay} from '../../helper/diary/useDiary';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import CentralStyles from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryRecipesScreen'>;

// Picks a recipe for the diary, if wanted among those that fit into the rest of the day.
export const DiaryRecipesScreen = ({route}: Props) => {
  const {day, meal} = route.params;
  const {entries, targets} = useDiaryDay(day);
  const [chosen, setChosen] = useState<PortionOf>();
  const target = targetOn(targets, day)?.energyKcal;
  const caloriesLeft = entries && target != null ? target - energyOf(entries) : undefined;
  return (
    <Surface style={CentralStyles.screen}>
      <CookbookSearch caloriesLeft={caloriesLeft} onRecipePress={({id, title}) =>
        setChosen({recipeId: id, title, plannedMealId: null})} />
      {chosen && <PortionSheet of={chosen} day={day} meal={meal} onClose={() => setChosen(undefined)} />}
    </Surface>
  );
};
