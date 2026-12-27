import {describe, expect, it} from 'vitest';
import {Nutrients} from '../api/types/nutrition';
import {macroStylesOf} from './macroStyles';

const stylesOf = ([carbohydrates, fat, protein]: readonly (number | null)[]) =>
  macroStylesOf({carbohydrates, fat, protein} as Nutrients);

// The same limits as the server's NutritionFitTest.
describe('the styles a recipe is of', () => {
  it.each([
    ['LOW_CARB', [26, 0, 74], [27, 0, 73]],
    ['LOW_FAT', [63, 12, 0], [62, 12, 0]],
    ['HIGH_PROTEIN', [80, 0, 20], [81, 0, 19]],
  ] as const)('%s is a share of the energy', (style, justIn, justOut) => {
    expect(stylesOf(justIn)).toContain(style);
    expect(stylesOf(justOut)).not.toContain(style);
  });

  it('are none without any energy', () => {
    expect(stylesOf([null, null, 0])).toEqual([]);
  });
});
