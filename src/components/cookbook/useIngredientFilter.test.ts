// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {useState} from 'react';
import {afterEach, expect, it, vi} from 'vitest';
import {Cookbook} from '../../helper/cookbook';
import {NO_FILTERS} from '../../helper/recipeSearch';
import {useIngredientFilter} from './useIngredientFilter';

vi.mock('react-i18next', () => ({useTranslation: () => ({t: (key: string) => key})}));
afterEach(cleanup);

const COOKBOOK = {searched: [{ingredients: [{name: 'Tomate'}, {name: 'Reis'}]}]} as unknown as Cookbook;

it('takes an ingredient written differently for the same one', () => {
  const {result} = renderHook(() => {
    const [filters, setFilters] = useState({...NO_FILTERS, ingredients: ['tomate']});
    return {filters, ...useIngredientFilter(COOKBOOK, filters, setFilters)};
  });
  const {ingredients, chosenIds} = result.current;

  expect(ingredients.map(({name}) => name)).toEqual(['Tomate', 'Reis']);
  expect(chosenIds).toEqual([0]);

  act(() => result.current.onToggle(0));
  expect(result.current.filters.ingredients).toEqual([]);
});
