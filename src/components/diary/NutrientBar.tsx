import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import Animated, {useReducedMotion} from 'react-native-reanimated';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  /** Left out, like the value, where something around it says it. */
  label?: string;
  value?: string;
  /** From 0 to 1; more fills the bar. */
  progress: number;
  /** Where along the bar a reference lies, from 0 to 1. */
  markAt?: number;
}

export const NutrientBar = ({label, value, progress, markAt}: Props) => {
  const {colors} = useAppTheme();
  const still = useReducedMotion();
  return (
    <View style={styles.nutrient}>
      {value !== undefined &&
        <View style={styles.texts}>
          {label && <Text variant="bodySmall">{label}</Text>}
          <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{value}</Text>
        </View>}
      <View style={[styles.track, {backgroundColor: colors.surfaceVariant}]}>
        <Animated.View style={[styles.bar, {
          backgroundColor: colors.primary,
          width: `${Math.min(1, Math.max(0, progress)) * 100}%`,
          transitionProperty: 'width',
          transitionDuration: still ? 0 : 700,
        }]} />
        {markAt !== undefined &&
          <View style={[styles.mark, {backgroundColor: colors.onSurface, left: `${markAt * 100}%`}]} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  nutrient: {gap: 4},
  texts: {flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  track: {height: 6, borderRadius: 3},
  bar: {height: 6, borderRadius: 3},
  mark: {position: 'absolute', top: -3, width: 2, height: 12, marginLeft: -1},
});
