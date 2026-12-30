import React from 'react';
import {useTranslation} from 'react-i18next';
import {Image, StyleSheet, View} from 'react-native';
import {Button, IconButton, ProgressBar, Surface, Text} from 'react-native-paper';
import {HintText} from '../../components/QuestionSection';
import {progressMessageKey} from '../../helper/scanJob';
import {useQueueHint} from '../../helper/useQueueHint';
import {Scan} from '../../helper/useScanJob';

interface Props {
  photoUri: string;
  scan: Scan;
  canRetry: boolean;
  onRetry: () => void;
  /** Gives up reading, or takes back the photo with the ingredients it added. */
  onRemove: () => void;
}

// How far a photo of ingredients is: being read, read, or why it could not be.
export const IngredientPhotoCard = ({photoUri, scan, canRetry, onRetry, onRemove}: Props) => {
  const {t} = useTranslation('translation');
  const queueHint = useQueueHint();

  const texts = (): {title: string, hints: string[]} => {
    if (scan.state === 'failed') {
      return {title: t('scan.failed'), hints: [t(scan.failure.messageKey)]};
    }
    if (scan.state === 'read') {
      const count = scan.job.ingredients?.length ?? 0;
      return count > 0 ?
        {title: t('screens.suggestion.photo.recognised', {count}), hints: [t('screens.suggestion.photo.recognisedHint')]} :
        {title: t('screens.suggestion.photo.nothing'), hints: [t('screens.suggestion.photo.nothingHint')]};
    }
    const job = scan.state === 'running' ? scan.job : undefined;
    const status = job?.status ?? 'QUEUED';
    const inQueue = queueHint(job);
    return {
      title: t(progressMessageKey('screens.suggestion.photo', status)),
      hints: [
        ...(inQueue ? [inQueue] : []),
        t('screens.suggestion.photo.readingHint'),
      ],
    };
  };

  const {title, hints} = texts();
  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.row}>
        <Image source={{uri: photoUri}} style={styles.photo} accessible={false} />
        <View style={styles.text} accessibilityLiveRegion="polite">
          <Text variant="titleSmall">{title}</Text>
          {hints.map((hint) => <HintText key={hint}>{hint}</HintText>)}
        </View>
        <IconButton icon="close" size={20} style={styles.remove} hitSlop={6} onPress={onRemove}
          accessibilityLabel={scan.state === 'running' ? t('common.cancel') : t('screens.suggestion.photo.remove')} />
      </View>
      {scan.state === 'running' && <ProgressBar indeterminate accessibilityLabel={title} />}
      {scan.state === 'failed' && scan.failure.retryable &&
        <Button compact style={styles.retry} disabled={!canRetry} onPress={onRetry}>{t('common.retry')}</Button>}
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {padding: 12, borderRadius: 12, gap: 12},
  row: {flexDirection: 'row', gap: 12},
  photo: {width: 64, height: 64, borderRadius: 10},
  text: {flex: 1, gap: 2, paddingTop: 2},
  remove: {margin: 0, marginTop: -4, marginRight: -4},
  retry: {alignSelf: 'flex-start'},
});
