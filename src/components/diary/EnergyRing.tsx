import {useIsFocused} from '@react-navigation/native';
import React, {RefObject, useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, ViewInstance} from 'react-native';
import {Text} from 'react-native-paper';
import {useReducedMotion} from 'react-native-reanimated';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {measureView, PageRect} from '../../helper/measureView';
import {useCountedNumber} from '../../helper/useCountedNumber';
import {useAppTheme} from '../../styles/CentralStyles';
import {LandingSpot} from './LandingSpot';
import {ProgressRing} from './ProgressRing';
import {SadFace} from './SadFace';

const SIZE = 120;
/** Until the ring turned red and stopped shaking. */
const SHAKING_MILLIS = 700;

interface Props {
  ref: RefObject<ViewInstance | null>;
  eaten: number;
  target: number;
  landings: number;
  /** More is on its way. */
  arriving: boolean;
}

// Where the sad face starts, once each time the target is passed and everything has landed.
const useSadFace = (over: boolean, arriving: boolean, ring: RefObject<ViewInstance | null>) => {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const wasOver = useRef(over);
  const [from, setFrom] = useState<PageRect>();
  if (!focused && from) {
    setFrom(undefined);
  }
  useEffect(() => {
    if (arriving || !focused) {
      return;
    }
    const passed = over && !wasOver.current;
    if (!passed || still) {
      wasOver.current = over;
      return;
    }
    const timer = setTimeout(() => {
      wasOver.current = true;
      void measureView(ring.current).then(setFrom);
    }, SHAKING_MILLIS);
    return () => clearTimeout(timer);
  }, [over, arriving, focused, still, ring]);
  return {from, gone: () => setFrom(undefined)};
};

// Alone, as counting draws it anew with every frame.
const CountedCalories = ({left}: {left: number}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const shown = useCountedNumber(left);
  return (
    <>
      <Text variant="headlineSmall" style={styles.left}>{texts.number(Math.abs(shown))}</Text>
      <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t(shown < 0 ? 'diary.day.over' : 'diary.day.left')}</Text>
    </>
  );
};

// What is left of the day's calories, or how far they are passed.
export const EnergyRing = ({ref, eaten, target, landings, arriving}: Props) => {
  const left = Math.round(target) - Math.round(eaten);
  const over = left < 0;
  const sadFace = useSadFace(over, arriving, ref);
  return (
    <LandingSpot ref={ref} landings={landings} size={SIZE} swell={1.12} sparkling={!over}>
      <ProgressRing progress={eaten / target} over={over} size={SIZE}>
        <CountedCalories left={left} />
      </ProgressRing>
      {sadFace.from && <SadFace from={sadFace.from} onGone={sadFace.gone} />}
    </LandingSpot>
  );
};

const styles = StyleSheet.create({
  left: {fontWeight: 'bold'},
});
