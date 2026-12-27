import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Checkbox, Portal, Text} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';
import {createGlobalOverlay} from './globalOverlay';
import {Popup, PopupButton} from '../components/Popup';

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
      <Popup title={options.title} onDismiss={() => answer(options.onCancel)}
        actions={<>
          {options.cancel !== undefined &&
            <PopupButton onPress={() => answer(options.onCancel)}>{options.cancel}</PopupButton>
          }
          {options.confirm !== undefined &&
            <PopupButton
              mode="contained"
              buttonColor={options.destructive ? theme.colors.destructive : undefined}
              textColor={options.destructive ? theme.colors.onDestructive : undefined}
              onPress={() => answer(() => options.onConfirm?.(chosen))}>
              {options.confirm}
            </PopupButton>
          }
        </>}>
        <Text variant="bodyMedium">{options.message}</Text>
        {options.items &&
          <View style={styles.items}>
            {options.items.map((item, index) => <Text key={index} variant="bodyMedium" style={styles.item}>{item}</Text>)}
          </View>
        }
        {options.choice !== undefined &&
          <Checkbox.Item mode="android" position="leading" label={options.choice}
            style={styles.choice} labelVariant="bodyMedium" labelStyle={styles.choiceLabel}
            status={chosen ? 'checked' : 'unchecked'} onPress={() => setChosen(!chosen)} />
        }
      </Popup>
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
  items: {gap: 4},
  item: {fontWeight: 'bold'},
  choice: {paddingHorizontal: 0},
  choiceLabel: {textAlign: 'left'},
});
