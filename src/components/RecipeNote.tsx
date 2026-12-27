import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, Text, TouchableRipple} from 'react-native-paper';
import {Recipe} from '../api/types/recipes';
import {noteTitleKey} from '../helper/recipeNote';
import {useIsOnline} from '../offline/useIsOnline';
import {selectServerAtMost} from '../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../redux/hooks';
import {useAppTheme} from '../styles/CentralStyles';
import {RecipeNoteDialog} from './RecipeNoteDialog';

interface NoteCardProps {
  recipe: Recipe;
  /** Where a tap unfolds the note instead of editing it: whether more than its first line shows. */
  expanded?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export const NoteCard = (props: NoteCardProps) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const foldable = props.expanded !== undefined;
  return (
    <TouchableRipple
      testID='recipe-note'
      borderless
      accessibilityRole='button'
      aria-expanded={props.expanded}
      disabled={props.disabled}
      style={[styles.card, {backgroundColor: colors.tertiaryContainer}]}
      onPress={props.onPress}>
      <View style={styles.cardContent}>
        <View style={styles.heading}>
          <Icon source={foldable ? 'note-text-outline' : 'note-edit-outline'} size={16} color={colors.onTertiaryContainer} />
          <Text variant="labelMedium" style={[styles.title, {color: colors.onTertiaryContainer}]}>
            {t(noteTitleKey(props.recipe))}
          </Text>
          {foldable &&
            <Icon source={props.expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.onTertiaryContainer} />
          }
        </View>
        <Text
          variant="bodyMedium"
          numberOfLines={props.expanded === false ? 1 : undefined}
          style={{color: colors.onTertiaryContainer}}>
          {props.recipe.note}
        </Text>
      </View>
    </TouchableRipple>
  );
};

// Whether the note can be written right now, and the dialog to do so.
const useNoteEditor = (recipe: Recipe) => {
  const online = useIsOnline();
  const serverWithoutNotes = useAppSelector(selectServerAtMost(4));
  const [editing, setEditing] = useState(false);
  return {
    offered: !serverWithoutNotes,
    disabled: !online,
    edit: () => setEditing(true),
    dialog: editing && <RecipeNoteDialog recipe={recipe} onDismiss={() => setEditing(false)} />,
  };
};

// The note above a recipe's ingredients, or the way to write the first one.
export const RecipeNote = ({recipe}: {recipe: Recipe}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {offered, disabled, edit, dialog} = useNoteEditor(recipe);
  return offered ?
    <>
      {recipe.note ?
        <NoteCard recipe={recipe} disabled={disabled} onPress={edit} /> :
        <Button
          testID='add-note-button'
          compact
          textColor={colors.primaryText}
          icon="note-plus-outline"
          style={styles.addButton}
          disabled={disabled}
          onPress={edit}>
          {t('screens.recipe.note.add')}
        </Button>
      }
      {dialog}
    </> :
    null;
};

// For the end of cooking, when there is something to remember.
export const RememberButton = ({recipe}: {recipe: Recipe}) => {
  const {t} = useTranslation('translation');
  const {offered, disabled, edit, dialog} = useNoteEditor(recipe);
  return offered ?
    <>
      <Button testID='remember-button' mode="contained-tonal" icon="note-edit-outline" disabled={disabled} onPress={edit}>
        {t('screens.recipe.note.remember')}
      </Button>
      {dialog}
    </> :
    null;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
  },
  cardContent: {
    padding: 12,
    gap: 4,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    flex: 1,
  },
  addButton: {
    alignSelf: 'flex-start',
  },
});
