import {describe, expect, it} from 'vitest';
import {searchIngredients} from './ingredientSearch';

const ingredients = ['Tomato paste', 'Cherry tomatoes', 'Möhren', 'Tomatoes', 'Canned tomatoes', 'Eggs']
    .map((name, id) => ({id, name, nutrientsEnergy: null}) as unknown as Parameters<typeof searchIngredients>[0][number]);
const found = (typed: string) => searchIngredients(ingredients, typed).map((ingredient) => ingredient.name);

describe('searchIngredients', () => {
  it('puts names starting with the text before names containing it', () => {
    expect(found('tom')).toEqual(['Tomato paste', 'Tomatoes', 'Canned tomatoes', 'Cherry tomatoes']);
  });

  it('lists everything alphabetically while nothing is typed', () => {
    expect(found(' ')).toEqual(['Canned tomatoes', 'Cherry tomatoes', 'Eggs', 'Möhren', 'Tomato paste', 'Tomatoes']);
  });

  it('ignores case, accents and spaces around the text', () => {
    expect(found(' MOHR ')).toEqual(['Möhren']);
  });

  it('finds nothing for something the cook does not have', () => {
    expect(found('saffron')).toEqual([]);
  });
});
