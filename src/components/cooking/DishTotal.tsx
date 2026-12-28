import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Cooking} from '../../api/types/diaryCooking';
import {sourcesOf} from '../../helper/diary/cooking';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useAppTheme} from '../../styles/CentralStyles';

// What everything in a dish comes to, and how well that is known.
export const DishTotal = ({dish}: {dish: Cooking}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {products, averages, missing} = sourcesOf(dish);
  const madeOf = [
    ...(products > 0 ? [t('diary.cooking.products', {count: products})] : []),
    ...(averages > 0 ? [t('diary.cooking.averages', {count: averages})] : []),
  ].join(', ');
  return (
    <View style={[styles.box, {backgroundColor: colors.elevation.level2}]}>
      <View style={styles.sum}>
        <Text variant="titleMedium" style={styles.label}>{t('diary.cooking.total')}</Text>
        <Text variant="titleLarge" testID='dish-energy' style={styles.energy}>{texts.kcal(dish.nutrients.energyKcal ?? 0)}</Text>
      </View>
      {madeOf !== '' && <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{madeOf}</Text>}
      {missing.length > 0 &&
        <View style={styles.missing}>
          <Icon source="alert-circle-outline" size={14} color={colors.tertiary} />
          <Text variant="bodySmall" style={[styles.missingText, {color: colors.tertiary}]}>
            {t('diary.cooking.notCounted', {names: missing.join(', ')})}
          </Text>
        </View>}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {borderRadius: 16, padding: 14, gap: 4},
  sum: {flexDirection: 'row', alignItems: 'baseline', gap: 12},
  label: {flex: 1},
  energy: {fontWeight: 'bold'},
  missing: {flexDirection: 'row', alignItems: 'center', gap: 4},
  missingText: {flexShrink: 1},
});
