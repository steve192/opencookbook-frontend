import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import Svg, {Path} from 'react-native-svg';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useCountedNumber} from '../../helper/useCountedNumber';
import {useAppTheme} from '../../styles/CentralStyles';

/** An example, in grams. */
const BEFORE = 1900;
const AFTER = 1450;

const FULL_MILLIS = 900;
const SIMMERING_MILLIS = 2600;
const ROUND_MILLIS = 6500;
const STEAM_MILLIS = 1300;

const POT_HEIGHT = 44;
const FOOD_COLOR = '#f2a33a';
const STEAM_COLOR = '#8fb0c4';

const Steam = () => {
  const risen = useSharedValue(0);
  useEffect(() => risen.set(withRepeat(withTiming(1, {duration: STEAM_MILLIS, easing: Easing.inOut(Easing.quad)}), -1, true)), [risen]);
  const rising = useAnimatedStyle(() => ({opacity: 0.4 + 0.6 * risen.get(), transform: [{translateY: 3 - 6 * risen.get()}]}));
  return (
    <Animated.View style={rising}>
      <Svg width={54} height={34} viewBox="0 0 54 34">
        {[8, 27, 46].map((x) => (
          <Path key={x} d={`M${x} 2 q-6 7 0 14 t0 14`} stroke={STEAM_COLOR} strokeWidth={3} strokeLinecap="round" fill="none" />
        ))}
      </Svg>
    </Animated.View>
  );
};

interface PotProps {
  grams: number;
  caption: string;
  steaming?: boolean;
}

const PotOnScale = ({grams, caption, steaming}: PotProps) => {
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const wall = {backgroundColor: colors.onSurfaceVariant};
  return (
    <View style={styles.scale}>
      <View style={styles.steam}>{steaming && <Steam />}</View>
      <View style={styles.potRow}>
        <View style={[styles.handle, wall]} />
        <View style={[styles.pot, wall]}>
          <View style={[styles.food, {height: (POT_HEIGHT - 8) * grams / BEFORE}]} />
        </View>
        <View style={[styles.handle, wall]} />
      </View>
      <View style={[styles.display, {backgroundColor: colors.surfaceVariant}]}>
        <Text variant="labelLarge">{texts.grams(grams)}</Text>
      </View>
      <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{caption}</Text>
    </View>
  );
};

const SimmeringPot = ({caption}: {caption: string}) => {
  const [weight, setWeight] = useState(BEFORE);
  const shown = useCountedNumber(weight, SIMMERING_MILLIS);
  useEffect(() => {
    const timer = setTimeout(() => setWeight(AFTER), FULL_MILLIS);
    return () => clearTimeout(timer);
  }, []);
  return <PotOnScale steaming grams={shown} caption={caption} />;
};

// A pot that gets lighter while it simmers.
export const EvaporationPicture = () => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const still = useReducedMotion();
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (still) {
      return;
    }
    const timer = setInterval(() => setRound((last) => last + 1), ROUND_MILLIS);
    return () => clearInterval(timer);
  }, [still]);
  return (
    <View testID='evaporation' aria-hidden style={styles.picture}>
      <PotOnScale grams={BEFORE} caption={t('diary.weigh.before')} />
      <Icon source="arrow-right-thick" size={28} color={colors.primary} />
      {still ? <PotOnScale steaming grams={AFTER} caption={t('diary.weigh.after')} /> :
        <SimmeringPot key={round} caption={t('diary.weigh.after')} />}
    </View>
  );
};

const styles = StyleSheet.create({
  picture: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20},
  scale: {alignItems: 'center', gap: 4},
  steam: {height: 36, justifyContent: 'flex-end'},
  potRow: {flexDirection: 'row', alignItems: 'flex-start'},
  handle: {width: 9, height: 7, marginTop: 8, borderRadius: 2},
  pot: {width: 78, height: POT_HEIGHT, borderRadius: 9, padding: 4, justifyContent: 'flex-end'},
  food: {borderRadius: 5, backgroundColor: FOOD_COLOR},
  display: {width: 92, alignItems: 'center', borderRadius: 6, paddingVertical: 5},
});
