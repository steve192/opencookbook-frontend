import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, IconButton, Text} from 'react-native-paper';
import {VoiceControl} from '../helper/useVoiceControl';
import {voiceWords} from '../i18n/languages';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  voice: VoiceControl;
}

const ICONS = {
  off: 'microphone-off',
  downloading: 'download',
  starting: 'microphone',
  listening: 'microphone',
  awaitingCommand: 'microphone',
  reading: 'volume-high',
} as const;

// What voice control is doing and what can be said to it, readable from a step away, with its switch.
export const VoiceControlBox = ({voice}: Props) => {
  const {t, i18n} = useTranslation('translation');
  const theme = useAppTheme();
  const {wakePhrase, commands} = voiceWords(i18n);
  const {status} = voice;

  const text = t(`screens.guidedCooking.voice.${status.state}`, {
    wakePhrase,
    next: commands.next[0],
    back: commands.back[0],
    read: commands.read[0],
    startTimer: commands.startTimer[0],
    percent: status.state === 'downloading' ? status.percent : undefined,
  });
  const highlighted = status.state === 'awaitingCommand' || status.state === 'reading';
  const color = highlighted ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant;

  const renderSwitch = () => {
    switch (status.state) {
      case 'off':
        return <Button mode="contained" compact style={styles.button} contentStyle={styles.buttonContent} onPress={voice.turnOn}>{t('screens.guidedCooking.voice.enable')}</Button>;
      case 'reading':
        return <Button mode="contained" compact style={styles.button} contentStyle={styles.buttonContent} onPress={voice.stopReading}>{t('screens.guidedCooking.voice.stopReading')}</Button>;
      default:
        return (
          <IconButton
            icon="close"
            size={20}
            iconColor={color}
            style={styles.close}
            accessibilityLabel={t(status.state === 'downloading' ?
              'screens.guidedCooking.voice.cancelDownload' : 'screens.guidedCooking.voice.turnOff')}
            onPress={voice.turnOff} />
        );
    }
  };

  return (
    <View style={[styles.box, {backgroundColor: highlighted ? theme.colors.primaryContainer : theme.colors.surfaceVariant}]}>
      <Icon source={ICONS[status.state]} size={20} color={color} />
      <Text variant="bodyMedium" accessibilityLiveRegion={status.state === 'downloading' ? 'none' : 'polite'} style={[styles.text, {color}]}>{text}</Text>
      {renderSwitch()}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 8,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 8,
    // Two lines, so the step below stays put when the text changes.
    minHeight: 60,
    borderRadius: 12,
  },
  text: {
    flex: 1,
  },
  button: {
    marginRight: 4,
  },
  buttonContent: {
    paddingHorizontal: 6,
  },
  close: {
    margin: 0,
  },
});
