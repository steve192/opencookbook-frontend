import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Surface, Text} from 'react-native-paper';
import {useGetDiaryStatisticsQuery} from '../../api/endpoints/diary';
import {FoodThumbnail} from '../../components/diary/FoodThumbnail';
import {StatisticsChart, StatisticsPeriodChoice, useStatisticsPeriod} from '../../components/diary/StatisticsPeriod';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {servingOf} from '../../helper/diary/dishes';
import {average, finishedDays, knownShare, NUTRIENT_NAMES, referenceFor, topSources} from '../../helper/diary/statistics';
import {useDiaryTarget} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatNutrient} from '../../helper/nutrition';
import {useReadableRecipes} from '../../helper/useCookbook';
import {todayKey} from '../../helper/weekplan';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryNutrientScreen'>;

const MOST_SOURCES = 6;
const MOST_RECIPES = 4;

/** Below, the average says little without a word on what is missing. */
const WELL_KNOWN = 0.95;

// One nutrient over time, where it came from, and which recipes have a lot of what one should get enough of.
export const DiaryNutrientScreen = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {locale, ...texts} = useDiaryTexts();
  const {nutrient} = route.params;
  const choice = useStatisticsPeriod(route.params.kind, route.params.offset);
  const {currentData, error, refetch} = useGetDiaryStatisticsQuery(choice.period);
  const recipes = useReadableRecipes();
  const reference = referenceFor(nutrient, useDiaryTarget(choice.period.to));
  const name = t(NUTRIENT_NAMES[nutrient]);

  const rich = useMemo(() => reference?.atLeast ? recipes
      .flatMap(({recipe}) => {
        const grams = servingOf(recipe)?.[nutrient];
        return grams ? [{recipe, grams}] : [];
      })
      .sort((first, second) => second.grams - first.grams)
      .slice(0, MOST_RECIPES) : [], [recipes, nutrient, reference?.atLeast]);

  useEffect(() => setAppbarOptions(navigation, {title: name}), [navigation, name]);

  const days = currentData && finishedDays(currentData.days, todayKey());
  const known = days ? knownShare(days, nutrient) : 1;
  return (
    <Surface style={CentralStyles.screen}>
      <StatisticsPeriodChoice {...choice} />
      {currentData && days ?
        <PageFrame grouped>
          <View style={[styles.card, {backgroundColor: colors.groupedCard}]}>
            <View>
              <Text variant="headlineMedium" style={styles.value}>{formatNutrient(average(days, nutrient), 'g', locale)}</Text>
              <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>
                {[t('diary.statistics.aDay'), ...(reference ?
                  [t(reference.atLeast ? 'diary.statistics.atLeast' : 'diary.statistics.upTo', {amount: texts.grams(reference.grams)})] :
                  [])].join(' · ')}
              </Text>
            </View>
            <StatisticsChart key={choice.period.from + choice.kind} kind={choice.kind} period={choice.period} days={currentData.days} nutrient={nutrient}
              reference={reference?.grams} />
            {days.length > 0 && known < WELL_KNOWN &&
              <Text variant="bodySmall">{t('diary.statistics.known', {share: Math.round(known * 100)})}</Text>}
          </View>
          <ListGroup title={t('diary.statistics.sources')}>
            {topSources(currentData.sources, nutrient).slice(0, MOST_SOURCES).map(({source: {last}, share}) => (
              <ListRow key={last.id} title={last.name} value={`${Math.round(share * 100)} %`}
                left={<FoodThumbnail recipeId={last.recipeId} picture={last.picture} />} />
            ))}
          </ListGroup>
          {rich.length > 0 &&
            <ListGroup title={t('diary.statistics.richRecipes')}>
              {rich.map(({recipe, grams}) => (
                <ListRow key={recipe.id} opensPage title={recipe.title} left={<FoodThumbnail recipeId={recipe.id} />}
                  description={t('diary.statistics.perServing', {amount: formatNutrient(grams, 'g', locale)})}
                  onPress={() => navigation.navigate('RecipeScreen', {recipeId: recipe.id!})} />
              ))}
            </ListGroup>}
        </PageFrame> :
        <QueryFallback error={error} onRetry={refetch} />}
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {borderRadius: 16, padding: 16, gap: 12},
  value: {fontWeight: 'bold'},
});
