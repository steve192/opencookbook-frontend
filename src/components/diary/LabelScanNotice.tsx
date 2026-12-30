import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {NutritionLabel} from '../../api/types/scan';
import {useQueueHint} from '../../helper/useQueueHint';
import {Scan} from '../../helper/useScanJob';
import {Notice} from '../Notice';
import {PackagePhotoButtons} from './PackagePhotoButtons';

interface Props {
  scan: Scan;
  label: NutritionLabel | undefined;
  /** Without one there is nothing to tell. */
  photo: string | undefined;
  onRetry: () => void;
  onPicked: (photoUri: string) => void;
  onCancel: () => void;
}

// How far the photo of a nutrition table is, above the form its values go into.
export const LabelScanNotice = ({scan, label, photo, onRetry, onPicked, onCancel}: Props) => {
  const {t} = useTranslation('translation');
  const queueHint = useQueueHint();
  const notice = () => {
    if (scan.state === 'failed') {
      return <Notice icon="alert-circle-outline" tone="warning" title={t('scan.failed')}>{t(scan.failure.messageKey)}</Notice>;
    }
    if (scan.state === 'running') {
      return (
        <Notice busy tone="information" title={queueHint(scan.job) ?? t('diary.labelPhoto.reading')}>
          {t('diary.labelPhoto.readingHint')}
        </Notice>
      );
    }
    if (scan.state === 'idle' && !label) {
      return null;
    }
    return label && Object.values(label.nutrients).some((value) => value !== null) ?
      <Notice icon="camera" tone="information" title={t('diary.labelPhoto.read')}>{t('diary.labelPhoto.readHint')}</Notice> :
      <Notice icon="camera-off-outline" tone="warning" title={t('diary.labelPhoto.nothing')}>{t('diary.labelPhoto.nothingHint')}</Notice>;
  };
  if (!photo) {
    return null;
  }
  return (
    <View style={styles.scan}>
      <View accessibilityLiveRegion="polite">{notice()}</View>
      {scan.state === 'running' ?
        <Button compact style={styles.cancel} onPress={onCancel}>{t('common.cancel')}</Button> :
        <PackagePhotoButtons testID='label-photo-again' label={t('diary.labelPhoto.again')} scan={scan} onRetry={onRetry} onPicked={onPicked} />}
    </View>
  );
};

const styles = StyleSheet.create({
  scan: {gap: 4},
  cancel: {alignSelf: 'flex-start'},
});
