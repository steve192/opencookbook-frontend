import React from 'react';
import {useTranslation} from 'react-i18next';
import {SegmentedButtons} from 'react-native-paper';
import {RecipeFilters} from '../../api/types/collections';
import {FilterGroup, FilterOption} from '../../helper/recipeFilters';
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
  return (
    <>
      <FilterOptionChips options={group.options} filters={filters} isPointless={isPointless}
        onToggle={(option) => onChange(option.toggled(filters))} />
      {group.key === 'screens.collections.title' && filters.collectionIds.length > 1 &&
        <SegmentedButtons density="small" value={filters.inEveryCollection ? 'every' : 'any'}
          onValueChange={(value) => onChange({...filters, inEveryCollection: value === 'every'})}
          buttons={[
            {value: 'any', label: t('screens.collections.inAny')},
            {value: 'every', label: t('screens.collections.inEvery')},
          ]} />}
    </>
  );
};
