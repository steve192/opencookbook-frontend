import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Avatar, Button, Surface, Text} from 'react-native-paper';
import {ExperimentalChip} from '../../components/ExperimentalChip';
import {HintText} from '../../components/QuestionSection';
import {PhotoSource} from '../../helper/pickPhoto';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  disabled: boolean;
  onChoose: (source: PhotoSource) => void;
}

// Offers a photo of the ingredients while none are chosen yet.
export const PhotoInviteCard = (props: Props) => {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();

  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.row}>
        <Avatar.Icon size={48} icon="camera-outline" color={theme.colors.onPrimaryContainer}
          style={{backgroundColor: theme.colors.primaryContainer}} />
        <View style={styles.text}>
          <View style={styles.title}>
            <Text variant="titleMedium">{t('screens.suggestion.photo.invite')}</Text>
            <ExperimentalChip />
          </View>
          <HintText>{t('screens.suggestion.photo.inviteHint')}</HintText>
        </View>
      </View>
      <View style={styles.actions}>
        <Button mode="contained-tonal" icon="camera-outline" disabled={props.disabled}
          onPress={() => props.onChoose('camera')}>
          {t('scan.takePhoto')}
        </Button>
        <Button icon="image-outline" disabled={props.disabled} onPress={() => props.onChoose('library')}>
          {t('scan.choosePhoto')}
        </Button>
      </View>
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {padding: 16, borderRadius: 12, gap: 16},
  row: {flexDirection: 'row', alignItems: 'center', gap: 16},
  text: {flex: 1, gap: 2},
  title: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
});
