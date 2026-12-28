import React, {Ref, useEffect, useRef, useState} from 'react';
import {StyleSheet, View, ViewInstance} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming} from 'react-native-reanimated';
import {Sparkles} from './Sparkles';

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
  const celebrated = useRef(landings);
  const [bursts, setBursts] = useState<number[]>([]);
  useEffect(() => {
    if (landings === celebrated.current) {
      return;
    }
    celebrated.current = landings;
    swelling.set(withSequence(withTiming(swell, {duration: 90}), withSpring(1, {duration: 600, dampingRatio: 0.4})));
    if (sparkling) {
      setBursts((going) => [...going, landings]);
    }
  }, [landings, sparkling, swell, swelling]);
  const burstDone = (burst: number) => setBursts((going) => going.filter((each) => each !== burst));
  const swollen = useAnimatedStyle(() => ({transform: [{scale: swelling.get()}]}));
  return (
    <View ref={ref} collapsable={false} style={styles.spot}>
      <Animated.View style={swollen}>{children}</Animated.View>
      {bursts.map((burst) => <Sparkles key={burst} size={size} onDone={() => burstDone(burst)} />)}
    </View>
  );
};

const styles = StyleSheet.create({
  // Above its neighbours, which would cover the sparkles.
  spot: {zIndex: 1},
});
