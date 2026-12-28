import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {SegmentedButtons, Surface, Text} from 'react-native-paper';
import XDate from 'xdate';
import {DiaryStatisticsDay} from '../../api/types/diary';
import {bucketsOf, finishedDays, NutrientKey, Period, periodOf, PeriodKind} from '../../helper/diary/statistics';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatNutrient, nutrientNumber} from '../../helper/nutrition';
import {formatWeekdayAndDate, todayKey} from '../../helper/weekplan';
import {useAppTheme} from '../../styles/CentralStyles';
import {PeriodBar} from '../PeriodBar';
import {Bar, BarChart} from './BarChart';
import {LineChart} from './LineChart';

const KINDS: PeriodKind[] = ['week', 'month', 'year'];

const KIND_TEXTS = {week: 'diary.statistics.week', month: 'diary.statistics.month', year: 'diary.statistics.year'} as const;

const CURRENT_TEXTS = {
  week: 'diary.statistics.thisWeek', month: 'diary.statistics.thisMonth', year: 'diary.statistics.lastTwelveMonths',
} as const;

const shortDate = (day: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new XDate(day).toDate().toLocaleDateString(locale, options);

const rangeText = ({from, to}: Period, kind: PeriodKind, locale: string): string => {
  const options = kind === 'year' ? {month: 'long', year: 'numeric'} as const : {day: 'numeric', month: 'long'} as const;
  return `${shortDate(from, locale, options)} – ${shortDate(to, locale, options)}`;
};

/**
 * @param {PeriodKind} [startKind] what to show first
 * @param {number} [startOffset] how many periods back
 * @return {object} the period chosen, the one before it, and what chooses another
 */
export const useStatisticsPeriod = (startKind: PeriodKind = 'week', startOffset = 0) => {
  const [kind, setKind] = useState(startKind);
  const [offset, setOffset] = useState(startOffset);
  const today = new XDate();
  return {
    kind, offset, setOffset,
    period: periodOf(kind, offset, today),
    before: periodOf(kind, offset - 1, today),
    choose: (chosen: PeriodKind) => {
      setKind(chosen);
      setOffset(0);
    },
  };
};

export const StatisticsPeriodChoice = ({kind, offset, setOffset, period, choose}: ReturnType<typeof useStatisticsPeriod>) => {
  const {t} = useTranslation('translation');
  const {locale} = useDiaryTexts();
  const range = rangeText(period, kind, locale);
  return (
    <Surface elevation={2}>
      <SegmentedButtons style={styles.kinds} value={kind} onValueChange={(value) => choose(value as PeriodKind)}
        buttons={KINDS.map((each) => ({value: each, label: t(KIND_TEXTS[each]), testID: `statistics-${each}`}))} />
      <PeriodBar title={offset === 0 ? t(CURRENT_TEXTS[kind]) : range} subtitle={offset === 0 ? range : ''}
        previousLabel={t('diary.statistics.previous')} nextLabel={t('diary.statistics.next')}
        onPrevious={() => setOffset(offset - 1)} onNext={offset < 0 ? () => setOffset(offset + 1) : undefined} />
    </Surface>
  );
};

/** A month has too many days to name them all. */
const DAYS_BETWEEN_LABELS = 7;

interface ChartProps {
  kind: PeriodKind;
  period: Period;
  days: DiaryStatisticsDay[];
  nutrient: NutrientKey;
  reference?: number;
}

export const StatisticsChart = ({kind, period, days, nutrient, reference}: ChartProps) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const [chosen, setChosen] = useState<string>();
  const unit = nutrient === 'energyKcal' ? 'kcal' : 'g';
  const format = (value: number) => formatNutrient(value, unit, texts.locale);
  const name = (from: string) => kind === 'year' ?
    shortDate(from, texts.locale, {month: 'long', year: 'numeric'}) : formatWeekdayAndDate(new XDate(from), texts.locale);
  const label = (from: string, index: number) => {
    if (kind === 'week') {
      return shortDate(from, texts.locale, {weekday: 'short'});
    }
    if (kind === 'year') {
      return shortDate(from, texts.locale, {month: 'narrow'});
    }
    return index % DAYS_BETWEEN_LABELS === 0 ? String(new XDate(from).getDate()) : undefined;
  };
  // A month's average, unlike a day of its own.
  const shownDays = kind === 'year' ? finishedDays(days, todayKey()) : days;
  const bars: Bar[] = bucketsOf(kind, period, shownDays, nutrient).map(({from, value}, index) => ({
    key: from, value, label: label(from, index), description: `${name(from)}: ${value === null ? '–' : format(value)}`,
  }));
  const shown = bars.find(({key}) => key === chosen);
  const props = {reference, chosen: shown?.key, onChoose: (key: string) => setChosen(key === chosen ? undefined : key)};
  return (
    <View>
      {kind === 'year' ?
        <LineChart {...props} points={bars} /> :
        <BarChart {...props} bars={bars}
          format={kind === 'week' ? (value) => nutrientNumber(value, unit, texts.locale) : undefined} />}
      {kind !== 'week' &&
        <Text variant="bodySmall" style={[styles.shown, {color: colors.onSurfaceVariant}]}>
          {shown?.description ?? t(kind === 'year' ? 'diary.statistics.tapMonth' : 'diary.statistics.tapDay')}
        </Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  kinds: {marginHorizontal: 16, marginTop: 12, maxWidth: 480, alignSelf: 'center', width: '92%'},
  shown: {textAlign: 'center', marginTop: 4},
});
