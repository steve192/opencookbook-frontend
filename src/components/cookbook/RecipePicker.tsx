import React, {useDeferredValue, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Keyboard} from 'react-native';
import {Searchbar} from 'react-native-paper';
import {useChangeCollectionRecipesMutation} from '../../api/endpoints/collections';
import {RecipeCollection} from '../../api/types/collections';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {toggledIn} from '../../helper/choices';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {resultRows, timeAndOwner} from '../../helper/recipeListRows';
import {searchRecipes} from '../../helper/recipeSearch';
import {useReadableRecipes} from '../../helper/useCookbook';
import {withPortal} from '../../helper/withPortal';
import {RecipeList} from '../RecipeList';
import {Popup, PopupButton} from '../Popup';

interface Props {
  collection: RecipeCollection;
  onClose: () => void;
}

// Ticks the recipes of a collection, out of every recipe you can read.
export const RecipePicker = withPortal(function RecipePicker({collection, onClose}: Props) {
  const {t} = useTranslation('translation');
  const recipes = useReadableRecipes();
  const [changeRecipes, {isLoading: saving}] = useChangeCollectionRecipesMutation();
  // Another device may change them meanwhile, which is not for this one to undo.
  const [idsBefore] = useState(collection.recipeIds);
  const [chosenIds, setChosenIds] = useState(idsBefore);
  const [typed, setTyped] = useState('');
  const text = useDeferredValue(typed);
  const rows = useMemo(() => resultRows(t, searchRecipes(recipes, text), timeAndOwner(t)), [t, recipes, text]);
  const selected = useMemo(() => new Set(chosenIds), [chosenIds]);

  // Android hands the focus of a removed field to the field at the top of the screen.
  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  const added = chosenIds.filter((id) => !idsBefore.includes(id));
  const removed = idsBefore.filter((id) => !selected.has(id));
  const changed = added.length > 0 || removed.length > 0;

  const save = () => {
    if (!changed) {
      close();
      return;
    }
    changeRecipes({id: collection.id, added, removed}).unwrap()
        .then(close, (error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };

  return (
    <Popup tall title={collection.title} busy={saving} dismissable={!changed} onDismiss={close}
      actions={
        <PopupButton testID='save-picked-recipes' mode="contained" loading={saving} disabled={saving} onPress={save}>
          {t('screens.collections.donePicking', {count: chosenIds.length})}
        </PopupButton>}>
      <Searchbar value={typed} onChangeText={setTyped} placeholder={t('screens.search.recipePlaceholder')} />
      <RecipeList rows={rows} selected={selected}
        onRecipePress={({id}) => setChosenIds((ids) => toggledIn(ids, id))} />
    </Popup>
  );
});
