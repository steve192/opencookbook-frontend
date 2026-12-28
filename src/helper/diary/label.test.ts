import {describe, expect, it} from 'vitest';
import {addsUp, isComplete, labelProblem} from './label';

const muesli = {energyKcal: 448, fat: 16, saturatedFat: 2, carbohydrates: 61, sugar: 15, fibre: 8, protein: 10, salt: 0.1};

describe('a label', () => {
  it('may leave out fibre only', () => {
    expect(isComplete({...muesli, fibre: undefined})).toBe(true);
    expect(isComplete({...muesli, salt: undefined})).toBe(false);
  });

  it('that is right has no problem', () => {
    expect(labelProblem(muesli, 'GRAM')).toBeUndefined();
    expect(addsUp(muesli)).toBe(true);
  });

  it.each([
    ['tooMuchEnergy', {energyKcal: 901}],
    ['saturatedAboveFat', {saturatedFat: 17}],
    ['sugarAboveCarbohydrates', {sugar: 62}],
    ['tooMuchAltogether', {protein: 30}],
  ])('can not say %s', (problem, typo) => {
    expect(labelProblem({...muesli, ...typo}, 'GRAM')).toBe(problem);
  });

  it('of a syrup may hold more than 100 g in 100 ml', () => {
    expect(labelProblem({...muesli, carbohydrates: 90}, 'MILLILITRE')).toBeUndefined();
  });

  it('with energy far off is asked about, small numbers are not', () => {
    expect(addsUp({...muesli, energyKcal: 844})).toBe(false);
    expect(addsUp({energyKcal: 2, fat: 0, saturatedFat: 0, carbohydrates: 0.2, sugar: 0, protein: 0.1, salt: 0})).toBe(true);
  });
});
