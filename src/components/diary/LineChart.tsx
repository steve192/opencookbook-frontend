import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import Svg, {Circle, Line, Polyline} from 'react-native-svg';
import {useAppTheme} from '../../styles/CentralStyles';
import {Bar} from './BarChart';

interface Props {
  points: Bar[];
  /** Drawn across as a dashed line. */
  reference?: number;
  chosen?: string;
  onChoose: (key: string) => void;
}

const HEIGHT = 160;
const MARGIN = 10;

// How something changes over a year. The line breaks where nothing is known.
export const LineChart = ({points, reference, chosen, onChoose}: Props) => {
  const {colors} = useAppTheme();
  const [width, setWidth] = useState(0);
  const values = points.flatMap(({value}) => value ?? []);
  const all = reference === undefined ? values : [...values, reference];
  // From zero, so a small change does not look like a large one.
  const highest = Math.max(...all, 1) * 1.1;
  const x = (index: number) => width * (index + 0.5) / points.length;
  const y = (value: number) => HEIGHT - MARGIN - (HEIGHT - 2 * MARGIN) * value / highest;

  const stretches = points.reduce<string[][]>((found, {value}, index) => {
    if (value === null) {
      return [...found, []];
    }
    return [...found.slice(0, -1), [...found.at(-1)!, `${x(index)},${y(value)}`]];
  }, [[]]);

  return (
    <View onLayout={({nativeEvent}) => setWidth(nativeEvent.layout.width)}>
      <Svg width={width} height={HEIGHT}>
        <Line x1={0} x2={width} y1={y(0)} y2={y(0)} stroke={colors.outlineVariant} strokeWidth={1} />
        {reference !== undefined &&
          <Line x1={0} x2={width} y1={y(reference)} y2={y(reference)} stroke={colors.onSurfaceVariant} strokeWidth={1} strokeDasharray="4 4" />}
        {stretches.filter((stretch) => stretch.length > 1).map((stretch) => (
          <Polyline key={stretch[0]} points={stretch.join(' ')} fill="none" stroke={colors.primary} strokeWidth={2} strokeLinejoin="round" />
        ))}
        {points.map(({key, value}, index) => value !== null &&
          <Circle key={key} cx={x(index)} cy={y(value)} r={key === chosen ? 6 : 4} fill={colors.primary} />)}
      </Svg>
      <View style={styles.targets}>
        {points.map(({key, value, description}) => (
          <Pressable key={key} style={styles.slot} disabled={value === null} accessibilityRole="button" accessibilityLabel={description}
            accessibilityState={{selected: key === chosen}} onPress={() => onChoose(key)} />
        ))}
      </View>
      <View style={styles.labels}>
        {points.map(({key, label}) => (
          <Text key={key} variant="labelSmall" style={[styles.slot, styles.label, {color: colors.onSurfaceVariant}]}>{label}</Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  targets: {position: 'absolute', top: 0, left: 0, right: 0, height: HEIGHT, flexDirection: 'row'},
  slot: {flex: 1},
  labels: {flexDirection: 'row', height: 20, paddingTop: 4},
  label: {textAlign: 'center'},
});
