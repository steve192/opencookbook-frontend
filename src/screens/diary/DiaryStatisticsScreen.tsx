import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Surface, Text} from 'react-native-paper';
import {useGetDiaryStatisticsQuery} from '../../api/endpoints/diary';
import {DiaryStatistics, DiaryTarget} from '../../api/types/diary';
import {EntryRow} from '../../components/diary/EntryRow';
import {NutrientBar} from '../../components/diary/NutrientBar';
import {StatisticsChart, StatisticsPeriodChoice, useStatisticsPeriod} from '../../components/diary/StatisticsPeriod';
import {EmptyNotice} from '../../components/EmptyNotice';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {
  average, Change, changesBetween, finishedDays, NUTRIENT_NAMES, OVERVIEW_NUTRIENTS, OverviewNutrient, recipeShare,
  referenceFor,
} from '../../helper/diary/statistics';
import {useDiaryTarget} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatNutrient} from '../../helper/nutrition';
import {todayKey} from '../../helper/weekplan';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryStatisticsScreen'>;

const MOST_EATEN = 5;

const ICONS = {
  protein: 'arm-flex-outline', fibre: 'barley', saturatedFat: 'cheese', sugar: 'spoon-sugar', salt: 'shaker-outline',
} as const satisfies Record<OverviewNutrient, string>;

export const DiaryStatisticsScreen = ({navigation}: Props) => {
  const choice = useStatisticsPeriod();
  const {kind, offset, period, before} = choice;
  const now = useGetDiaryStatisticsQuery(period);
  const earlier = useGetDiaryStatisticsQuery(before);
  // As it was at the end of the period.
  const target = useDiaryTarget(period.to);
  return (
    <Surface style={CentralStyles.screen}>
      <StatisticsPeriodChoice {...choice} />
      {now.currentData ?
        <Statistics key={period.from + kind} kind={kind} period={period} statistics={now.currentData} before={earlier.currentData}
          target={target} onNutrientPress={(nutrient) => navigation.navigate('DiaryNutrientScreen', {nutrient, kind, offset})} /> :
        <QueryFallback error={now.error} onRetry={now.refetch} />}
    </Surface>
  );
};

interface StatisticsProps extends Pick<ReturnType<typeof useStatisticsPeriod>, 'kind' | 'period'> {
  statistics: DiaryStatistics;
  before: DiaryStatistics | undefined;
  target: DiaryTarget | undefined;
  onNutrientPress: (nutrient: OverviewNutrient) => void;
}

const Statistics = ({kind, period, statistics, before, target, onNutrientPress}: StatisticsProps) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const days = finishedDays(statistics.days, todayKey());
  const energy = average(days, 'energyKcal');
  const share = recipeShare(statistics.sources);
  const changes = before && changesBetween(before, statistics, todayKey());
  const mostEaten = [...statistics.sources].sort((first, second) => second.times - first.times).slice(0, MOST_EATEN);

  if (statistics.days.length === 0) {
    return <EmptyNotice icon="chart-bar" text={t('diary.statistics.empty')} style={styles.empty} />;
  }

  const nutrientBar = (nutrient: OverviewNutrient) => {
    const value = average(days, nutrient);
    const reference = referenceFor(nutrient, target);
    // Room beyond the reference, so having more shows.
    const full = reference ? Math.max(reference.grams * 1.25, value ?? 0) : value ?? 1;
    const grams = formatNutrient(value, 'g', texts.locale);
    const bound = reference &&
      t(reference.atLeast ? 'diary.statistics.atLeast' : 'diary.statistics.upTo', {amount: texts.grams(reference.grams)});
    return {
      label: t(NUTRIENT_NAMES[nutrient]),
      progress: (value ?? 0) / full,
      markAt: reference && reference.grams / full,
      value: bound ? `${grams} · ${bound}` : grams,
    };
  };

  const changeText = ({nutrient, before: was, now}: Change) => {
    const format = (value: number) => formatNutrient(value, nutrient === 'energyKcal' ? 'kcal' : 'g', texts.locale);
    return {title: t(now > was ? 'diary.statistics.more' : 'diary.statistics.less', {name: t(NUTRIENT_NAMES[nutrient])}),
      description: t('diary.statistics.fromTo', {before: format(was), now: format(now)})};
  };

  return (
    <PageFrame grouped>
      <View style={[styles.card, {backgroundColor: colors.groupedCard}]}>
        {energy === null ?
          <Text variant="bodyMedium">{t('diary.statistics.fromTomorrow')}</Text> :
          <View>
            <Text variant="headlineMedium" testID='average-energy' style={styles.energy}>{texts.number(energy)}</Text>
            <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>
              {[t('diary.statistics.average', {count: days.length}),
                ...(target?.energyKcal ? [t('diary.statistics.target', {energy: texts.number(target.energyKcal)})] : [])].join(' · ')}
            </Text>
          </View>}
        <StatisticsChart kind={kind} period={period} days={statistics.days} nutrient="energyKcal"
          reference={target?.energyKcal ?? undefined} />
      </View>
      {days.length > 0 &&
        <ListGroup title={t('diary.statistics.nutrients')}>
          {OVERVIEW_NUTRIENTS.map((nutrient) => {
            const {label, ...bar} = nutrientBar(nutrient);
            return (
              <ListRow key={nutrient} opensPage icon={ICONS[nutrient]} title={label} accessibilityLabel={`${label}: ${bar.value}`}
                below={<NutrientBar {...bar} />} onPress={() => onNutrientPress(nutrient)} />
            );
          })}
        </ListGroup>}
      {share !== null && share > 0 &&
        <ListGroup>
          <ListRow icon="chef-hat" title={t('diary.statistics.ownRecipes', {share: Math.round(share * 100)})} />
        </ListGroup>}
      {changes && changes.length > 0 &&
        <ListGroup title={t('diary.statistics.changed')}>
          {changes.map((change) => (
            <ListRow key={change.nutrient} icon={change.now > change.before ? 'arrow-up' : 'arrow-down'} {...changeText(change)} />
          ))}
        </ListGroup>}
      <ListGroup title={t('diary.statistics.mostEaten')}>
        {mostEaten.map(({last, times}) => (
          <EntryRow key={last.id} entry={last} times={times} />
        ))}
      </ListGroup>
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  empty: {flex: 1},
  card: {borderRadius: 16, padding: 16, gap: 12},
  energy: {fontWeight: 'bold'},
});
