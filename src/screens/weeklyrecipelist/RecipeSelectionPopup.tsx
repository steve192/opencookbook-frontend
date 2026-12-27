import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, List, Text, TextInput} from 'react-native-paper';
import XDate from 'xdate';
import {iconSide} from '../../components/listSides';
import {OptionCard} from '../../components/OptionCard';
import {Recipe} from '../../api/types/recipes';
import {LEFTOVERS_ICON} from '../../helper/leftovers';
import {formatWeekdayAndDate} from '../../helper/weekplan';
import {LEFTOVER_DAYS, LeftoverSource} from '../../helper/weekplanDay';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {shownLanguage} from '../../i18n/languages';
import {OVERVIEW, RecipeChoice, RecipeView} from './RecipeChoice';
import {Popup} from '../../components/Popup';

interface Props {
  visible: boolean;
  /** The day being planned, shown as the header subtitle */
  dayLabel?: string;
  /** For a household plan only its cookbook is offered, so every member can open the meal. */
  householdId?: string | null;
  onClose: () => void;
  onRecipeSelected: (recipe: Pick<Recipe, 'id' | 'title'>) => void;
  onSimpleRecipeSelected: (name: string) => void;
  /** Recipes cooked in the week before, in the same plan. */
  leftoverSources: LeftoverSource[];
  onLeftoversSelected: (source: LeftoverSource) => void;
}

type SelectionType = 'simple' | 'normal' | 'leftovers';

export const RecipeSelectionPopup = withPortal(function RecipeSelectionPopup(props: Props) {
  const [selectionType, setSelectionType] = useState<SelectionType>();
  const [recipeView, setRecipeView] = useState<RecipeView>(OVERVIEW);
  const [simpleRecipeName, setSimpleRecipeName] = useState('');

  const {t, i18n} = useTranslation('translation');
  const theme = useAppTheme();

  useEffect(() => {
    setSelectionType(undefined);
    setRecipeView(OVERVIEW);
    setSimpleRecipeName('');
  }, [props.visible]);

  // One step back at a time: out of a collection or the search, then out of the chosen mode, and
  // only the explicit close button dismisses the whole popup. Previously the
  // back action existed only while inside a collection, so the other steps
  // were one-way.
  const goBack = () => {
    if (recipeView.kind !== 'overview') {
      setRecipeView(OVERVIEW);
      return;
    }
    setSelectionType(undefined);
  };

  const headerTitle = () => {
    if (recipeView.kind === 'collection') return recipeView.title;
    if (recipeView.kind === 'search') return t('screens.search.title');
    if (selectionType === 'normal') return t('screens.recipeselectionpopup.normal');
    if (selectionType === 'simple') return t('screens.recipeselectionpopup.simple');
    if (selectionType === 'leftovers') return t('screens.recipeselectionpopup.leftovers');
    return t('screens.recipeselectionpopup.title');
  };

  const renderContent = () => {
    if (selectionType === 'normal') {
      return (
        <RecipeChoice
          view={recipeView}
          onViewChange={setRecipeView}
          householdId={props.householdId ?? undefined}
          onRecipePress={props.onRecipeSelected} />
      );
    }

    if (selectionType === 'simple') {
      return (
        <View style={styles.simple}>
          <TextInput
            value={simpleRecipeName}
            onChangeText={setSimpleRecipeName}
            label={t('screens.recipeselectionpopup.simplerecipeinput')}
            autoFocus={true}
            multiline={true} />
          <Button
            mode="contained"
            icon="check"
            disabled={simpleRecipeName.trim().length === 0}
            onPress={() => props.onSimpleRecipeSelected(simpleRecipeName.trim())}>
            {t('screens.recipeselectionpopup.savesimplerecipe')}
          </Button>
        </View>
      );
    }

    if (selectionType === 'leftovers') {
      return (
        <View>
          {props.leftoverSources.length === 0 &&
            <Text variant="bodyMedium">{t('screens.recipeselectionpopup.noLeftovers', {days: LEFTOVER_DAYS})}</Text>}
          {props.leftoverSources.map((source) => (
            <List.Item
              key={`${source.cookedOn}-${source.recipeId}`}
              title={source.title}
              description={t('screens.recipeselectionpopup.cookedOn',
                  {day: formatWeekdayAndDate(new XDate(source.cookedOn), shownLanguage(i18n))})}
              left={iconSide(LEFTOVERS_ICON)}
              onPress={() => props.onLeftoversSelected(source)} />
          ))}
        </View>
      );
    }

    return (
      <View style={styles.modeChooser}>
        <OptionCard icon="book-open-variant" title={t('screens.recipeselectionpopup.normal')}
          description={t('screens.recipeselectionpopup.normaldescription')}
          onPress={() => setSelectionType('normal')} />
        <OptionCard icon="lightning-bolt-outline" title={t('screens.recipeselectionpopup.simple')}
          description={t('screens.recipeselectionpopup.simpledescription')}
          onPress={() => setSelectionType('simple')} />
        <OptionCard icon={LEFTOVERS_ICON} title={t('screens.recipeselectionpopup.leftovers')}
          description={t('screens.recipeselectionpopup.leftoversdescription', {days: LEFTOVER_DAYS})}
          onPress={() => setSelectionType('leftovers')} />
      </View>
    );
  };

  return (
    <Popup visible={props.visible} title={headerTitle()} tall={selectionType === 'normal'} onDismiss={props.onClose}
      onBack={selectionType === undefined ? undefined : goBack}>
      {props.dayLabel ?
        <View style={styles.dayContext}>
          <Icon source="calendar-outline" size={16} color={theme.colors.onSurfaceVariant} />
          <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
            {props.dayLabel}
          </Text>
        </View> :
        null}
      {renderContent()}
    </Popup>
  );
});

const styles = StyleSheet.create({
  dayContext: {flexDirection: 'row', alignItems: 'center', gap: 6},
  modeChooser: {gap: 12},
  simple: {gap: 16},
});
