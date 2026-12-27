import React, {useState} from 'react';
import {Text, TextInput} from 'react-native-paper';
import {createGlobalOverlay} from './globalOverlay';
import {withPortal} from './withPortal';
import {Popup, PopupButton} from '../components/Popup';

interface Options {
  title: string;
  /** Above the field, for what is not obvious from the title. */
  message?: string;
  /** What the field is called. */
  label: string;
  /** What it starts out as; usually a sensible default rather than an empty field. */
  initialValue?: string;
  maxLength?: number;
  /** Whether blank is an answer too. */
  optional?: boolean;
  confirm: string;
  cancel: string;
  onConfirm: (value: string) => void;
}

const overlay = createGlobalOverlay<Options>();

/**
 * The one-line text dialog any screen can raise through {@link TextPromptUtil}.
 *
 * @return {React.ReactElement | null} the dialog, while one is asked for
 */
export const TextPrompt = () => {
  const [options, setOptions] = useState<Options>();

  overlay.useOpener(setOptions);

  if (!options) {
    return null;
  }

  return <TextPromptDialog options={options} onClose={() => setOptions(undefined)} />;
};

const TextPromptDialog = withPortal(function TextPromptDialog({options, onClose}: {options: Options, onClose: () => void}) {
  const [value, setValue] = useState(options.initialValue ?? '');

  const answered = options.optional || value.trim().length > 0;

  const confirm = () => {
    options.onConfirm(value.trim());
    onClose();
  };

  return (
    <Popup title={options.title} onDismiss={onClose}
      actions={<>
        <PopupButton onPress={onClose}>{options.cancel}</PopupButton>
        <PopupButton mode="contained" disabled={!answered} onPress={confirm}>{options.confirm}</PopupButton>
      </>}>
      {options.message !== undefined &&
          <Text variant="bodyMedium">{options.message}</Text>
      }
      <TextInput
        mode="outlined"
        autoFocus
        label={options.label}
        value={value}
        maxLength={options.maxLength}
        onChangeText={setValue}
        onSubmitEditing={() => answered && confirm()} />
    </Popup>
  );
});

export const TextPromptUtil = {
  show: overlay.show,
};
