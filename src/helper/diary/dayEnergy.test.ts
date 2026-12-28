import {describe, expect, it} from 'vitest';
import {dayEnergy} from './dayEnergy';
import {entry} from './testDiary';

const KCAL = new Map([[1, 457], [2, 665]]);

describe('a day of the week plan', () => {
  it('counts what was eaten and one serving of what is still open', () => {
    const energy = dayEnergy([entry('shakshuka', 500, {recipeId: 1, plannedMealId: 'a'})],
        [{plannedMealId: 'a', recipeId: 1}, {plannedMealId: 'b', recipeId: 2}], (id) => KCAL.get(id));
    expect(energy).toEqual({eaten: 500, stillPlanned: 665, incomplete: false});
  });

  it('says when a meal is left out', () => {
    expect(dayEnergy([], [{plannedMealId: 'a', recipeId: null}, {plannedMealId: 'b', recipeId: 9}], (id) => KCAL.get(id)))
        .toEqual({eaten: 0, stillPlanned: 0, incomplete: true});
  });
});
