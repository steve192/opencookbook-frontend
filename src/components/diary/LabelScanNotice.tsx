import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {NutritionLabel} from '../../api/types/scan';
import {Scan} from '../../helper/useScanJob';
import {useIsOnline} from '../../offline/useIsOnline';
import {Notice} from '../Notice';
import {LabelPhotoMenu} from './LabelPhotoMenu';

interface Props {
  scan: Scan;
  label: NutritionLabel | undefined;
  onRetry: () => void;
  onPicked: (photoUri: string) => void;
}

// How far the photo of a nutrition table is, above the form its values go into.
export const LabelScanNotice = ({scan, label, onRetry, onPicked}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const notice = () => {
    if (scan.state === 'failed') {
      return <Notice icon="alert-circle-outline" tone="warning" title={t('scan.failed')}>{t(scan.failure.messageKey)}</Notice>;
    }
    if (scan.state === 'running') {
      return <Notice busy icon="camera" tone="information" title={t('diary.labelPhoto.reading')}>{t('diary.labelPhoto.readingHint')}</Notice>;
    }
    return label && Object.values(label.nutrients).some((value) => value !== null) ?
      <Notice icon="camera" tone="information" title={t('diary.labelPhoto.read')}>{t('diary.labelPhoto.readHint')}</Notice> :
      <Notice icon="camera-off-outline" tone="warning" title={t('diary.labelPhoto.nothing')}>{t('diary.labelPhoto.nothingHint')}</Notice>;
  };
  if (scan.state === 'idle') {
    return null;
  }
  return (
    <View style={styles.scan}>
      <View accessibilityLiveRegion="polite">{notice()}</View>
      {scan.state !== 'running' &&
        <View style={styles.ways}>
          {scan.state === 'failed' && scan.failure.retryable &&
            <Button compact disabled={!online} onPress={onRetry}>{t('common.retry')}</Button>}
          <LabelPhotoMenu onPicked={onPicked} renderAnchor={(open) => (
            <Button compact icon="camera-outline" testID='label-photo-again' disabled={!online} onPress={open}>
              {t('diary.labelPhoto.again')}
            </Button>
          )} />
        </View>}
    </View>
  );
};

const styles = StyleSheet.create({
  scan: {gap: 4},
  ways: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
});
