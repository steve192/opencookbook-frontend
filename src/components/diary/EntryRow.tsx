import React from 'react';
import {useTranslation} from 'react-i18next';
import {DiaryEntry} from '../../api/types/diary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {ListRow} from '../ListRow';
import {FoodThumbnail} from './FoodThumbnail';

interface Props {
  entry: DiaryEntry;
  /** Shown at the right, after the calories. */
  right?: React.ReactNode;
  /** How often it was eaten, shown in place of the portion and its calories. */
  times?: number;
  onPress?: () => void;
}

export const EntryRow = ({entry, right, times, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  return (
    <ListRow title={entry.name} description={times === undefined ? texts.portionOf(entry) : undefined}
      value={times === undefined ? texts.kcal(entry.nutrients.energyKcal ?? 0) : t('diary.statistics.times', {count: times})}
      left={<FoodThumbnail recipeId={entry.recipeId} picture={entry.picture} />} right={right} onPress={onPress} />
  );
};
