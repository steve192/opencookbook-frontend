import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text, TextInput} from 'react-native-paper';
import Animated, {useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming} from 'react-native-reanimated';
import {useAppTheme} from '../../styles/CentralStyles';

const PULSE_MILLIS = 800;

const Pulse = () => {
  const {colors} = useAppTheme();
  const still = useReducedMotion();
  const strength = useSharedValue(1);
  useEffect(() => {
    if (!still) {
      strength.set(withRepeat(withTiming(0.35, {duration: PULSE_MILLIS}), -1, true));
    }
  }, [still, strength]);
  const pulsing = useAnimatedStyle(() => ({opacity: strength.get()}));
  return <Animated.View style={[styles.pulse, {backgroundColor: colors.outlineVariant}, pulsing]} />;
};

interface Props {
  testID: string;
  label: string;
  unit: string;
  /** As typed. */
  value: string;
  onChange: (text: string) => void;
  /** Whether it is part of the value above. */
  part?: boolean;
  /** Whether its value may still arrive from a photo. */
  waiting: boolean;
}

// One value of a nutrition table.
export const LabelValueField = ({testID, label, unit, value, onChange, part, waiting}: Props) => {
  const {colors} = useAppTheme();
  return (
    <View style={[styles.row, {borderBottomColor: colors.outlineVariant}]}>
      <Text variant="bodyMedium" style={[styles.label, part && styles.part]}>{label}</Text>
      <View style={styles.field}>
        <TextInput testID={testID} dense mode="outlined" accessibilityLabel={label} aria-busy={waiting}
          keyboardType="decimal-pad" selectTextOnFocus value={value} onChangeText={onChange} />
        {waiting && <View style={styles.waiting}><Pulse /></View>}
      </View>
      <Text variant="bodyMedium" style={styles.unit}>{unit}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth},
  label: {flex: 1},
  part: {paddingLeft: 16},
  field: {width: 100},
  waiting: {...StyleSheet.absoluteFill, justifyContent: 'center', paddingHorizontal: 14, pointerEvents: 'none'},
  pulse: {height: 12, borderRadius: 6},
  unit: {width: 32},
});
