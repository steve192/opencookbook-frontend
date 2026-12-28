import React, {useEffect, useEffectEvent} from 'react';
import {Image, StyleSheet, useWindowDimensions} from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import {PageRect} from '../../helper/measureView';
import {FlightLayer} from '../FlightLayer';
import {DIARY_PICTURES} from './diaryPictures';

const RISING_MILLIS = 450;
const HEAD_SHAKE_MILLIS = 110;
const HEAD_SHAKES = 5;
const LEAVES_AFTER = RISING_MILLIS + HEAD_SHAKE_MILLIS * (HEAD_SHAKES + 1);
const LEAVING_MILLIS = 900;

/** Drawn large and shown smaller, so it stays sharp up close. */
const SIZE = 300;
const NEAR_SCALE = 1.8;

interface Props {
  from: PageRect;
  onGone: () => void;
}

// Rises out of the ring, shakes its head and flies at the reader until it is gone.
export const SadFace = ({from, onGone}: Props) => {
  const window = useWindowDimensions();
  const rising = useSharedValue(0);
  const shaking = useSharedValue(0);
  const leaving = useSharedValue(0);
  const start = {x: from.x + from.width / 2, y: from.y + from.height / 2, scale: Math.min(from.width, from.height) / SIZE};
  const end = {x: window.width / 2, y: window.height / 2};

  const leave = useEffectEvent(onGone);

  useEffect(() => {
    rising.set(withSpring(1, {duration: RISING_MILLIS * 1.5, dampingRatio: 0.55}));
    shaking.set(withDelay(RISING_MILLIS, withSequence(
        withRepeat(withTiming(1, {duration: HEAD_SHAKE_MILLIS}), HEAD_SHAKES, true),
        withTiming(0, {duration: HEAD_SHAKE_MILLIS}),
    )));
    leaving.set(withDelay(LEAVES_AFTER, withTiming(1, {duration: LEAVING_MILLIS, easing: Easing.in(Easing.quad)})));
    const timer = setTimeout(() => leave(), LEAVES_AFTER + LEAVING_MILLIS);
    return () => clearTimeout(timer);
  }, [rising, shaking, leaving]);

  const moving = useAnimatedStyle(() => {
    const left = leaving.get();
    return {
      opacity: Math.min(1, rising.get() * 2) * interpolate(left, [0.35, 1], [1, 0], 'clamp'),
      transform: [
        {translateX: (end.x - start.x) * left + Math.sin(shaking.get() * Math.PI * 2) * 6},
        {translateY: (end.y - start.y) * left},
        {scale: interpolate(left, [0, 1], [start.scale * 1.15 * rising.get(), NEAR_SCALE])},
        {rotate: `${(shaking.get() - 0.5) * (shaking.get() > 0 ? 16 : 0)}deg`},
      ],
    };
  });

  return (
    <FlightLayer>
      <Animated.View style={[styles.face, {left: start.x - SIZE / 2, top: start.y - SIZE / 2}, moving]}>
        <Image source={DIARY_PICTURES.disappointed_face} style={styles.face} />
      </Animated.View>
    </FlightLayer>
  );
};

const styles = StyleSheet.create({
  face: {position: 'absolute', width: SIZE, height: SIZE},
});
