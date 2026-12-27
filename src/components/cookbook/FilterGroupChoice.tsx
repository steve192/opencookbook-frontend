import React from 'react';
import {useTranslation} from 'react-i18next';
import {SegmentedButtons} from 'react-native-paper';
import {RecipeFilters} from '../../api/types/collections';
import {FilterGroup, FilterOption} from '../../helper/recipeFilters';
import {HintText} from '../QuestionSection';
import {FilterOptionChips} from './FilterOptionChips';

interface Props {
  group: FilterGroup;
  filters: RecipeFilters;
  onChange: (filters: RecipeFilters) => void;
  isPointless?: (option: FilterOption) => boolean;
}

// The options of one question, and how several collections count together.
export const FilterGroupChoice = ({group, filters, onChange, isPointless}: Props) => {
  const {t} = useTranslation('translation');
  const chosenCount = group.options.filter(({isOn}) => isOn(filters)).length;
  // "All of them" has no meaning where one option stands for the collections of several people.
  const canAskForAll = group.key === 'screens.collections.title' && chosenCount > 1 &&
    chosenCount === filters.collectionIds.length;
  return (
    <>
      {group.hint && <HintText>{t(group.hint) as string}</HintText>}
      <FilterOptionChips options={group.options} filters={filters} isPointless={isPointless}
        onToggle={(option) => onChange(option.toggled(filters))} />
      {canAskForAll &&
        <SegmentedButtons density="small" value={filters.inEveryCollection ? 'every' : 'any'}
          onValueChange={(value) => onChange({...filters, inEveryCollection: value === 'every'})}
          buttons={[
            {value: 'any', label: t('screens.collections.inAny')},
            {value: 'every', label: t('screens.collections.inEvery')},
          ]} />}
    </>
  );
};
