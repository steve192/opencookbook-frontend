import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {useGetRecipesQuery} from '../../api/endpoints/recipes';
import {WeekplanDayRecipeInfo} from '../../api/types/weekplan';
import {HowMuch, MealToAdd} from '../../components/diary/HowMuch';
import {dayEnergy} from '../../helper/diary/dayEnergy';
import {isInDiary, servingOf} from '../../helper/diary/dishes';
import {targetOn} from '../../helper/diary/entries';
import {useDiaryWeek} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {todayKey} from '../../helper/weekplan';
import {useAppSelector} from '../../redux/hooks';
import {useAppTheme} from '../../styles/CentralStyles';

/** What the food diary adds to a day of the week plan. */
export interface DayCalories {
  /** What the day comes to, for the person signed in only. */
  summary: React.ReactNode;
  ofMeal: (meal: WeekplanDayRecipeInfo) => React.ReactNode;
}

const plannedMealOf = ({id, recipeId}: WeekplanDayRecipeInfo) => ({plannedMealId: id ?? null, recipeId: recipeId ?? null});

/**
 * @param {string} weekKey the Monday of the week shown
 * @return {object} the calories of a day, undefined for somebody who does not want them there or while the diary was
 *   never read, and the dialog asking for a portion
 */
export const useWeekplanCalories = (weekKey: string) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {on} = useFoodDiary();
  const wanted = useAppSelector((state) => state.diary.caloriesInWeekplan) && on;
  const {entries: known, targets} = useDiaryWeek(wanted ? weekKey : undefined);
  const entries = known ?? [];
  const {data: recipes} = useGetRecipesQuery();
  const [asked, setAsked] = useState<{of: MealToAdd, day: string}>();
  const today = todayKey();

  const kcalOfRecipe = useMemo(() => new Map((recipes ?? []).flatMap((recipe) => {
    const energy = servingOf(recipe)?.energyKcal;
    return energy == null ? [] : [[recipe.id!, energy] as const];
  })), [recipes]);

  const summaryOf = (day: string, meals: WeekplanDayRecipeInfo[]): string | undefined => {
    const {eaten, stillPlanned, incomplete} = dayEnergy(entries.filter((entry) => entry.day === day), meals.map(plannedMealOf),
        (recipeId) => kcalOfRecipe.get(recipeId));
    const target = targetOn(targets, day)?.energyKcal;
    const planned = day < today ? 0 : stillPlanned;
    const left = target == null ? 0 : target - eaten - planned;
    const parts = [
      ...(eaten > 0 ? [t('diary.weekplan.eaten', {energy: texts.kcal(eaten)})] : []),
      ...(planned > 0 ? [t('diary.weekplan.planned', {energy: texts.kcal(planned)})] : []),
      ...(planned > 0 && left > 0 ? [t('diary.weekplan.left', {energy: texts.kcal(left)})] : []),
      ...(planned > 0 && incomplete ? [t('diary.weekplan.incomplete')] : []),
    ];
    return parts.length > 0 ? parts.join(' · ') : undefined;
  };

  const caloriesOf = (day: string, meals: WeekplanDayRecipeInfo[]): DayCalories => {
    const summary = summaryOf(day, meals);
    return {
      summary: summary && <Text variant="bodySmall" testID={`calories-${day}`} style={styles.summary}>{summary}</Text>,
      ofMeal: (meal) => {
        const planned = plannedMealOf(meal);
        const energy = meal.recipeId === undefined ? undefined : kcalOfRecipe.get(meal.recipeId);
        const had = isInDiary(entries.filter((entry) => entry.day === day), planned);
        // Not both: what somebody had is rarely exactly one serving.
        const fact = had ? t('diary.weekplan.inDiary') : energy !== undefined && texts.kcal(energy);
        return (
          <View style={styles.meal}>
            {fact && <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{fact}</Text>}
            {!had && day <= today &&
              <Button compact mode="contained-tonal" labelStyle={styles.askLabel} onPress={() => setAsked({day,
                of: {...planned, title: meal.title, cookedOn: meal.leftoverOf ?? day}})}>
                {t('diary.open.howMuch')}
              </Button>}
          </View>
        );
      },
    };
  };

  return {
    caloriesOf: wanted && known ? caloriesOf : undefined,
    dialog: asked && <HowMuch {...asked} onClose={() => setAsked(undefined)} />,
  };
};

const styles = StyleSheet.create({
  summary: {marginLeft: 52, marginBottom: 4},
  meal: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8},
  askLabel: {marginVertical: 4, marginHorizontal: 10},
});
