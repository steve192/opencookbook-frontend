import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Chip, Menu} from 'react-native-paper';
import {PhotoSource} from '../../helper/pickPhoto';

interface Props {
  label: string;
  disabled: boolean;
  onChoose: (source: PhotoSource) => void;
}

// A chip asking where the photo comes from.
export const PhotoChip = (props: Props) => {
  const {t} = useTranslation('translation');
  const [open, setOpen] = useState(false);

  const choose = (source: PhotoSource) => {
    setOpen(false);
    props.onChoose(source);
  };

  return (
    <Menu visible={open} onDismiss={() => setOpen(false)}
      anchor={<Chip icon="camera-outline" disabled={props.disabled} onPress={() => setOpen(true)}>{props.label}</Chip>}>
      <Menu.Item title={t('screens.recipeScan.takePhoto')} leadingIcon="camera-outline" onPress={() => choose('camera')} />
      <Menu.Item title={t('screens.recipeScan.choosePhoto')} leadingIcon="image-outline" onPress={() => choose('library')} />
    </Menu>
  );
};
