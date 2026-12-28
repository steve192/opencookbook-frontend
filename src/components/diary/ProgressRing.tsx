import React, {useEffect, useRef} from 'react';
import {StyleSheet} from 'react-native';
import Animated, {useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming} from 'react-native-reanimated';
import Svg, {Circle} from 'react-native-svg';
import {VibrationUtils} from '../../helper/VibrationUtil';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  /** From 0 to 1; more shows a full ring. */
  progress: number;
  /** Red, with a shake the moment it happens. */
  over?: boolean;
  size: number;
  children: React.ReactNode;
}

const STROKE_SHARE = 0.09;

const FILLING_MILLIS = 700;
const SWING_MILLIS = 60;
const SWING_WIDTH = 7;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const ProgressRing = ({progress, over = false, size, children}: Props) => {
  const {colors} = useAppTheme();
  const strokeWidth = size * STROKE_SHARE;
  const radius = (size - strokeWidth) / 2;
  const length = 2 * Math.PI * radius;
  const shown = Math.min(1, Math.max(0, progress));
  const filled = useSharedValue(shown);
  const swing = useSharedValue(0);
  const wasOver = useRef(over);

  useEffect(() => filled.set(withTiming(shown, {duration: FILLING_MILLIS})), [filled, shown]);

  useEffect(() => {
    if (over && !wasOver.current) {
      VibrationUtils.warn();
      swing.set(withSequence(
          withTiming(-SWING_WIDTH, {duration: SWING_MILLIS}),
          withRepeat(withTiming(SWING_WIDTH, {duration: SWING_MILLIS * 2}), 5, true),
          withTiming(0, {duration: SWING_MILLIS}),
      ));
    }
    wasOver.current = over;
  }, [over, swing]);

  // A round cap would show a dot at 0.
  const arc = useAnimatedProps(() => ({strokeDashoffset: length * (1 - filled.get()), strokeOpacity: filled.get() > 0 ? 1 : 0}));
  const swinging = useAnimatedStyle(() => ({transform: [{translateX: swing.get()}]}));
  const circle = {cx: size / 2, cy: size / 2, r: radius, strokeWidth, fill: 'none'};
  return (
    <Animated.View style={[styles.ring, {width: size, height: size}, swinging]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle {...circle} stroke={colors.surfaceVariant} />
        {/* From the top, clockwise. */}
        <AnimatedCircle {...circle} animatedProps={arc} stroke={over ? colors.destructive : colors.primary} strokeLinecap="round"
          strokeDasharray={[length, length]} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  ring: {alignItems: 'center', justifyContent: 'center'},
});
