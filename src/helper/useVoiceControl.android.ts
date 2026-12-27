import {useIsFocused} from '@react-navigation/native';
import {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Linking, PermissionsAndroid} from 'react-native';
import AppPersistence from '../AppPersistence';
import {shownLanguage, voiceWords} from '../i18n/languages';
import {useIsOnline} from '../offline/useIsOnline';
import {selectServerAtMost} from '../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../redux/hooks';
import {SnackbarUtil} from './GlobalSnackbar';
import {PromptUtil} from './Prompt';
import {listenForSpeech} from './speechRecognizer';
import {useForeground} from './useForeground';
import {useReadAloud} from './useReadAloud';
import {useStableCallback} from './useStableCallback';
import type {VoiceControl, VoiceStatus} from './useVoiceControl';
import {hasWakePhrase, readSpeech, recognizerPhrases, VoiceCommand} from './voiceCommands';
import {installVoiceModel, isVoiceModelInstalled, voiceModelPath} from './voiceModel';

/** How long the wake phrase alone waits for its command. */
const COMMAND_WAIT_MILLIS = 6000;

const OFF: VoiceStatus = {state: 'off'};

const askForMicrophone = async () =>
  await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO) === PermissionsAndroid.RESULTS.GRANTED;

/**
 * Listens for spoken commands while the screen is in front. Offered the first time; from then on it
 * starts by itself, unless the user turned it off.
 *
 * @param {Function} onCommand told every command that was heard
 * @return {VoiceControl | undefined} what it is doing, and the switches for it; nothing with a server that has no voice models
 */
export const useVoiceControl = (onCommand: (command: VoiceCommand) => void): VoiceControl | undefined => {
  const {t, i18n} = useTranslation('translation');
  const words = voiceWords(i18n);
  const language = shownLanguage(i18n);
  const online = useIsOnline();
  const serverWithoutModels = useAppSelector(selectServerAtMost(6));
  const [on, setOn] = useState(false);
  const [status, setStatus] = useState<VoiceStatus>({state: 'starting'});
  const attempt = useRef<AbortController | null>(null);
  const foreground = useForeground();
  const focused = useIsFocused();
  const listening = on && foreground && focused;
  const act = useStableCallback(onCommand);
  const {reading, read, stop: stopReading} = useReadAloud(() =>
    SnackbarUtil.show({message: t('screens.guidedCooking.voice.noVoice')}));

  const switchOff = () => {
    attempt.current?.abort();
    setOn(false);
    setStatus(OFF);
  };

  const turnOff = () => {
    void AppPersistence.setVoiceControlEnabled(false);
    switchOff();
  };

  useEffect(() => {
    if (!listening) {
      return;
    }
    let commandWait: ReturnType<typeof setTimeout> | undefined;
    const awaitWakePhrase = () => {
      clearTimeout(commandWait);
      commandWait = undefined;
      setStatus({state: 'listening'});
    };
    setStatus({state: 'starting'});
    const stop = listenForSpeech({
      modelPath: voiceModelPath(language),
      phrases: recognizerPhrases(words),
      onReady: awaitWakePhrase,
      onSpeech: (heard) => {
        const {command, awaitingCommand} = readSpeech(heard, words, commandWait !== undefined);
        if (command) {
          awaitWakePhrase();
          act(command);
        } else if (awaitingCommand) {
          clearTimeout(commandWait);
          commandWait = setTimeout(awaitWakePhrase, COMMAND_WAIT_MILLIS);
          setStatus({state: 'awaitingCommand'});
        }
      },
      onPartialSpeech: (heard) => {
        if (hasWakePhrase(heard, words)) {
          stopReading();
        }
      },
      onError: () => {
        switchOff();
        SnackbarUtil.show({message: t('screens.guidedCooking.voice.failed')});
      },
    });
    return () => {
      clearTimeout(commandWait);
      stop();
      stopReading();
    };
  }, [listening, words]);

  const turnOn = async () => {
    attempt.current?.abort();
    const {signal} = attempt.current = new AbortController();
    const installed = isVoiceModelInstalled(language);
    if (!installed && !await PromptUtil.ask({
      title: t('screens.guidedCooking.voice.downloadTitle'),
      message: t('screens.guidedCooking.voice.downloadMessage', {size: words.downloadMegabytes}),
      confirm: t('screens.guidedCooking.voice.enable'),
      cancel: t('screens.guidedCooking.voice.notNow'),
    })) {
      turnOff();
      return;
    }
    const microphoneAllowed = !signal.aborted && await askForMicrophone();
    if (signal.aborted) {
      return;
    }
    if (!microphoneAllowed) {
      turnOff();
      SnackbarUtil.show({
        message: t('screens.guidedCooking.voice.microphoneNeeded'),
        action: t('screens.guidedCooking.voice.openSettings'),
        onAction: () => void Linking.openSettings(),
      });
      return;
    }
    if (!installed && !await install(signal)) {
      return;
    }
    void AppPersistence.setVoiceControlEnabled(true);
    setOn(true);
  };

  const install = async (signal: AbortSignal): Promise<boolean> => {
    setStatus({state: 'downloading', percent: 0});
    try {
      await installVoiceModel(language, (progress) => {
        const percent = Math.round(100 * progress);
        if (!signal.aborted) {
          // Told many times a second; the same status again doesn't draw the screen again.
          setStatus((shown) => shown.state === 'downloading' && shown.percent === percent ? shown : {state: 'downloading', percent});
        }
      }, signal);
    } catch {
      if (!signal.aborted) {
        turnOff();
        SnackbarUtil.show({message: t('screens.guidedCooking.voice.downloadFailed')});
      }
    }
    return !signal.aborted;
  };

  useEffect(() => {
    if (serverWithoutModels) {
      return;
    }
    let left = false;
    void AppPersistence.getVoiceControlEnabled().then((enabled) => {
      if (left) {
        return;
      }
      if (enabled === false || (!online && !isVoiceModelInstalled(language))) {
        switchOff();
      } else {
        void turnOn();
      }
    });
    return () => {
      left = true;
      attempt.current?.abort();
    };
  }, [serverWithoutModels]);

  return serverWithoutModels ? undefined : {
    status: reading ? {state: 'reading'} : status,
    turnOn: () => void turnOn(),
    turnOff,
    read: (text) => void read(text, language),
    stopReading,
  };
};
