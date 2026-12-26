import React, {ReactElement, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Button, Menu} from 'react-native-paper';
import {PhotoSource} from '../helper/pickPhoto';

const OPTIONS = [
  {source: 'camera', label: 'photo.take', icon: 'camera-outline'},
  {source: 'library', label: 'photo.choose', icon: 'image-outline'},
] as const;

interface MenuProps {
  renderAnchor: (open: () => void) => ReactElement;
  onChoose: (source: PhotoSource) => void;
}

// Asks where a photo comes from in a menu, where two buttons would take too much room.
export const PhotoSourceMenu = ({renderAnchor, onChoose}: MenuProps) => {
  const {t} = useTranslation('translation');
  const [open, setOpen] = useState(false);

  const choose = (source: PhotoSource) => {
    setOpen(false);
    onChoose(source);
  };

  return (
    <Menu visible={open} onDismiss={() => setOpen(false)} anchor={renderAnchor(() => setOpen(true))}>
      {OPTIONS.map(({source, label, icon}) =>
        <Menu.Item key={source} title={t(label)} leadingIcon={icon} onPress={() => choose(source)} />)}
    </Menu>
  );
};

interface ButtonsProps {
  disabled: boolean;
  onChoose: (source: PhotoSource) => void;
}

// One button for each place a photo can come from. The caller lays them out.
export const PhotoSourceButtons = ({disabled, onChoose}: ButtonsProps) => {
  const {t} = useTranslation('translation');

  return OPTIONS.map(({source, label, icon}) =>
    <Button key={source} mode="contained-tonal" icon={icon} disabled={disabled} onPress={() => onChoose(source)}>
      {t(label)}
    </Button>);
};
