import {describe, expect, it} from 'vitest';
import {amountInFood, fitsFood} from './countUnits';
import {COUNT_UNITS, food} from './testDiary';

const fits = (unit: string | null, sized: Parameters<typeof food>[0]) => fitsFood(unit, food(sized), COUNT_UNITS);

describe('a unit fits a food', () => {
  it.each(['g', 'EL', 'something'])('always as %s, which does not depend on it', (unit) => {
    expect(fits(unit, {})).toBe(true);
  });

  it('as a can or pack only with a known package', () => {
    expect(fits('Dose', {})).toBe(false);
    expect(fits('Dose(n)', {packageSize: 400})).toBe(true);
    expect(fits('Dose/n', {packageSize: 400})).toBe(true);
    expect(fits('slice', {packageSize: 400})).toBe(false);
  });

  it('as a piece only where one has a size', () => {
    expect(fits('Scheiben', {portion: {kind: 'SLICE', amount: 40}})).toBe(true);
    expect(fits('', {})).toBe(false);
    expect(fits(null, {portions: [{unitKey: 'piece', grams: 90}]})).toBe(true);
    expect(fits('kleines Stück', {portions: [{unitKey: 'piece', grams: 90}]})).toBe(true);
  });

  it('by its exact word first', () => {
    const units = [{...COUNT_UNITS[0], words: ['Stick(s)']}, {...COUNT_UNITS[2], key: 'stalk', words: ['sticks']}];
    expect(fitsFood('sticks', food({portions: [{unitKey: 'stalk', grams: 40}]}), units)).toBe(true);
  });

  it('always while the units are not known', () => {
    expect(fitsFood('Dose', food({}), [])).toBe(true);
  });
});

describe('the recipe\'s amount', () => {
  const twoCans = {index: 0, name: 'canned tomatoes', amount: 2, unit: 'Dosen', grams: 800};

  it('is weighed, as a package may hold more or less than the recipe\'s can', () => {
    expect(amountInFood(twoCans, food({packageSize: 240}), COUNT_UNITS)).toEqual({amount: 800, unit: 'g'});
  });

  it('is counted where nobody knows its weight', () => {
    expect(amountInFood({...twoCans, grams: null}, food({packageSize: 240}), COUNT_UNITS)).toEqual({amount: 2, unit: 'Dosen'});
    expect(amountInFood({...twoCans, grams: null}, food({}), COUNT_UNITS)).toBeUndefined();
  });

  it('stays as it is written in slices of the food', () => {
    expect(amountInFood({...twoCans, unit: 'Scheiben'}, food({portion: {kind: 'SLICE', amount: 40}}), COUNT_UNITS)).toEqual({amount: 2, unit: 'Scheiben'});
  });
});
