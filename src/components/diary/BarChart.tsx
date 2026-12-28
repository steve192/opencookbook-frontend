import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useAppTheme} from '../../styles/CentralStyles';

export interface Bar {
  key: string;
  value: number | null;
  /** Below it; left out where there are too many bars for one each. */
  label?: string;
  /** What a screen reader says. */
  description: string;
}

interface Props {
  bars: Bar[];
  /** Drawn across as a dashed line. */
  reference?: number;
  /** Writes each value above its bar. */
  format?: (value: number) => string;
  chosen?: string;
  onChoose: (key: string) => void;
}

const HEIGHT = 160;

/** Room above the highest bar for its value. */
const HEADROOM = 1.15;

export const BarChart = ({bars, reference = 0, format, chosen, onChoose}: Props) => {
  const {colors} = useAppTheme();
  const highest = Math.max(reference, ...bars.map(({value}) => value ?? 0), 1) * HEADROOM;
  return (
    <View>
      <View style={[styles.plot, {borderBottomColor: colors.outlineVariant}]}>
        {reference > 0 &&
          <View style={[styles.reference, {bottom: HEIGHT * reference / highest, borderColor: colors.onSurfaceVariant}]} />}
        {bars.map(({key, value, description}) => (
          <Pressable key={key} style={styles.slot} disabled={value === null} accessibilityRole="button" accessibilityLabel={description}
            accessibilityState={{selected: key === chosen}} onPress={() => onChoose(key)}>
            {value !== null &&
              <>
                {format && <Text variant="labelSmall" style={[styles.value, {backgroundColor: colors.groupedCard}]}>{format(value)}</Text>}
                <View style={[styles.bar, {height: HEIGHT * value / highest,
                  backgroundColor: chosen === undefined || chosen === key ? colors.primary : colors.surfaceDisabled}]} />
              </>}
          </Pressable>
        ))}
      </View>
      <View style={styles.labels}>
        {bars.map(({key, label}) => (
          <View key={key} style={styles.slot}>
            <Text variant="labelSmall" style={[styles.label, {color: colors.onSurfaceVariant}]}>{label ?? ''}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  plot: {flexDirection: 'row', alignItems: 'flex-end', height: HEIGHT, borderBottomWidth: 1},
  slot: {flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%'},
  // At least a hint of it, for a day with very little.
  bar: {width: '64%', maxWidth: 40, minHeight: 2, borderTopLeftRadius: 4, borderTopRightRadius: 4},
  value: {marginBottom: 2},
  reference: {position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', pointerEvents: 'none'},
  labels: {flexDirection: 'row', height: 20, paddingTop: 4},
  // Wider than a narrow bar, which would break it.
  label: {width: 40, textAlign: 'center'},
});
