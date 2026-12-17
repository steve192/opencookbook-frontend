import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {FlatList, Keyboard, StyleSheet} from 'react-native';
import {Button, Checkbox, Modal, Searchbar, Text} from 'react-native-paper';
import {searchByName} from '../helper/nameSearch';
import {OwnIngredient} from '../helper/ownIngredients';
import {withPortal} from '../helper/withPortal';
import {overlayStyles, useAppTheme} from '../styles/CentralStyles';
import {AppScrollView} from './AppScrollView';
import {KeyboardAvoidingScreen} from './KeyboardAvoidingScreen';

interface Props {
  ingredients: OwnIngredient[];
  chosenIds: number[];
  /** How many may be chosen; without it, any number. */
  max?: number;
  /** The chosen ingredients as chips, shown below the list so its rows stay put when one is added. */
  chosenChips: React.ReactNode;
  onToggle: (ingredientId: number) => void;
  onClose: () => void;
}

// Any number of the cook's own ingredients, ticked one after the other; every tick counts at once.
export const IngredientPicker = withPortal(function IngredientPicker(props: Props) {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  const [typed, setTyped] = useState('');
  const found = useMemo(
      () => searchByName(props.ingredients, typed, (ingredient) => ingredient.name),
      [props.ingredients, typed],
  );
  const count = props.chosenIds.length;
  const full = props.max !== undefined && count >= props.max;

  const doneLabel = () => {
    if (full) {
      return t('ingredientPicker.doneFull', {count, max: props.max});
    }
    return count > 0 ? t('ingredientPicker.doneCount', {count}) : t('common.done');
  };

  // Android hands the focus of a removed field to the field at the top of the screen.
  const close = () => {
    Keyboard.dismiss();
    props.onClose();
  };

  return (
    <KeyboardAvoidingScreen>
      <Modal
        visible
        onDismiss={close}
        contentContainerStyle={[overlayStyles.modalView, styles.modal, {backgroundColor: theme.colors.elevation.level3}]}>
        <Searchbar
          autoFocus
          value={typed}
          onChangeText={setTyped}
          placeholder={t('ingredientPicker.search')}
          style={{backgroundColor: theme.colors.surface}} />
        <FlatList
          style={styles.list}
          data={found}
          extraData={props.chosenIds}
          keyExtractor={(ingredient) => String(ingredient.id)}
          keyboardShouldPersistTaps="handled"
          renderScrollComponent={(scrollProps) => <AppScrollView {...scrollProps} />}
          ListEmptyComponent={<Text variant="bodyMedium" style={styles.nothing}>{t('ingredientPicker.nothingFound')}</Text>}
          renderItem={({item}) => {
            const chosen = props.chosenIds.includes(item.id);
            return (
              <Checkbox.Item
                mode="android"
                position="leading"
                labelStyle={styles.label}
                label={item.name}
                status={chosen ? 'checked' : 'unchecked'}
                disabled={full && !chosen}
                onPress={() => props.onToggle(item.id)} />
            );
          }} />
        {count > 0 &&
          <AppScrollView keyboardShouldPersistTaps="handled" style={styles.chosen}>{props.chosenChips}</AppScrollView>}
        <Button mode="contained" onPress={close}>
          {doneLabel()}
        </Button>
      </Modal>
    </KeyboardAvoidingScreen>
  );
});

const styles = StyleSheet.create({
  modal: {padding: 16, gap: 12},
  // A long choice scrolls on its own, so the list always keeps most of the room.
  chosen: {flexGrow: 0, maxHeight: 88},
  list: {flex: 1},
  label: {textAlign: 'left'},
  nothing: {padding: 16, textAlign: 'center'},
});
