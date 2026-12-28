import React, {Ref, useEffect} from 'react';
import {StyleSheet, View, ViewInstance} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming} from 'react-native-reanimated';
import {Sparkles} from './Sparkles';

/** As many bursts as can be seen at a time when things land in a row. */
const BURSTS = 4;

interface Props {
  /** The view things fly to. */
  ref: Ref<ViewInstance>;
  /** How many landed so far. */
  landings: number;
  /** Across what sparkles, for something round. */
  size?: number;
  /** How much larger it gets for a moment. */
  swell?: number;
  sparkling?: boolean;
  children: React.ReactNode;
}

// Swells and sparkles with everything that lands on it.
export const LandingSpot = ({ref, landings, size = 80, swell = 1.03, sparkling = true, children}: Props) => {
  const swelling = useSharedValue(1);
  useEffect(() => {
    if (landings > 0) {
      swelling.set(withSequence(withTiming(swell, {duration: 90}), withSpring(1, {duration: 600, dampingRatio: 0.4})));
    }
  }, [landings, swell, swelling]);
  const swollen = useAnimatedStyle(() => ({transform: [{scale: swelling.get()}]}));
  const bursts = Array.from({length: Math.min(landings, BURSTS)}, (_, back) => landings - back);
  return (
    <View ref={ref} collapsable={false} style={styles.spot}>
      <Animated.View style={swollen}>{children}</Animated.View>
      {sparkling && bursts.map((burst) => <Sparkles key={burst} size={size} />)}
    </View>
  );
};

const styles = StyleSheet.create({
  // Above its neighbours, which would cover the sparkles.
  spot: {zIndex: 1},
});
