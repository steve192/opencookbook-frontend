import React, {useEffect, useEffectEvent} from 'react';
import {StyleSheet, useWindowDimensions} from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import {DiaryEntry} from '../../api/types/diary';
import {PageRect} from '../../helper/measureView';
import {VibrationUtils} from '../../helper/VibrationUtil';
import {EntryPicture} from './EntryPicture';

const COMING_MILLIS = 380;
const STAGGER_MILLIS = 230;
const HOVERING_MILLIS = 420;
const FLYING_MILLIS = 620;

const LARGE = 190;
const LARGE_AMONG_OTHERS = 140;
/** As if held right in front of the face. */
const NEAR_SCALE = 3;
/** The part of the flight after which it is over the ring and sinks into it. */
const OVER_RING = 0.78;
/** To the right, as the ring is on the left. */
const CURVE = 50;

interface Props {
  entry: DiaryEntry;
  /** Its turn among those that fly together. */
  turn: number;
  turns: number;
  to: PageRect;
  onLanded: () => void;
}

// Comes from where the reader is, hovers for a moment and flies in a curve onto the ring, taking its size, to sink in.
export const FlyingEntry = ({entry, turn, turns, to, onLanded}: Props) => {
  const window = useWindowDimensions();
  const coming = useSharedValue(0);
  const flying = useSharedValue(0);

  const size = turns === 1 ? LARGE : LARGE_AMONG_OTHERS;
  const offCentre = turn - (turns - 1) / 2;
  const side = offCentre < 0 ? -1 : 1;
  const spread = turns === 1 ? 0 : Math.min(size * 0.7, (Math.min(window.width, 560) - size - 16) / (turns - 1));
  const hover = {x: window.width / 2 + offCentre * spread, y: window.height * 0.56 + (turn % 2) * size * 0.35};
  const ring = {x: to.x + to.width / 2, y: to.y + to.height / 2, scale: Math.min(to.width, to.height) / size};
  const tilt = offCentre * 7;

  const land = useEffectEvent(() => {
    VibrationUtils.thud();
    onLanded();
  });

  useEffect(() => {
    const comes = turn * STAGGER_MILLIS;
    const leaves = comes + COMING_MILLIS + HOVERING_MILLIS;
    coming.set(withDelay(comes, withSpring(1, {duration: COMING_MILLIS * 1.6, dampingRatio: 0.65})));
    flying.set(withDelay(leaves, withTiming(1, {duration: FLYING_MILLIS, easing: Easing.bezier(0.5, 0, 0.75, 0.6)})));
    const timers = [
      setTimeout(VibrationUtils.tap, comes + COMING_MILLIS / 2),
      setTimeout(() => land(), leaves + FLYING_MILLIS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [turn, coming, flying]);

  const moving = useAnimatedStyle(() => {
    const near = coming.get();
    const flown = flying.get();
    const way = Math.min(1, flown / OVER_RING);
    const curve = Math.sin(way * Math.PI) * CURVE;
    return {
      opacity: Math.min(1, Math.max(0, near) * 1.4) * interpolate(flown, [0.9, 1], [1, 0], 'clamp'),
      transform: [
        {translateX: (ring.x - hover.x) * way + curve},
        {translateY: (ring.y - hover.y) * way},
        {scale: interpolate(near, [0, 1], [NEAR_SCALE, 1]) * interpolate(flown, [0, OVER_RING, 1], [1, ring.scale, ring.scale * 0.2])},
        {rotate: `${tilt * (1 - way) + way * side * 360}deg`},
      ],
    };
  });

  return (
    <Animated.View style={[styles.entry, {left: hover.x - size / 2, top: hover.y - size / 2}, moving]}>
      <EntryPicture entry={entry} size={size} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  entry: {position: 'absolute'},
});
