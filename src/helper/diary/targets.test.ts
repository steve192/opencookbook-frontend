import {describe, expect, it} from 'vitest';
import {DiaryMeal} from '../../api/types/diary';
import {DIARY_MEALS} from './entries';
import {
  averageTargetOn, dividedLike, mealTargetOf, mostWeekendExtra, sharedAmong, splitAmong, splitOf, targetOn, UNDIVIDED, usualWeekendExtra, weekOf,
  withShare,
} from './targets';

const ALL = DIARY_MEALS;
const EVENING = splitAmong('EVENING', ALL);

const amounts = (energyKcal: number | null) => ({energyKcal, protein: 100, carbohydrates: null, fat: 60});
const target = (validFrom: string, energyKcal: number, weekendExtraPercent = 0) => ({...amounts(energyKcal), validFrom, weekendExtraPercent});

describe('the target of a day', () => {
  it('is the one that counted then', () => {
    const targets = [target('2026-12-01', 2000), target('2026-12-20', 1800)];
    expect(targetOn(targets, '2026-11-30')).toBeUndefined();
    expect(targetOn(targets, '2026-12-19')?.energyKcal).toBe(2000);
    expect(targetOn(targets, '2026-12-20')?.energyKcal).toBe(1800);
  });

  it('is higher at a weekend, and lower on the other days', () => {
    const targets = [target('2026-12-01', 2000, 20)];
    expect(['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'].map((day) => targetOn(targets, day)?.energyKcal))
        .toEqual([1890, 2270, 2270, 1890]);
    expect(targetOn(targets, '2026-12-19')).toMatchObject({protein: 114, carbohydrates: null});
    expect(averageTargetOn(targets, '2026-12-19')?.energyKcal).toBe(2000);
  });

  it('stays as it was typed where every day is alike, also from a server that knows no weekend', () => {
    expect(targetOn([{...amounts(1999), validFrom: '2026-12-01'}], '2026-12-19')).toMatchObject(amounts(1999));
  });

  it.each([[2000, 20], [2350, 45], [1500, 5], [3000, 100]])('adds up to the same week for %i kcal and %i %%', (energyKcal, extra) => {
    const {weekday, weekend} = weekOf(amounts(energyKcal), extra);
    expect(Math.abs(5 * weekday.energyKcal! + 2 * weekend.energyKcal! - 7 * energyKcal)).toBeLessThanOrEqual(35);
    expect(weekend.energyKcal! / weekday.energyKcal!).toBeCloseTo(1 + extra / 100, 1);
  });
});

describe('more at the weekend', () => {
  it('leaves enough for the other days', () => {
    expect([null, 1200, 1300, 2000].map(mostWeekendExtra)).toEqual([0, 0, 25, 100]);
    expect([1200, 1230, 2000].map(usualWeekendExtra)).toEqual([0, 5, 20]);
  });
});

describe('a target divided into meals', () => {
  it('gives each its share of everything', () => {
    const divided = {...amounts(2000), mealShares: EVENING};
    expect(mealTargetOf(divided, 'DINNER', ALL)).toEqual({energyKcal: 800, protein: 40, carbohydrates: null, fat: 24});
    expect(mealTargetOf(divided, 'SNACK', ALL)?.energyKcal).toBe(200);
  });

  it('gives nothing where it is not divided, has no calories or the meal is skipped', () => {
    expect(mealTargetOf(undefined, 'LUNCH', ALL)).toBeUndefined();
    expect(mealTargetOf(amounts(2000), 'LUNCH', ALL)).toBeUndefined();
    expect(mealTargetOf({...amounts(null), mealShares: splitAmong('EVEN', ALL)}, 'LUNCH', ALL)).toBeUndefined();
    expect(mealTargetOf({...amounts(2000), mealShares: {breakfast: 0, lunch: 50, dinner: 50, snack: 0}}, 'BREAKFAST', ALL)).toBeUndefined();
  });

  it('knows the usual ways, each a whole day', () => {
    for (const split of ['EVEN', 'MORNING', 'EVENING'] as const) {
      const shares = splitAmong(split, ALL);
      expect(splitOf({...shares}, ALL)).toBe(split);
      expect(shares.breakfast + shares.lunch + shares.dinner + shares.snack).toBe(100);
    }
  });

  it('goes to the meals somebody eats, and is still a whole day', () => {
    const noSnack: DiaryMeal[] = ['BREAKFAST', 'LUNCH', 'DINNER'];
    expect(sharedAmong(EVENING, noSnack)).toEqual({breakfast: 22, lunch: 33, dinner: 45, snack: 0});
    expect(splitOf(EVENING, noSnack)).toBe('EVENING');
    expect(mealTargetOf({...amounts(2000), mealShares: EVENING}, 'SNACK', noSnack)).toBeUndefined();
    expect(mealTargetOf({...amounts(2000), mealShares: EVENING}, 'DINNER', noSnack)?.energyKcal).toBe(900);
    expect(sharedAmong({breakfast: 0, lunch: 0, dinner: 100, snack: 0}, ['BREAKFAST', 'LUNCH']))
        .toEqual({breakfast: 50, lunch: 50, dinner: 0, snack: 0});
  });

  it('takes what one meal gets more from the snacks, as long as they have some', () => {
    const changed = withShare(EVENING, 'BREAKFAST', 5, 'SNACK')!;
    expect(changed).toEqual({breakfast: 25, lunch: 30, dinner: 40, snack: 5});
    expect(splitOf(changed, ALL)).toBeUndefined();
    expect(withShare({...changed, breakfast: 30, snack: 0}, 'LUNCH', 5, 'SNACK')).toBeUndefined();
    expect(withShare({breakfast: 0, lunch: 40, dinner: 40, snack: 20}, 'BREAKFAST', -5, 'SNACK')).toBeUndefined();
  });
});

describe('a new target', () => {
  it('is divided like the last, with as much at the weekend as it allows', () => {
    const division = {mealShares: splitAmong('MORNING', ALL), weekendExtraPercent: 40};
    expect(dividedLike(amounts(2000), division)).toEqual({...amounts(2000), ...division});
    expect(dividedLike(amounts(1300), division).weekendExtraPercent).toBe(25);
    expect(dividedLike(amounts(null), UNDIVIDED)).toEqual({...amounts(null), ...UNDIVIDED});
  });
});
