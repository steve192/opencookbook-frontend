import {useTranslation} from 'react-i18next';
import {Platform} from 'react-native';
import {shownLanguage} from '../i18n/languages';
import {timerStarted, timerStopped} from '../redux/features/timersSlice';
import {useAppDispatch} from '../redux/hooks';
import {OfferedTimer, timerNotificationTexts} from './cookingTimers';
import {SnackbarUtil} from './GlobalSnackbar';
import {openAlarmSettings, startTimerNotifications, stopTimerNotifications} from './timerNotifications';

export const useTimerActions = () => {
  const {t, i18n} = useTranslation('translation');
  const dispatch = useAppDispatch();

  const start = ({timerKey, duration, title, target}: OfferedTimer) => {
    const started = {
      label: duration.label,
      endsAt: Date.now() + duration.seconds * 1000,
      title,
      target,
    };
    dispatch(timerStarted({key: timerKey, timer: started}));

    // The shade carries the timer while it runs and the alert when it is up, so putting the
    // phone down is safe. Both are posted by the system rather than kept alive by the app.
    void startTimerNotifications(timerKey, started.endsAt, timerNotificationTexts(t, started, shownLanguage(i18n)), target).then((announcement) => {
      // Said out loud rather than left to be discovered when the timer rings late or not at
      // all. Almost always the missing alarm grant, which the user can give from here.
      if (Platform.OS === 'android' && announcement !== 'alarm') {
        SnackbarUtil.show({
          message: t('screens.guidedCooking.alarmUnavailable'),
          action: t('screens.guidedCooking.allowAlarms'),
          onAction: openAlarmSettings,
        });
      }
    });
  };

  const stop = (timerKey: string) => {
    void stopTimerNotifications(timerKey);
    dispatch(timerStopped(timerKey));
  };

  return {start, stop};
};
