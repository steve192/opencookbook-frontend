import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet} from 'react-native';
import {List, Searchbar, Text} from 'react-native-paper';
import {useSearchCatalogueQuery} from '../api/endpoints/catalogue';
import {useLinkIngredientMutation} from '../api/endpoints/nutrition';
import {errorMessageKey} from '../helper/apiErrorMessage';
import {formatNutrient} from '../helper/nutrition';
import {withPortal} from '../helper/withPortal';
import {useAppTheme} from '../styles/CentralStyles';
import {AppScrollView} from './AppScrollView';
import {shownLanguage} from '../i18n/languages';
import {Popup, PopupButton} from './Popup';

const SEARCH_DELAY_MS = 300;

interface Props {
  ingredientId: number;
  ingredientName: string;
  onDismiss: () => void;
  onLinked: () => void;
}

// Links the ingredient, not the line: the choice applies to every recipe using it.
export const IngredientLinkDialog = withPortal(function IngredientLinkDialog(props: Props) {
  const {t, i18n} = useTranslation('translation');
  const theme = useAppTheme();

  const [query, setQuery] = useState(props.ingredientName);
  const [searched, setSearched] = useState(props.ingredientName.trim());
  const search = useSearchCatalogueQuery({q: searched}, {skip: searched === ''});
  const foods = searched === '' ? [] : search.data ?? [];
  const searching = search.isFetching;
  const [linkIngredient, {isLoading: saving}] = useLinkIngredientMutation();
  // Shown inside the dialog: a snackbar would be hidden behind it.
  const [linkFailure, setLinkFailure] = useState<string>();
  const failure = linkFailure ??
    (search.error ? t(errorMessageKey(search.error, 'nutrition.link.searchFailed')) : undefined);

  useEffect(() => {
    const timer = setTimeout(() => setSearched(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const link = async (catalogueFoodId: number | null) => {
    setLinkFailure(undefined);
    try {
      await linkIngredient({ingredientId: props.ingredientId, catalogueFoodId}).unwrap();
      props.onLinked();
    } catch (e) {
      setLinkFailure(t(errorMessageKey(e, 'nutrition.link.failed')));
    }
  };

  return (
    <Popup testID='ingredient-link-dialog' tall title={t('nutrition.link.title', {ingredient: props.ingredientName})}
      busy={saving} onDismiss={props.onDismiss}
      actions={
        <PopupButton testID='ingredient-link-exclude' loading={saving} disabled={saving} onPress={() => link(null)}>
          {t('nutrition.link.excludeButton')}
        </PopupButton>}>
      <Searchbar
        testID='ingredient-link-search'
        placeholder={t('nutrition.link.searchPlaceholder')}
        value={query}
        onChangeText={setQuery}
        loading={searching} />
      <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
        {t('nutrition.link.appliesEverywhere')}
      </Text>
      {failure && <Text style={{color: theme.colors.error}}>{failure}</Text>}
      <AppScrollView keyboardShouldPersistTaps="handled">
        {foods.length === 0 && !searching && query.trim() !== '' &&
            <Text style={[styles.noResults, {color: theme.colors.onSurfaceVariant}]}>{t('nutrition.link.noResults')}</Text>
        }
        {foods.map((food) => (
          <List.Item
            key={food.id}
            testID='ingredient-link-result'
            disabled={saving}
            title={food.displayName}
            titleNumberOfLines={2}
            description={[
                food.sourceName !== food.displayName ? food.sourceName : null,
                food.energyKcal === null ? null :
                  t('nutrition.link.per100g', {energy: formatNutrient(food.energyKcal, 'kcal', shownLanguage(i18n))}),
            ].filter(Boolean).join(' · ')}
            descriptionNumberOfLines={2}
            onPress={() => link(food.id)} />
        ))}
      </AppScrollView>
    </Popup>
  );
});

const styles = StyleSheet.create({
  noResults: {
    padding: 16,
  },
});
