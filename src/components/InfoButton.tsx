import React, {useState} from 'react';
import {StyleSheet} from 'react-native';
import {IconButton, Portal, Text} from 'react-native-paper';
import {useTranslation} from 'react-i18next';
import {Popup} from './Popup';

interface Props {
  /** Finished texts: what is explained, and the explanation. */
  title: string;
  text: string;
}

// The one way to explain a term: an info icon that opens the explanation.
export const InfoButton = (props: Props) => {
  const {t} = useTranslation('translation');
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="information-outline" size={18} style={styles.button}
        accessibilityLabel={t('common.moreAbout', {topic: props.title})} onPress={() => setOpen(true)} />
      <Portal>
        <Popup visible={open} title={props.title} onDismiss={() => setOpen(false)}>
          <Text variant="bodyMedium">{props.text}</Text>
        </Popup>
      </Portal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {margin: 0},
});
