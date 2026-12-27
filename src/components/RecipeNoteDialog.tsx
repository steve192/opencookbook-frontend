import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet} from 'react-native';
import {Button, Dialog, Text, TextInput} from 'react-native-paper';
import {useSaveRecipeNoteMutation} from '../api/endpoints/recipes';
import {Recipe} from '../api/types/recipes';
import {errorMessageKey} from '../helper/apiErrorMessage';
import {RECIPE_NOTE_MAX_LENGTH} from '../helper/nameLimits';
import {noteTitleKey} from '../helper/recipeNote';
import {withPortal} from '../helper/withPortal';
import {OfflineSaveHint} from '../offline/OfflineSaveHint';
import {useIsOnline} from '../offline/useIsOnline';
import {overlayStyles, useAppTheme} from '../styles/CentralStyles';

interface Props {
  recipe: Recipe;
  onDismiss: () => void;
}

export const RecipeNoteDialog = withPortal(function RecipeNoteDialog({recipe, onDismiss}: Props) {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  const online = useIsOnline();
  const [saveNote, {isLoading: saving, error}] = useSaveRecipeNoteMutation();
  // As it was when the dialog opened: a refetch may bring somebody else's.
  const [savedNote] = useState(recipe.note ?? '');
  const [note, setNote] = useState(savedNote);
  const changed = note.trim() !== savedNote;

  // A failure stays in the dialog, together with what was typed.
  const save = () => saveNote({recipeId: recipe.id!, note: note.trim()}).unwrap().then(onDismiss, () => undefined);

  return (
    // A tap beside the dialog must not throw away what was typed.
    <Dialog visible style={overlayStyles.dialogView} dismissable={!changed} onDismiss={onDismiss} testID='recipe-note-dialog'>
      <Dialog.Title>{t(noteTitleKey(recipe))}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <TextInput
          testID='recipe-note-input'
          mode="outlined"
          autoFocus
          multiline
          numberOfLines={5}
          style={styles.input}
          accessibilityLabel={t(noteTitleKey(recipe))}
          placeholder={t('screens.recipe.note.placeholder')}
          maxLength={RECIPE_NOTE_MAX_LENGTH}
          value={note}
          onChangeText={setNote} />
        {online && error && <Text style={{color: theme.colors.error}}>{t(errorMessageKey(error))}</Text>}
        <OfflineSaveHint />
      </Dialog.Content>
      <Dialog.Actions style={overlayStyles.dialogActions}>
        <Button disabled={saving} onPress={onDismiss}>{t('common.cancel')}</Button>
        <Button
          testID='recipe-note-save'
          mode="contained"
          loading={saving}
          disabled={saving || !changed || !online}
          onPress={save}>
          {t('common.save')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
});

const styles = StyleSheet.create({
  content: {
    gap: 8,
  },
  input: {
    maxHeight: 240,
  },
});
