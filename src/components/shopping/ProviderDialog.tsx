import React from 'react';
import {useTranslation} from 'react-i18next';
import {Avatar, List, Portal, Text} from 'react-native-paper';
import {ShoppingProvider} from '../../api/types/shopping';
import {iconSide} from '../listSides';
import {Popup} from '../Popup';

interface Props {
  visible: boolean;
  onDismiss: () => void;
  onChoose: (provider: ShoppingProvider) => void;
}

const BringLogo = () => <Avatar.Image size={40} source={require('../../../assets/Bring_Logo_big.png')} />;

// Asked on the first shopping import: the built-in list, or Bring.
export const ProviderDialog = (props: Props) => {
  const {t} = useTranslation('translation');
  const choose = (provider: ShoppingProvider) => {
    props.onDismiss();
    props.onChoose(provider);
  };
  return (
    <Portal>
      <Popup visible={props.visible} title={t('screens.shopping.provider.question')} onDismiss={props.onDismiss}>
        <List.Item
          title={t('screens.shopping.provider.cookpal')}
          description={t('screens.shopping.provider.cookpalDescription')}
          descriptionNumberOfLines={3}
          left={iconSide('cart-outline')}
          onPress={() => choose('COOKPAL')} />
        <List.Item
          title={t('screens.shopping.provider.bring')}
          description={t('screens.shopping.provider.bringDescription')}
          descriptionNumberOfLines={3}
          left={BringLogo}
          onPress={() => choose('BRING')} />
        <Text variant="bodySmall">{t('screens.shopping.provider.explanation')}</Text>
      </Popup>
    </Portal>
  );
};
