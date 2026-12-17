import {describe, expect, it} from 'vitest';
import {searchByName} from './nameSearch';

const names = ['Tomato paste', 'Cherry tomatoes', 'Möhren', 'Tomatoes', 'Canned tomatoes', 'Eggs'];
const found = (typed: string) => searchByName(names.map((name) => ({name})), typed, (item) => item.name)
    .map((item) => item.name);

describe('searchByName', () => {
  it('puts names starting with the text before names containing it', () => {
    expect(found('tom')).toEqual(['Tomato paste', 'Tomatoes', 'Canned tomatoes', 'Cherry tomatoes']);
  });

  it('lists everything alphabetically while nothing is typed', () => {
    expect(found(' ')).toEqual(['Canned tomatoes', 'Cherry tomatoes', 'Eggs', 'Möhren', 'Tomato paste', 'Tomatoes']);
  });

  it('ignores case, accents and spaces around the text', () => {
    expect(found(' MOHR ')).toEqual(['Möhren']);
  });

  it('finds nothing that is not there', () => {
    expect(found('saffron')).toEqual([]);
  });
});
