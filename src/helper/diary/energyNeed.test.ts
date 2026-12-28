import {describe, expect, it} from 'vitest';
import {Activity, Body, energyNeed, isAdultBody, isAllowedKcal, goalsFor, kcalFor, targetWithProtein} from './energyNeed';

const woman: Body = {sex: 'FEMALE', age: 30, heightCm: 168, weightKg: 62};

describe('the energy somebody needs', () => {
  it.each<[Body, Activity, number]>([
    [woman, 'SITTING', 2062],
    [woman, 'ON_THE_MOVE', 2364],
    [{sex: 'FEMALE', age: 65, heightCm: 162, weightKg: 68}, 'SITTING', 1852],
    [{sex: 'MALE', age: 30, heightCm: 182, weightKg: 80}, 'SITTING', 2739],
    [{sex: 'MALE', age: 45, heightCm: 180, weightKg: 100}, 'ON_THE_MOVE', 3282],
    [{sex: 'MALE', age: 65, heightCm: 176, weightKg: 82}, 'VERY_ACTIVE', 3093],
  ])('of %o, %s, is %i kcal', (body, activity, kcal) => {
    expect(Math.round(energyNeed(body, activity))).toBe(kcal);
  });

  it('is rounded to 50 kcal, and 500 less to lose weight', () => {
    expect(kcalFor(woman, 'SITTING', 'KEEP')).toBe(2050);
    expect(kcalFor(woman, 'SITTING', 'LOSE')).toBe(1550);
    expect(kcalFor(woman, 'SITTING', 'TRACK')).toBeNull();
  });

  it('never goes below 1,200 kcal', () => {
    expect(kcalFor({sex: 'FEMALE', age: 80, heightCm: 145, weightKg: 48}, 'SITTING', 'LOSE')).toBe(1200);
    expect(isAllowedKcal(1199)).toBe(false);
    expect(isAllowedKcal(1200)).toBe(true);
  });

  it('is only worked out for adults', () => {
    expect(isAdultBody({...woman, age: 17})).toBe(false);
    expect(isAdultBody({...woman, age: 18})).toBe(true);
    expect(isAdultBody({...woman, sex: undefined})).toBe(false);
  });

  it('offers losing weight only to somebody who does not weigh little already', () => {
    expect(goalsFor(woman)).toContain('LOSE');
    expect(goalsFor({...woman, weightKg: 55})).toEqual(['KEEP', 'TRACK']);
    expect(goalsFor({...woman, age: 72, weightKg: 61})).toEqual(['KEEP', 'TRACK']);
  });

  it('gives the energy protein and fat leave to carbohydrates', () => {
    expect(targetWithProtein(2000, 49.6)).toEqual({energyKcal: 2000, protein: 50, fat: 67, carbohydrates: 300});
  });
});
