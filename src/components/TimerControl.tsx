import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, Text} from 'react-native-paper';
import {OfferedTimer, secondsRemaining} from '../helper/cookingTimers';
import {formatCountdown} from '../helper/recipeDuration';
import {useTimerActions} from '../helper/useTimerActions';
import {useAppSelector} from '../redux/hooks';
import {useAppTheme} from '../styles/CentralStyles';

// A timer for one duration, such as one a step mentions. Nothing about cooking is reached for
// more often, and until now the app made you leave it to use another one.
export const TimerControl = (props: OfferedTimer) => {
  const theme = useAppTheme();
  const {t} = useTranslation('translation');
  const {start, stop} = useTimerActions();
  const timer = useAppSelector((state) => state.timers.timers[props.timerKey]);

  // Only to redraw the countdown; what it counts down to is held in the store, so the
  // number shown is worked out from the clock and cannot drift or be lost.
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timer) {
      return;
    }
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [timer]);

  const running = timer !== undefined;
  const remaining = timer ? secondsRemaining(timer, now) : props.duration.seconds;

  return (
    <View style={[styles.timer, {borderColor: running ? theme.colors.primary : theme.colors.outlineVariant}]}>
      <Icon source="timer-outline" size={18} color={running ? theme.colors.primaryText : theme.colors.onSurfaceVariant} />
      <Text
        variant="titleSmall"
        style={[styles.remaining, {color: running ? theme.colors.primaryText : theme.colors.onSurface}]}>
        {running ? formatCountdown(remaining) : props.duration.label}
      </Text>
      <Button compact textColor={theme.colors.primaryText} onPress={() => running ? stop(props.timerKey) : start(props)}>
        {running ? t('screens.guidedCooking.stopTimer') : t('screens.guidedCooking.startTimer')}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
  },
  remaining: {
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
});
