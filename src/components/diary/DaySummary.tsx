import {useIsFocused} from '@react-navigation/native';
import React, {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View, ViewInstance} from 'react-native';
import {Text} from 'react-native-paper';
import {DiaryEntry, DiaryTarget} from '../../api/types/diary';
import {energyOf, sumOf} from '../../helper/diary/entries';
import {MACROS} from '../../helper/diary/macros';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useAppTheme} from '../../styles/CentralStyles';
import {useScrollPosition} from '../ScrollPosition';
import {EnergyLine} from './EnergyLine';
import {EnergyRing} from './EnergyRing';
import {LandingSpot} from './LandingSpot';
import {NutrientBar} from './NutrientBar';
import {useArrivals} from './useArrivals';

interface Props {
  entries: DiaryEntry[];
  target: DiaryTarget | undefined;
}

// Holds back what changes while another page is on top, so it is seen happening: back on this page, and at its top.
const useSeenEntries = (current: DiaryEntry[]): DiaryEntry[] => {
  const focused = useIsFocused();
  const scroll = useScrollPosition();
  const [seen, setSeen] = useState(current);
  if (focused && seen !== current) {
    setSeen(current);
  }
  const energy = energyOf(seen);
  const last = useRef({focused, energy});
  useEffect(() => {
    if (focused && !last.current.focused && last.current.energy !== energy) {
      scroll?.restore(0);
    }
    last.current = {focused, energy};
  }, [focused, energy, scroll]);
  return seen;
};

// What a day added up to, against the target where there is one.
export const DaySummary = ({target, ...props}: Props) => {
  const spot = useRef<ViewInstance>(null);
  const {landed, flights, landings, arriving} = useArrivals(props.entries, spot);
  const entries = useSeenEntries(landed);
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const eaten = sumOf(entries.map(({nutrients}) => nutrients));
  const energy = eaten.energyKcal ?? 0;
  const wanted = target?.energyKcal;

  if (wanted == null) {
    return (
      <LandingSpot ref={spot} landings={landings}>
        <EnergyLine nutrients={{...eaten, energyKcal: energy}} note={t('diary.day.eaten')} />
        {flights}
      </LandingSpot>
    );
  }
  return (
    <View style={[styles.card, {backgroundColor: colors.groupedCard}]}>
      <View style={styles.row}>
        <EnergyRing ref={spot} eaten={energy} target={wanted} landings={landings} arriving={arriving} />
        <View style={styles.macros}>
          {MACROS.map(({key, label}) => {
            const goal = target?.[key];
            const value = texts.number(eaten[key] ?? 0);
            return <NutrientBar key={key} label={t(label)} progress={goal ? (eaten[key] ?? 0) / goal : 0}
              value={goal ? `${value} / ${texts.grams(goal)}` : texts.grams(eaten[key] ?? 0)} />;
          })}
        </View>
      </View>
      <Text variant="bodySmall" style={[styles.sum, {color: colors.onSurfaceVariant}]}>
        {t('diary.day.eatenOf', {eaten: texts.number(energy), target: texts.kcal(wanted)})}
      </Text>
      {flights}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {borderRadius: 16, padding: 16, gap: 10},
  row: {flexDirection: 'row', alignItems: 'center', gap: 16},
  macros: {flex: 1, gap: 12},
  sum: {textAlign: 'center'},
});
