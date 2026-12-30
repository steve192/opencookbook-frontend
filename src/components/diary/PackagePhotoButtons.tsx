import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {Scan} from '../../helper/useScanJob';
import {useIsOnline} from '../../offline/useIsOnline';
import {PackagePhotoMenu} from './PackagePhotoMenu';

interface Props {
  testID: string;
  /** On the button that takes a photo. */
  label: string;
  scan: Scan;
  onRetry: () => void;
  onPicked: (photoUri: string) => void;
}

// Takes a photo of a package, or reads the last one once more where that could help.
export const PackagePhotoButtons = ({testID, label, scan, onRetry, onPicked}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  return (
    <View style={styles.buttons}>
      {scan.state === 'failed' && scan.failure.retryable &&
        <Button compact disabled={!online} onPress={onRetry}>{t('common.retry')}</Button>}
      <PackagePhotoMenu onPicked={onPicked} renderAnchor={(open) => (
        <Button compact icon="camera-outline" testID={testID} disabled={!online} onPress={open}>{label}</Button>
      )} />
    </View>
  );
};

const styles = StyleSheet.create({
  buttons: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
});
