import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {DiaryEntry, DiaryTarget} from '../../api/types/diary';
import {sumOf} from '../../helper/diary/entries';
import {MACROS} from '../../helper/diary/macros';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useAppTheme} from '../../styles/CentralStyles';
import {EnergyLine} from './EnergyLine';
import {NutrientBar} from './NutrientBar';
import {ProgressRing} from './ProgressRing';

interface Props {
  entries: DiaryEntry[];
  target: DiaryTarget | undefined;
}

// What a day added up to, against the target where there is one.
export const DaySummary = ({entries, target}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const eaten = sumOf(entries.map(({nutrients}) => nutrients));
  const energy = eaten.energyKcal ?? 0;
  const wanted = target?.energyKcal;

  if (wanted == null) {
    return <EnergyLine nutrients={{...eaten, energyKcal: energy}} note={t('diary.day.eaten')} />;
  }
  const left = Math.round(wanted) - Math.round(energy);
  return (
    <View style={[styles.card, {backgroundColor: colors.groupedCard}]}>
      <View style={styles.row}>
        <ProgressRing progress={energy / wanted} size={120}>
          <Text variant="headlineSmall" style={styles.left}>{texts.number(Math.abs(left))}</Text>
          <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t(left < 0 ? 'diary.day.over' : 'diary.day.left')}</Text>
        </ProgressRing>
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
    </View>
  );
};

const styles = StyleSheet.create({
  card: {borderRadius: 16, padding: 16, gap: 10},
  row: {flexDirection: 'row', alignItems: 'center', gap: 16},
  left: {fontWeight: 'bold'},
  macros: {flex: 1, gap: 12},
  sum: {textAlign: 'center'},
});
