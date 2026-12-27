import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet} from 'react-native';
import {Button, Icon, Surface, Text} from 'react-native-paper';
import {useLoadFailure} from '../offline/useLoadFailure';
import CentralStyles, {useAppTheme} from '../styles/CentralStyles';
import {LoadingScreen} from './LoadingScreen';

interface Props {
  /** What reading failed with, if it did. */
  error?: unknown;
  onRetry: () => void;
}

/**
 * What a screen shows while it has nothing cached: loading, no server or network to get it from, or the failure.
 *
 * @param {Props} props what reading the data ended with so far
 * @return {JSX.Element} the placeholder
 */
export const QueryFallback = (props: Props) => {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  const failure = useLoadFailure(props.error, props.onRetry);

  if (!failure) {
    return <LoadingScreen />;
  }
  return (
    <Surface style={[CentralStyles.screen, styles.centered]}>
      <Icon source={failure.icon} size={40} color={theme.colors.onSurfaceVariant} />
      <Text variant="titleMedium" style={styles.text} accessibilityRole="alert">{failure.message}</Text>
      {failure.hint && <Text variant="bodyMedium" style={styles.text}>{failure.hint}</Text>}
      {failure.retry && <Button onPress={failure.retry}>{t('common.retry')}</Button>}
    </Surface>
  );
};

const styles = StyleSheet.create({
  centered: {justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24},
  text: {textAlign: 'center'},
});
