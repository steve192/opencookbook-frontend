import {skipToken} from '@reduxjs/toolkit/query';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useGetDishQuery} from '../../api/endpoints/diary';
import {Cooking} from '../../api/types/diaryCooking';
import {needsWeight} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {DishWeight} from '../diary/DishWeight';
import {DishWeightRow} from '../diary/DishWeightRow';
import {EvaporationPicture} from './EvaporationPicture';

const DishWeightDialog = withPortal(DishWeight);

interface Props {
  dish: Cooking;
  /** Whether somebody sees it, as only then it moves and knows the weight. */
  shown: boolean;
}

// Offers to weigh what was cooked, and says why. Without that its weight is estimated.
export const WeighDish = ({dish: cooking, shown}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const [weighing, setWeighing] = useState(false);
  const ref = {dishId: cooking.id};
  const {currentData} = useGetDishQuery(shown ? ref : skipToken);
  const dish = currentData && {...currentData, title: texts.dishName(cooking)};
  const close = () => setWeighing(false);
  if (!shown || (dish && !dish.pots.some(needsWeight))) {
    return null;
  }
  return (
    <View testID='weigh-card' style={[styles.card, {backgroundColor: colors.groupedCard}]}>
      <Text variant="titleMedium" style={styles.title}>
        {t('diary.weigh.title')} <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t('diary.weigh.optional')}</Text>
      </Text>
      <EvaporationPicture />
      <Text variant="titleSmall" style={[styles.still, {color: colors.primaryText}]}>
        {t('diary.weigh.sameCalories', {energy: texts.kcal(cooking.nutrients.energyKcal ?? 0)})}
      </Text>
      <Text variant="bodyMedium">{t('diary.weigh.why')}</Text>
      {dish && <DishWeightRow prominent dish={dish} onWeigh={() => setWeighing(true)} />}
      {dish && weighing && <DishWeightDialog dishRef={ref} dish={dish} onSaved={close} onDismiss={close} />}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {borderRadius: 16, padding: 14, gap: 10},
  title: {fontWeight: 'bold'},
  still: {textAlign: 'center'},
});
