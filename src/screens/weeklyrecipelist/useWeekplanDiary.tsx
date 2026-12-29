import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {useGetRecipesQuery} from '../../api/endpoints/recipes';
import {WeekplanDayRecipeInfo} from '../../api/types/weekplan';
import {PortionOf, PortionSheet} from '../../components/diary/PortionSheet';
import {dayEnergy} from '../../helper/diary/dayEnergy';
import {isInDiary, servingOf} from '../../helper/diary/dishes';
import {targetOn} from '../../helper/diary/entries';
import {useCooksFirst} from '../../helper/diary/useCooksFirst';
import {useDiaryWeek} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {useTracksCooking} from '../../helper/diary/useTracksCooking';
import {todayKey} from '../../helper/weekplan';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppSelector} from '../../redux/hooks';
import {useAppTheme} from '../../styles/CentralStyles';

/** What the food diary adds to a day of the week plan. */
export interface DiaryOfDay {
  /** What the day comes to, for the person signed in only. */
  summary: React.ReactNode;
  ofMeal: (meal: WeekplanDayRecipeInfo) => React.ReactNode;
}

const plannedMealOf = ({id, recipeId}: WeekplanDayRecipeInfo) => ({plannedMealId: id ?? null, recipeId: recipeId ?? null});

/**
 * @param {string} weekKey the Monday of the week shown
 * @param {Function} onCook starts cooking a meal
 * @return {object} what the diary adds to a day, undefined for somebody without one or while it was never read, whether
 *   that includes calories, and the dialog asking for a portion
 */
export const useWeekplanDiary = (weekKey: string, onCook: (day: string, meal: WeekplanDayRecipeInfo) => void) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {on} = useFoodDiary();
  const wanted = useAppSelector((state) => state.diary.caloriesInWeekplan);
  const asksWhenCooking = useAppSelector((state) => state.diary.askWhenCooking);
  const tracksCooking = useTracksCooking();
  const cooksFirst = useCooksFirst();
  const online = useIsOnline();
  const {entries: known, targets} = useDiaryWeek(on ? weekKey : undefined);
  const entries = known ?? [];
  const {data: recipes} = useGetRecipesQuery();
  const [asked, setAsked] = useState<{of: PortionOf, day: string}>();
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

  const factLine = (fact: string) => <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{fact}</Text>;

  const link = (testID: string, icon: string, label: string, onPress: () => void) => (
    <Pressable testID={testID} accessibilityRole="button" hitSlop={10} style={styles.link} onPress={onPress}>
      <Icon source={icon} size={16} color={colors.primaryText} />
      <Text variant="labelMedium" style={{color: colors.primaryText}}>{label}</Text>
    </Pressable>
  );

  const cookLink = (day: string, meal: WeekplanDayRecipeInfo) =>
    link('weekplan-cook', 'pot-steam-outline', t('diary.weekplan.cook'), () => onCook(day, meal));

  const diaryOf = (day: string, meals: WeekplanDayRecipeInfo[]): DiaryOfDay => {
    const summary = wanted && summaryOf(day, meals);
    return {
      summary: summary && <Text variant="bodySmall" testID={`calories-${day}`} style={styles.summary}>{summary}</Text>,
      ofMeal: (meal) => {
        const {recipeId, plannedMealId} = plannedMealOf(meal);
        const had = isInDiary(entries.filter((entry) => entry.day === day), {recipeId, plannedMealId});
        if (recipeId === null) {
          return (
            <View style={styles.meal}>
              {had ? factLine(t('diary.weekplan.inDiary')) : tracksCooking && online && cookLink(day, meal)}
            </View>
          );
        }
        if (!wanted) {
          return null;
        }
        const energy = kcalOfRecipe.get(recipeId);
        const cookedOn = meal.leftoverOf ?? day;
        const toCook = asksWhenCooking && cooksFirst(recipes?.find(({id}) => id === recipeId), cookedOn);
        // Not both: what somebody had is rarely exactly one serving.
        const fact = had ? t('diary.weekplan.inDiary') : energy !== undefined && texts.kcal(energy);
        return (
          <View style={styles.meal}>
            {fact && factLine(fact)}
            {!had && day <= today && (toCook ? cookLink(day, meal) :
              link('weekplan-add-to-diary', 'notebook-plus-outline', t('diary.weekplan.add'),
                  () => setAsked({day, of: {recipeId, plannedMealId, title: meal.title, cookedOn}})))}
          </View>
        );
      },
    };
  };

  return {
    diaryOf: known && diaryOf,
    showsCalories: wanted && known !== undefined,
    dialog: asked && <PortionSheet {...asked} onClose={() => setAsked(undefined)} />,
  };
};

const styles = StyleSheet.create({
  summary: {marginLeft: 52, marginBottom: 4},
  meal: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4},
  link: {flexDirection: 'row', alignItems: 'center', gap: 4},
});
