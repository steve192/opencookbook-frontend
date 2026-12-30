import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';
import {PackageFront} from '../../api/types/scan';
import {useQueueHint} from '../../helper/useQueueHint';
import {Scan} from '../../helper/useScanJob';
import {HintText} from '../QuestionSection';
import {PackagePhotoButtons} from './PackagePhotoButtons';

interface Props {
  scan: Scan;
  front: Partial<PackageFront> | undefined;
  onRetry: () => void;
  onPicked: (photoUri: string) => void;
}

// Offers to read brand and name off a photo, above the fields they go into.
export const FrontScan = ({scan, front, onRetry, onPicked}: Props) => {
  const {t} = useTranslation('translation');
  const queueHint = useQueueHint();
  const status = () => {
    switch (scan.state) {
      case 'idle':
        return null;
      case 'running':
        return (
          <View style={styles.reading}>
            <ActivityIndicator size={16} />
            <HintText>{queueHint(scan.job) ?? t('diary.frontPhoto.reading')}</HintText>
          </View>
        );
      case 'failed':
        return <HintText>{t(scan.failure.messageKey)}</HintText>;
      case 'read':
        return <HintText>{t(front?.brand || front?.name ? 'diary.frontPhoto.readHint' : 'diary.frontPhoto.nothing')}</HintText>;
    }
  };
  return (
    <View>
      <View accessibilityLiveRegion="polite">{status()}</View>
      {scan.state !== 'running' &&
        <PackagePhotoButtons testID='front-photo' scan={scan} onRetry={onRetry} onPicked={onPicked} label={t('diary.frontPhoto.take')} />}
    </View>
  );
};

const styles = StyleSheet.create({
  // As high as the button it replaces, for the form to stay where it is.
  reading: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40},
});
