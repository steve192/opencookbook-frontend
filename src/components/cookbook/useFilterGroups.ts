import {useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {Cookbook} from '../../helper/cookbook';
import {filterGroups} from '../../helper/recipeFilters';
import {useServerWithoutCollections} from '../../helper/useCookbook';

/**
 * @param {Cookbook} cookbook the cookbook searched
 * @return {FilterGroup[]} what its recipes can be filtered by
 */
export const useFilterGroups = (cookbook: Cookbook) => {
  const {t} = useTranslation('translation');
  const personal = !useServerWithoutCollections();
  return useMemo(() => filterGroups(t, {
    collections: cookbook.collections.flatMap(({collections}) => collections),
    personal,
    nutrition: cookbook.searched.some(({recipe}) => recipe.nutrition),
  }), [t, cookbook, personal]);
};
