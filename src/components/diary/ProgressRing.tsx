import React from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  /** From 0 to 1; more shows a full ring. */
  progress: number;
  size: number;
  children: React.ReactNode;
}

const STROKE_SHARE = 0.09;

export const ProgressRing = ({progress, size, children}: Props) => {
  const {colors} = useAppTheme();
  const strokeWidth = size * STROKE_SHARE;
  const radius = (size - strokeWidth) / 2;
  const length = 2 * Math.PI * radius;
  const shown = Math.min(1, Math.max(0, progress));
  const circle = {cx: size / 2, cy: size / 2, r: radius, strokeWidth, fill: 'none'};
  return (
    <View style={[styles.ring, {width: size, height: size}]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle {...circle} stroke={colors.surfaceVariant} />
        {/* From the top, clockwise. A round cap would show a dot at 0. */}
        {shown > 0 &&
          <Circle {...circle} stroke={colors.primary} strokeLinecap="round" strokeDasharray={[length * shown, length]}
            transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </Svg>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  ring: {alignItems: 'center', justifyContent: 'center'},
});
