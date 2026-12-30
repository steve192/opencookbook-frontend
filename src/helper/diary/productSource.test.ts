import {describe, expect, it} from 'vitest';
import {FoodOrProduct} from '../../api/types/diary';
import {productSource} from './productSource';

const own = {name: 'Ours'} as FoodOrProduct;
const corrected = {name: 'Ours, corrected'} as FoodOrProduct;
const openFoodFacts = {name: 'Theirs'} as FoodOrProduct;

describe('who describes a scanned package', () => {
  it('is us where Open Food Facts does not know it', () => {
    expect(productSource({own, openFoodFacts: undefined}, undefined, undefined)).toBe('own');
  });

  it('is asked, also where only Open Food Facts knows it', () => {
    expect(productSource({own, openFoodFacts}, undefined, undefined)).toBeUndefined();
    expect(productSource({own: undefined, openFoodFacts}, undefined, undefined)).toBeUndefined();
  });

  it('is what the person chose, whatever somebody else changes meanwhile', () => {
    expect(productSource({own, openFoodFacts}, 'openFoodFacts', undefined)).toBe('openFoodFacts');
    expect(productSource({own: corrected, openFoodFacts}, 'openFoodFacts', undefined)).toBe('openFoodFacts');
  });

  it('is us once the person entered or corrected it', () => {
    expect(productSource({own, openFoodFacts}, undefined, {own: undefined})).toBe('own');
    expect(productSource({own: corrected, openFoodFacts}, 'openFoodFacts', {own})).toBe('own');
  });

  it('stays as it was where the person left the form without saving', () => {
    expect(productSource({own, openFoodFacts}, 'openFoodFacts', {own})).toBe('openFoodFacts');
    expect(productSource({own: undefined, openFoodFacts}, undefined, {own: undefined})).toBeUndefined();
  });
});
