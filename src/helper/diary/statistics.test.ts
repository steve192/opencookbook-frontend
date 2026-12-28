import XDate from 'xdate';
import {describe, expect, it} from 'vitest';
import {DiaryStatisticsDay} from '../../api/types/diary';
import {addDays} from './days';
import {NO_NUTRIENTS} from './entries';
import {average, bucketsOf, changesBetween, finishedDays, knownShare, periodOf, recipeShare, topSources} from './statistics';
import {entry} from './testDiary';

const TODAY = '2026-12-28';
const day = (key: string, energyKcal: number, fibre: number | null = null): DiaryStatisticsDay => ({
  day: key, nutrients: {...NO_NUTRIENTS, energyKcal, fibre}, knownForKcal: {...NO_NUTRIENTS, energyKcal, fibre: fibre === null ? 0 : energyKcal},
});
const days = (from: string, count: number, energyKcal: number, fibre: number) =>
  Array.from({length: count}, (_, index) => day(addDays(from, index), energyKcal, fibre));

describe('a period', () => {
  const today = new XDate(TODAY);

  it('is a whole week, a month or twelve months', () => {
    expect(periodOf('week', 0, today)).toEqual({from: '2026-12-28', to: '2027-01-03'});
    expect(periodOf('week', -1, today)).toEqual({from: '2026-12-21', to: '2026-12-27'});
    expect(periodOf('month', -10, today)).toEqual({from: '2026-02-01', to: '2026-02-28'});
    expect(periodOf('year', 0, today)).toEqual({from: '2026-01-01', to: '2026-12-31'});
    expect(periodOf('year', -1, today)).toEqual({from: '2025-01-01', to: '2025-12-31'});
  });

  it('starts right on the last day of a long month', () => {
    expect(periodOf('month', -1, new XDate('2026-12-31'))).toEqual({from: '2026-11-01', to: '2026-11-30'});
  });
});

describe('an average', () => {
  it('leaves out today and days that do not know the nutrient', () => {
    const all = [day('2026-12-26', 2000, 20), day('2026-12-27', 1000), day(TODAY, 100, 1)];
    const finished = finishedDays(all, TODAY);
    expect(average(finished, 'energyKcal')).toBe(1500);
    expect(average(finished, 'fibre')).toBe(20);
    expect(average([], 'fibre')).toBeNull();
    expect(knownShare(finished, 'fibre')).toBeCloseTo(2 / 3);
  });
});

describe('a chart', () => {
  it('has a gap where nothing was entered', () => {
    const period = {from: '2026-12-21', to: '2026-12-27'};
    expect(bucketsOf('week', period, [day('2026-12-22', 1900)], 'energyKcal').map(({value}) => value))
        .toEqual([null, 1900, null, null, null, null, null]);
  });

  it('of a year shows the average of each month', () => {
    const buckets = bucketsOf('year', {from: '2026-01-01', to: '2026-12-31'},
        [day('2026-02-01', 1000), day('2026-02-28', 2000), day('2026-12-31', 1800)], 'energyKcal');
    expect(buckets).toHaveLength(12);
    expect(buckets[1]).toEqual({from: '2026-02-01', value: 1500});
    expect(buckets[11].value).toBe(1800);
  });
});

describe('what was eaten', () => {
  const sources = [
    {last: entry('oats', 1), times: 3, nutrients: {...NO_NUTRIENTS, energyKcal: 300, fibre: 6}},
    {last: entry('soup', 1, {recipeId: 1}), times: 1, nutrients: {...NO_NUTRIENTS, energyKcal: 600, fibre: 2}},
  ];

  it('says how much came from recipes, and what a nutrient came from', () => {
    expect(recipeShare(sources)).toBeCloseTo(2 / 3);
    expect(topSources(sources, 'fibre').map(({source, share}) => [source.last.name, share])).toEqual([['oats', 0.75], ['soup', 0.25]]);
  });
});

describe('a change', () => {
  const statistics = (list: DiaryStatisticsDay[]) => ({days: list, sources: []});

  it('is only told when it is clear', () => {
    const before = statistics(days('2026-10-01', 14, 2000, 17));
    expect(changesBetween(before, statistics(days('2026-11-01', 14, 2100, 22)), TODAY)).toEqual([{nutrient: 'fibre', before: 17, now: 22}]);
  });

  it('needs two weeks of entries on both sides', () => {
    const before = statistics(days('2026-10-01', 13, 2000, 17));
    expect(changesBetween(before, statistics(days('2026-11-01', 14, 1000, 22)), TODAY)).toBeUndefined();
  });
});
