import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {CompositeScreenProps} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Appbar, Surface} from 'react-native-paper';
import XDate from 'xdate';
import {useGetOpenDishesQuery} from '../../api/endpoints/diary';
import {DiaryEntry, DiaryMeal} from '../../api/types/diary';
import {DaySummary} from '../../components/diary/DaySummary';
import {EntryDialog} from '../../components/diary/EntryDialog';
import {MealGroup} from '../../components/diary/MealGroup';
import {OpenDishes} from '../../components/diary/OpenDishes';
import {PageFrame} from '../../components/PageFrame';
import {PeriodBar} from '../../components/PeriodBar';
import {QueryFallback} from '../../components/QueryFallback';
import {addDays, daysBetween} from '../../helper/diary/days';
import {DIARY_MEALS} from '../../helper/diary/entries';
import {mealTargetOf, targetOn} from '../../helper/diary/targets';
import {useDiaryDay} from '../../helper/diary/useDiary';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatWeekdayAndDate, todayKey} from '../../helper/weekplan';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps, OverviewNavigationProps} from '../../navigation/NavigationRoutes';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = CompositeScreenProps<
  BottomTabScreenProps<OverviewNavigationProps, 'DiaryScreen'>,
  NativeStackScreenProps<MainNavigationProps, 'OverviewScreen'>
>;

// What somebody ate on a day, and what of it is still open.
export const DiaryScreen = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const today = todayKey();
  // Counted from today, so the page left open overnight shows the new day.
  const [daysAgo, setDaysAgo] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [edited, setEdited] = useState<DiaryEntry>();
  const day = addDays(today, -daysAgo);
  const {entries, targets, error, refetch} = useDiaryDay(day);
  const {refetch: refetchDishes} = useGetOpenDishesQuery(day);
  const refresh = () => {
    setRefreshing(true);
    void Promise.all([refetch(), refetchDishes()]).finally(() => setRefreshing(false));
  };

  const shownDay = route.params?.day;
  useEffect(() => {
    if (shownDay !== undefined) {
      setDaysAgo(Math.max(0, daysBetween(shownDay, today)));
      navigation.setParams({day: undefined});
    }
  }, [shownDay]);

  useEffect(() => {
    const applyHeaderOptions = () => setAppbarOptions(navigation.getParent(), {
      title: t('diary.title'),
      leading: undefined,
      actions: (
        <>
          <Appbar.Action testID='diary-statistics' icon="chart-bar" color={colors.onPrimary}
            accessibilityLabel={t('diary.statistics.title')} onPress={() => navigation.navigate('DiaryStatisticsScreen')} />
          <Appbar.Action testID='diary-settings' icon="cog-outline" color={colors.onPrimary}
            accessibilityLabel={t('diary.settings.open')} onPress={() => navigation.navigate('DiarySettingsScreen')} />
        </>
      ),
    });
    // Also on mount: turning the diary on adds this tab, which may be the first one shown.
    if (navigation.isFocused()) {
      applyHeaderOptions();
    }
    return navigation.addListener('focus', applyHeaderOptions);
  }, [navigation, t, colors]);

  const date = formatWeekdayAndDate(new XDate(day), texts.locale);
  const relative = [t('diary.day.today'), t('diary.day.yesterday')][daysAgo];
  const target = targetOn(targets, day);
  const meals = useDiaryMeals();
  const mealEntries = (meal: DiaryMeal) => entries?.filter((entry) => entry.meal === meal) ?? [];

  return (
    <Surface style={CentralStyles.screen}>
      <PeriodBar title={relative ?? date} subtitle={relative ? date : t('diary.day.daysAgo', {count: daysAgo})}
        previousLabel={t('diary.day.previous')} nextLabel={t('diary.day.next')}
        onPrevious={() => setDaysAgo(daysAgo + 1)}
        onNext={daysAgo > 0 ? () => setDaysAgo(daysAgo - 1) : undefined} />
      {entries ?
        <PageFrame grouped refresh={{refreshing, onRefresh: refresh}}>
          <DaySummary key={day} entries={entries} target={target} />
          <OpenDishes day={day} entries={entries} />
          {DIARY_MEALS.filter((meal) => meals.includes(meal) || mealEntries(meal).length > 0).map((meal) => (
            <MealGroup key={meal} meal={meal} had={mealEntries(meal)} target={mealTargetOf(target, meal, meals)} onEdit={setEdited}
              onAdd={() => navigation.navigate('DiaryAddScreen', {day, meal})} />
          ))}
        </PageFrame> :
        <QueryFallback error={error} onRetry={refetch} />}
      {edited && <EntryDialog entry={edited} onDismiss={() => setEdited(undefined)} />}
    </Surface>
  );
};
