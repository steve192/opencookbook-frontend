import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Portal} from 'react-native-paper';
import {RecipeFilters} from '../../api/types/collections';
import {Cookbook} from '../../helper/cookbook';
import {FilterGroup, FilterOption, withIngredient} from '../../helper/recipeFilters';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {IngredientPicker} from '../IngredientPicker';
import {Popup} from '../Popup';
import {RemovableChip} from '../RemovableChip';
import {FilterGroupChoice} from './FilterGroupChoice';
import {iconOf} from './FilterOptionChips';
import {useIngredientFilter} from './useIngredientFilter';

/** The question being asked in a popup. */
export type AskedQuestion = FilterGroup | 'ingredients';

interface Props {
  cookbook: Cookbook;
  groups: FilterGroup[];
  filters: RecipeFilters;
  onChange: (filters: RecipeFilters) => void;
  isPointless: (option: FilterOption) => boolean;
  asked?: AskedQuestion;
  onAsk: (question?: AskedQuestion) => void;
}

// One button for each question. What was chosen takes its place, and opens the question again.
export const FilterBar = ({cookbook, groups, filters, onChange, isPointless, asked, onAsk}: Props) => {
  const {t} = useTranslation('translation');
  const ingredientFilter = useIngredientFilter(cookbook, filters, onChange);

  const question = (name: string, chosen: FilterOption[], open: () => void) => chosen.length === 0 ?
    <QuestionButton key={name} name={name} onPress={open} /> :
    chosen.map((option) => (
      <RemovableChip key={option.key} compact icon={iconOf(option)} name={option.label} onPress={open}
        onRemove={() => onChange(option.toggled(filters))} />
    ));

  const chosenIngredients = filters.ingredients.map((ingredient) => withIngredient(t, ingredient));

  return (
    <View style={[CentralStyles.chipRow, styles.bar]}>
      {groups.map((group) => question(
          t(group.name) as string, group.options.filter(({isOn}) => isOn(filters)), () => onAsk(group)))}
      {question(t('screens.search.ingredientName'), chosenIngredients, () => onAsk('ingredients'))}
      {asked && asked !== 'ingredients' &&
        <Portal>
          <Popup testID='filter-question' title={t(asked.key) as string} onDismiss={() => onAsk()}>
            <FilterGroupChoice group={asked} filters={filters} isPointless={isPointless} onChange={(changed) => {
              onChange(changed);
              onAsk();
            }} />
          </Popup>
        </Portal>}
      {asked === 'ingredients' &&
        <IngredientPicker {...ingredientFilter} onClose={() => onAsk()}
          chosenChips={<View style={CentralStyles.chipRow}>{chosenIngredients.map((option) => (
            <RemovableChip key={option.key} name={option.label} onRemove={() => onChange(option.toggled(filters))} />
          ))}</View>} />}
    </View>
  );
};

/** Half the gap to the row above and below. */
const TOUCH_MARGIN = {top: 4, bottom: 4};

const QuestionButton = ({name, onPress}: {name: string, onPress: () => void}) => {
  const {colors} = useAppTheme();
  return (
    <Button compact mode="outlined" icon="chevron-down" hitSlop={TOUCH_MARGIN} textColor={colors.onSurfaceVariant} onPress={onPress}
      style={styles.question} contentStyle={styles.questionContent} labelStyle={styles.questionLabel}>
      {name}
    </Button>
  );
};

const styles = StyleSheet.create({
  bar: {paddingHorizontal: 12, paddingVertical: 5},
  // As high as the chips beside it.
  question: {borderRadius: 16},
  questionContent: {flexDirection: 'row-reverse', height: 32},
  questionLabel: {marginVertical: 0},
});
