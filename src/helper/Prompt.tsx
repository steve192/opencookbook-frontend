import React, {useState} from 'react';
import {StyleSheet} from 'react-native';
import {Button, Checkbox, Dialog, Portal, Text} from 'react-native-paper';
import {AppScrollView} from '../components/AppScrollView';
import {overlayStyles, useAppTheme} from '../styles/CentralStyles';
import {createGlobalOverlay} from './globalOverlay';

interface Options {
  title: string;
  message: string;
  /** Listed one per line under the message, scrolling when long. */
  items?: string[];
  /** Decided along with the answer: a box to tick, not ticked at first. */
  choice?: string;
  /** Goes ahead with what was asked. Rendered last, as the filled button. */
  confirm?: string;
  onConfirm?: (chosen: boolean) => void;
  /** Backs out. Rendered first, as plain text. Tapping outside or going back answers the same. */
  cancel?: string;
  onCancel?: () => void;
  /** Colours the confirming answer red, for the ones that delete or revoke. */
  destructive?: boolean;
}

const overlay = createGlobalOverlay<Options>();

/**
 * The confirmation dialog any screen can raise through {@link PromptUtil}.
 *
 * @return {React.ReactElement | null} the dialog, while one is asked for
 */
export const Prompt = () => {
  const theme = useAppTheme();
  const [options, setOptions] = useState<Options>();

  const [chosen, setChosen] = useState(false);

  overlay.useOpener((asked) => {
    setChosen(false);
    setOptions(asked);
  });

  if (!options) {
    return null;
  }

  const answer = (callback?: () => void) => {
    callback?.();
    setOptions(undefined);
  };

  return (
    <Portal>
      <Dialog visible style={overlayStyles.dialogView} onDismiss={() => answer(options.onCancel)}>
        <Dialog.Title>{options.title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{options.message}</Text>
        </Dialog.Content>
        {options.items &&
          <Dialog.ScrollArea>
            <AppScrollView contentContainerStyle={styles.items}>
              {options.items.map((item, index) => <Text key={index} variant="bodyMedium" style={styles.item}>{item}</Text>)}
            </AppScrollView>
          </Dialog.ScrollArea>
        }
        {options.choice !== undefined &&
          <Checkbox.Item mode="android" position="leading" label={options.choice}
            style={styles.choice} labelVariant="bodyMedium" labelStyle={styles.choiceLabel}
            status={chosen ? 'checked' : 'unchecked'} onPress={() => setChosen(!chosen)} />
        }
        <Dialog.Actions style={overlayStyles.dialogActions}>
          {options.cancel !== undefined &&
            <Button onPress={() => answer(options.onCancel)}>{options.cancel}</Button>
          }
          {options.confirm !== undefined &&
            <Button
              mode="contained"
              buttonColor={options.destructive ? theme.colors.destructive : undefined}
              textColor={options.destructive ? theme.colors.onDestructive : undefined}
              onPress={() => answer(() => options.onConfirm?.(chosen))}>
              {options.confirm}
            </Button>
          }
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
};

export const PromptUtil = {
  show: overlay.show,
  /**
   * @param {Options} question what to ask, without the callbacks
   * @return {Promise<boolean>} whether the answer was to go ahead
   */
  ask: (question: Omit<Options, 'onConfirm' | 'onCancel'>) => new Promise<boolean>((answered) =>
    overlay.show({...question, onConfirm: () => answered(true), onCancel: () => answered(false)})),
};

const styles = StyleSheet.create({
  items: {gap: 4, paddingVertical: 12},
  item: {fontWeight: 'bold'},
  choice: {marginBottom: 12},
  choiceLabel: {textAlign: 'left'},
});
