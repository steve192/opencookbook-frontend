import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Nutrients} from '../../api/types/nutrition';
import {MACROS} from '../../helper/diary/macros';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatNutrient} from '../../helper/nutrition';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  /** Undefined while it can't be told. */
  nutrients: Nutrients | undefined;
  /** What the portion comes to in other words. */
  note?: string;
}

// What a portion adds up to, above the button that adds it.
export const EnergyLine = ({nutrients, note}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const energy = nutrients?.energyKcal;
  return (
    <View style={[styles.line, {backgroundColor: colors.elevation.level2}]}>
      <View>
        <Text variant="headlineSmall" testID='diary-portion-energy' style={styles.energy}>
          {energy == null ? '–' : texts.number(energy)} <Text variant="bodyMedium">kcal</Text>
        </Text>
        {note && <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{note}</Text>}
      </View>
      <View style={styles.macros}>
        {MACROS.map(({key, label}) => (
          <View key={key}>
            <Text variant="bodyMedium">{formatNutrient(nutrients?.[key] ?? null, 'g', texts.locale)}</Text>
            <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t(label)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  line: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 14,
    borderRadius: 16},
  energy: {fontWeight: 'bold'},
  macros: {flexDirection: 'row', gap: 16},
});
