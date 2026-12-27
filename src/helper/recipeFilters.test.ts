import {TFunction} from 'i18next';
import {describe, expect, it} from 'vitest';
import {RecipeCollection} from '../api/types/collections';
import {filterGroups, FilterSources, withIngredient} from './recipeFilters';
import {NO_FILTERS} from './recipeSearch';

const t = ((key: string) => key) as unknown as TFunction;
const byHand = {id: 7, title: 'Gäste', rule: null} as RecipeCollection;
const automatic = {id: 8, title: 'Schnell', rule: NO_FILTERS} as RecipeCollection;
const EVERYTHING: FilterSources = {collections: [byHand, automatic], personal: true, nutrition: true};

const keysOf = (sources: Partial<FilterSources>) =>
  filterGroups(t, {...EVERYTHING, ...sources}).flatMap(({options}) => options).map(({key}) => key);

describe('what recipes can be filtered by', () => {
  it('has only collections filled by hand', () => {
    expect(keysOf({}).filter((key) => key.startsWith('collection'))).toEqual(['collection-7']);
  });

  it('leaves out what a server does not know', () => {
    expect(keysOf({personal: false})).not.toContain('favourite');
    expect(keysOf({nutrition: false}).some((key) => key.startsWith('maxCalories'))).toBe(false);
    expect(filterGroups(t, {collections: [], personal: true, nutrition: false})).toHaveLength(2);
  });

  it('turns every filter on and off again', () => {
    filterGroups(t, EVERYTHING).flatMap(({options}) => options).concat(withIngredient(t, 'Kürbis')).forEach((option) => {
      const on = option.toggled(NO_FILTERS);
      expect(option.isOn(NO_FILTERS)).toBe(false);
      expect(option.isOn(on)).toBe(true);
      expect(option.toggled(on)).toEqual(NO_FILTERS);
    });
  });

  it('keeps one time, the last chosen', () => {
    const [{options: [quarter, half]}] = filterGroups(t, EVERYTHING);
    expect(half.toggled(quarter.toggled(NO_FILTERS)).maxMinutes).toBe(30);
  });
});
