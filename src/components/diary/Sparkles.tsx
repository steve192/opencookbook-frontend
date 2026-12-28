import React, {useEffect, useEffectEvent} from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon} from 'react-native-paper';
import Animated, {Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import {useAppTheme} from '../../styles/CentralStyles';

const BURST_MILLIS = 1100;
const SPARKS = 20;
/** Turned by it, sparks never line up, however many there are. */
const GOLDEN_ANGLE = 2.39996;

interface SparkProps {
  burst: SharedValue<number>;
  number: number;
  /** Where they start, from the middle. */
  radius: number;
}

const Spark = ({burst, number, radius}: SparkProps) => {
  const {colors, dark} = useAppTheme();
  const angle = number * GOLDEN_ANGLE;
  const reach = 24 + (number * 17) % 60;
  const size = 14 + (number * 7) % 17;
  const shades = dark ? [colors.tertiary, colors.primary, colors.primaryText] : [colors.accent, colors.primary, colors.inversePrimary];
  const color = shades[number % shades.length];
  const flying = useAnimatedStyle(() => {
    const done = burst.get();
    const distance = radius + reach * (1 - (1 - done) ** 3);
    return {
      opacity: done === 0 ? 0 : Math.min(1, (1 - done) * 2.5),
      transform: [
        {translateX: Math.cos(angle) * distance},
        // They fall a little on the way out.
        {translateY: Math.sin(angle) * distance + 22 * done * done},
        {rotate: `${done * 200}deg`},
        {scale: 0.3 + 0.8 * Math.sin((0.15 + done * 0.8) * Math.PI)},
      ],
    };
  });
  return (
    <Animated.View style={[styles.spark, {width: size, height: size, margin: -size / 2}, flying]}>
      <Icon source="star-four-points" size={size} color={color} />
    </Animated.View>
  );
};

interface Props {
  /** Across what they burst out of. */
  size: number;
  onDone: () => void;
}

// One burst of sparks and a wave, once, when it is mounted.
export const Sparkles = ({size, onDone}: Props) => {
  const {colors} = useAppTheme();
  const burst = useSharedValue(0);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    burst.set(withTiming(1, {duration: BURST_MILLIS, easing: Easing.linear}));
    const timer = setTimeout(() => done(), BURST_MILLIS);
    return () => clearTimeout(timer);
  }, [burst]);
  const wave = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - burst.get()) ** 2,
    transform: [{scale: 1 + 0.6 * (1 - (1 - burst.get()) ** 3)}],
  }));
  return (
    <View style={[StyleSheet.absoluteFill, styles.burst]}>
      <Animated.View style={[styles.wave, {width: size, height: size, borderRadius: size / 2, borderColor: colors.primary}, wave]} />
      {Array.from({length: SPARKS}, (_, number) => <Spark key={number} burst={burst} number={number} radius={size / 2 - 6} />)}
    </View>
  );
};

const styles = StyleSheet.create({
  burst: {pointerEvents: 'none', alignItems: 'center', justifyContent: 'center'},
  wave: {position: 'absolute', borderWidth: 5},
  spark: {position: 'absolute', left: '50%', top: '50%'},
});
