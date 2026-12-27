import {TFunction} from 'i18next';
import {describe, expect, it} from 'vitest';
import {lastCookedShort, lastCookedText} from './lastCooked';

const t = ((key: string, values?: {when?: string, count?: number}) =>
  values?.when ?? (values ? `${key} ${values.count}` : key)) as unknown as TFunction;

describe('lastCookedText', () => {
  it.each([
    [undefined, 'cooked.never'],
    ['2026-12-28', 'cooked.today'],
    ['2026-12-27', 'cooked.today'],
    ['2026-12-26', 'cooked.yesterday'],
    ['2026-12-14', 'cooked.daysAgo 13'],
    ['2026-12-13', 'cooked.weeksAgo 2'],
    ['2026-10-29', 'cooked.weeksAgo 8'],
    ['2026-10-28', 'cooked.monthsAgo 2'],
    ['2024-12-20', 'cooked.yearsAgo 2'],
  ])('says for %s: %s', (day, text) => {
    expect(lastCookedText(t, day, '2026-12-27')).toBe(text);
  });
});

describe('lastCookedShort', () => {
  it('says how long ago', () => {
    expect(lastCookedShort(t, '2026-12-13', '2026-12-27')).toBe('cooked.weeksAgo 2');
  });
});
