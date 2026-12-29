import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {DiaryEntry, DiaryMeal} from '../../api/types/diary';
import {sumOf} from '../../helper/diary/entries';
import {EnergyAndMacros, MACROS} from '../../helper/diary/macros';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {mealTypeLabel} from '../../helper/mealTypes';
import {useAppTheme} from '../../styles/CentralStyles';
import {ListGroup} from '../ListGroup';
import {ListRow} from '../ListRow';
import {EntryRow} from './EntryRow';
import {NutrientBar} from './NutrientBar';

interface Props {
  meal: DiaryMeal;
  had: DiaryEntry[];
  /** Left out where the day isn't divided. */
  target: EnergyAndMacros | undefined;
  onEdit: (entry: DiaryEntry) => void;
  onAdd: () => void;
}

// One meal of a day, with what it had of its share.
export const MealGroup = ({meal, had, target, onEdit, onAdd}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const eaten = sumOf(had.map(({nutrients}) => nutrients));
  const energy = eaten.energyKcal ?? 0;
  const wanted = target?.energyKcal;
  const plain = had.length > 0 ? texts.kcal(energy) : undefined;
  const sum = wanted ? t('diary.day.of', {eaten: texts.number(energy), target: texts.kcal(wanted)}) : plain;
  return (
    <ListGroup title={[mealTypeLabel(t, meal), sum].filter(Boolean).join(' · ')}>
      {target && wanted && had.length > 0 && <Progress key='progress' eaten={eaten} target={target} progress={energy / wanted} />}
      {had.map((entry) => <EntryRow key={entry.id} entry={entry} onPress={() => onEdit(entry)} />)}
      <ListRow key='add' icon="plus" tone="accent" title={texts.addTo(meal)} onPress={onAdd} />
    </ListGroup>
  );
};

const Progress = ({eaten, target, progress}: {eaten: EnergyAndMacros, target: EnergyAndMacros, progress: number}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const macros = MACROS.flatMap(({key, label}) => target[key] ?
    [`${t(label)} ${texts.number(eaten[key] ?? 0)} / ${texts.grams(target[key])}`] : []);
  return (
    <View style={styles.progress}>
      <NutrientBar progress={progress} />
      {macros.length > 0 &&
        <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{macros.join(' · ')}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  progress: {gap: 6, paddingHorizontal: 16, paddingVertical: 12},
});
