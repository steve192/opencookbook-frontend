import React from 'react';
import {useTranslation} from 'react-i18next';
import {RecipeFilters} from '../../api/types/collections';
import {Cookbook} from '../../helper/cookbook';
import {IngredientChips} from '../IngredientChips';
import {QuestionSection} from '../QuestionSection';
import {FilterGroupChoice} from './FilterGroupChoice';
import {useFilterGroups} from './useFilterGroups';
import {useIngredientFilter} from './useIngredientFilter';

interface Props {
  cookbook: Cookbook;
  filters: RecipeFilters;
  onChange: (filters: RecipeFilters) => void;
}

// Every filter at once, for a collection that fills itself.
export const FilterQuestions = ({cookbook, filters, onChange}: Props) => {
  const {t} = useTranslation('translation');
  const groups = useFilterGroups(cookbook);
  const ingredientFilter = useIngredientFilter(cookbook, filters, onChange);
  return (
    <>
      {groups.map((group) => (
        <QuestionSection key={group.key} title={t(group.key) as string}>
          <FilterGroupChoice group={group} filters={filters} onChange={onChange} />
        </QuestionSection>
      ))}
      <QuestionSection title={t('nutrition.ingredients')}>
        <IngredientChips {...ingredientFilter} addLabel={t('screens.planning.addIngredients')} />
      </QuestionSection>
    </>
  );
};
