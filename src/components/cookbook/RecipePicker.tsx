import React, {useDeferredValue, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Keyboard} from 'react-native';
import {Searchbar} from 'react-native-paper';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {toggledIn} from '../../helper/choices';
import {CollectionToFill} from '../../helper/cookbook';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {resultRows, timeAndOwner} from '../../helper/recipeListRows';
import {searchRecipes} from '../../helper/recipeSearch';
import {useReadableRecipes} from '../../helper/useCookbook';
import {useFillCollection} from '../../helper/useFillCollection';
import {withPortal} from '../../helper/withPortal';
import {Popup, PopupButton} from '../Popup';
import {HintText} from '../QuestionSection';
import {SearchResults} from './SearchResults';

interface Props {
  collection: CollectionToFill;
  /** Said once saved, where the change is not to be seen on the page behind. */
  savedMessage?: string;
  onClose: () => void;
}

// Ticks the recipes of a collection, out of every recipe you can read.
export const RecipePicker = withPortal(function RecipePicker({collection, savedMessage, onClose}: Props) {
  const {t} = useTranslation('translation');
  const recipes = useReadableRecipes();
  const {fill} = useFillCollection();
  const [saving, setSaving] = useState(false);
  // Another device may change them meanwhile, which is not for this one to undo.
  const [idsBefore] = useState(collection.recipeIds);
  const [chosenIds, setChosenIds] = useState(idsBefore);
  const [fixed] = useState(() => new Set(collection.othersRecipeIds));
  const [typed, setTyped] = useState('');
  const text = useDeferredValue(typed);
  const rows = useMemo(() => resultRows(t, searchRecipes(recipes, text), timeAndOwner(t)), [t, recipes, text]);
  const chosen = useMemo(() => new Set(chosenIds), [chosenIds]);
  const selected = useMemo(() => new Set([...chosen, ...fixed]), [chosen, fixed]);

  // Android hands the focus of a removed field to the field at the top of the screen.
  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  const before = new Set(idsBefore);
  const added = chosenIds.filter((id) => !before.has(id));
  const removed = idsBefore.filter((id) => !chosen.has(id));
  const changed = added.length > 0 || removed.length > 0;

  const hints = [
    ...(collection.ownId === undefined ? [t('screens.collections.becomesYours')] : []),
    ...(fixed.size > 0 ? [t('screens.collections.othersStay')] : []),
  ];

  const save = async () => {
    if (!changed) {
      close();
      return;
    }
    setSaving(true);
    try {
      await fill(collection, added, removed);
      close();
      if (savedMessage) {
        SnackbarUtil.show({message: savedMessage});
      }
    } catch (error) {
      setSaving(false);
      SnackbarUtil.show({message: t(errorMessageKey(error))});
    }
  };

  return (
    <Popup tall title={collection.title} busy={saving} dismissable={!changed} onDismiss={close}
      actions={
        <PopupButton testID='save-picked-recipes' mode="contained" loading={saving} disabled={saving} onPress={save}>
          {t('screens.collections.donePicking', {count: selected.size})}
        </PopupButton>}>
      <Searchbar value={typed} onChangeText={setTyped} placeholder={t('screens.search.recipePlaceholder')} />
      {hints.length > 0 && <HintText>{hints.join(' ')}</HintText>}
      <SearchResults rows={rows} search={text} selected={selected} fixed={fixed}
        onRecipePress={({id}) => setChosenIds((ids) => toggledIn(ids, id))} />
    </Popup>
  );
});
