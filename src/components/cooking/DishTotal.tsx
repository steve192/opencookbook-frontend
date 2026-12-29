import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {CookedDish} from '../../api/types/diaryCooking';
import {notCounted, scanSuggestions} from '../../helper/diary/cooking';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useAppTheme} from '../../styles/CentralStyles';

// What everything in a dish comes to, and what would make that more exact.
export const DishTotal = ({dish}: {dish: CookedDish}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const toScan = scanSuggestions(dish);
  const missing = notCounted(dish);
  return (
    <View style={[styles.box, {backgroundColor: colors.elevation.level2}]}>
      <View style={styles.sum}>
        <Text variant="titleMedium" style={styles.label}>{t('diary.cooking.total')}</Text>
        <Text variant="titleLarge" testID='dish-energy' style={styles.energy}>{texts.kcal(dish.nutrients.energyKcal ?? 0)}</Text>
      </View>
      {toScan.length > 0 &&
        <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>
          {t('diary.cooking.worthScanning', {names: toScan.join(', ')})}
        </Text>}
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
