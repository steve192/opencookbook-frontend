import React from 'react';
import {useTranslation} from 'react-i18next';
import {Button, Portal, Text, TextInput} from 'react-native-paper';
import {IssuedApiKey} from '../../api/types/account';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {SHARE_TEXT_COPIES, shareText} from '../../helper/shareText';
import {Popup, PopupButton} from '../../components/Popup';

interface Props {
  issued: IssuedApiKey;
  onDismiss: () => void;
}

export const ApiKeyCreatedDialog = ({issued, onDismiss}: Props) => {
  const {t} = useTranslation('translation');

  const handOver = () => {
    shareText(issued.secret)
        .then((outcome) => {
          if (outcome === 'copied') {
            SnackbarUtil.show({message: t('screens.apiKeys.copied')});
          }
        })
        .catch(() => SnackbarUtil.show({message: t('screens.apiKeys.copyFailed')}));
  };

  return (
    <Portal>
      <Popup title={t('screens.apiKeys.createdTitle')}
        actions={<PopupButton mode="contained" onPress={onDismiss}>{t('common.done')}</PopupButton>}>
        <Text variant="bodyMedium">{t('screens.apiKeys.createdMessage', {name: issued.key.name})}</Text>
        <TextInput mode="outlined" value={issued.secret} readOnly selectTextOnFocus />
        <Button icon={SHARE_TEXT_COPIES ? 'content-copy' : 'share-variant'} onPress={handOver}>
          {SHARE_TEXT_COPIES ? t('screens.apiKeys.copy') : t('screens.apiKeys.share')}
        </Button>
      </Popup>
    </Portal>
  );
};
