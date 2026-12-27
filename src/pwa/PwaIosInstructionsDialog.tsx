import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Icon, Portal, Text} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';
import {Popup} from '../components/Popup';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

// iOS has no install api, so these steps are the closest there is to the browser's install dialog.
export const PwaIosInstructionsDialog = (props: Props) => {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  const step = (icon: string, text: string) => (
    <View style={styles.step}>
      <View style={[styles.iconFrame, {backgroundColor: theme.colors.primaryContainer}]}>
        <Icon source={icon} size={24} color={theme.colors.onPrimaryContainer} />
      </View>
      <Text variant="bodyMedium" style={styles.stepText}>{text}</Text>
    </View>
  );
  return (
    <Portal>
      <Popup visible={props.visible} title={t('pwa.install.iosTitle')} onDismiss={props.onDismiss}>
        <Text variant="bodyMedium">{t('pwa.install.iosIntro')}</Text>
        {step('export-variant', t('pwa.install.iosStep1'))}
        {step('plus-box-outline', t('pwa.install.iosStep2'))}
      </Popup>
    </Portal>
  );
};

const styles = StyleSheet.create({
  iconFrame: {alignItems: 'center', borderRadius: 10, height: 36, justifyContent: 'center', width: 36},
  step: {alignItems: 'center', flexDirection: 'row', gap: 12},
  stepText: {flex: 1},
});
