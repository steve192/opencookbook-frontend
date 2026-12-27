import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {FlatList, Keyboard, StyleSheet} from 'react-native';
import {Checkbox, Searchbar, Text} from 'react-native-paper';
import {comparableText} from '../helper/ingredientMatching';
import {INGREDIENT_WORD_MAX_LENGTH} from '../helper/nameLimits';
import {searchByName} from '../helper/nameSearch';
import {OwnIngredient} from '../helper/ownIngredients';
import {withPortal} from '../helper/withPortal';
import {AppScrollView} from './AppScrollView';
import {Popup, PopupButton} from './Popup';

interface Props {
  ingredients: OwnIngredient[];
  chosenIds: number[];
  /** How many may be chosen; without it, any number. */
  max?: number;
  /** The chosen ingredients as chips, shown below the list so its rows stay put when one is added. */
  chosenChips: React.ReactNode;
  onToggle: (ingredientId: number) => void;
  /** Offers what was typed as well, where a word can stand for every ingredient containing it. */
  onAddWord?: (word: string) => void;
  onClose: () => void;
}

// Any number of the cook's own ingredients, ticked one after the other; every tick counts at once.
export const IngredientPicker = withPortal(function IngredientPicker(props: Props) {
  const {t} = useTranslation('translation');
  const [typed, setTyped] = useState('');
  const found = useMemo(
      () => searchByName(props.ingredients, typed, (ingredient) => ingredient.name),
      [props.ingredients, typed],
  );
  const word = typed.trim();
  const wordOffered = props.onAddWord && word !== '' &&
    !found.some(({name}) => comparableText(name) === comparableText(word));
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
    <Popup tall title={t('ingredientPicker.title')} onDismiss={close}
      actions={<PopupButton mode="contained" onPress={close}>{doneLabel()}</PopupButton>}>
      <Searchbar
        autoFocus
        value={typed}
        onChangeText={setTyped}
        maxLength={INGREDIENT_WORD_MAX_LENGTH}
        placeholder={t('ingredientPicker.search')} />
      <FlatList
        style={styles.list}
        data={found}
        extraData={props.chosenIds}
        keyExtractor={(ingredient) => String(ingredient.id)}
        keyboardShouldPersistTaps="handled"
        renderScrollComponent={(scrollProps) => <AppScrollView {...scrollProps} />}
        ListHeaderComponent={wordOffered ?
          <Checkbox.Item
            mode="android"
            position="leading"
            labelStyle={styles.label}
            label={t('ingredientPicker.everythingWith', {word})}
            status="unchecked"
            disabled={full}
            onPress={() => props.onAddWord?.(word)} /> :
          undefined}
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
    </Popup>
  );
});

const styles = StyleSheet.create({
  // A long choice scrolls on its own, so the list always keeps most of the room.
  chosen: {flexGrow: 0, maxHeight: 88},
  list: {flex: 1},
  label: {textAlign: 'left'},
  nothing: {padding: 16, textAlign: 'center'},
});
