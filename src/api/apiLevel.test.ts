import {describe, expect, it} from 'vitest';
import {APP_API_LEVEL, mismatchWith, SERVER_API_LEVELS} from './apiLevel';

interface Level {
  level: number;
  added: string;
}

// Old servers are served while fewer newer levels exist than this, or while the next level is
// younger than KEPT_MONTHS, measured to the newest level.
const KEPT_LEVELS = 5;
const KEPT_MONTHS = 1;

// Clamped to the month's last day, as Java's LocalDate does: Jan 31 plus a month is Feb 28.
const monthsLater = (date: string, months: number): Date => {
  const later = new Date(date);
  const day = later.getUTCDate();
  later.setUTCMonth(later.getUTCMonth() + months);
  if (later.getUTCDate() !== day) {
    later.setUTCDate(0);
  }
  return later;
};

const expired = (levels: readonly Level[]): number[] => {
  const newest = new Date(levels[levels.length - 1].added);
  return levels
      .filter((_level, i) => levels.length - 1 - i >= KEPT_LEVELS &&
        monthsLater(levels[i + 1].added, KEPT_MONTHS) <= newest)
      .map((level) => level.level);
};

const levels = (count: number, monthsApart: number): Level[] =>
  Array.from({length: count}, (_unused, i) => ({
    level: i + 1,
    added: monthsLater('2027-01-01', i * monthsApart).toISOString().slice(0, 10),
  }));

describe('server API levels', () => {
  it('ascend by one and never get older', () => {
    SERVER_API_LEVELS.slice(1).forEach((current, i) => {
      const previous = SERVER_API_LEVELS[i];
      expect(current.level).toBe(previous.level + 1);
      expect(current.added >= previous.added).toBe(true);
    });
  });

  it('serve no expired server', () => {
    expect(expired(SERVER_API_LEVELS)).toEqual([]);
  });

  it('count a month to the same day, or the last day of a shorter month', () => {
    expect(monthsLater('2027-01-31', 1).toISOString().slice(0, 10)).toBe('2027-02-28');
    expect(monthsLater('2027-03-15', 1).toISOString().slice(0, 10)).toBe('2027-04-15');
  });

  it('expire only with enough newer levels that are old enough', () => {
    expect(expired(levels(5, 12))).toEqual([]);
    expect(expired(levels(6, 0))).toEqual([]);
    expect(expired(levels(6, 1))).toEqual([1]);
    expect(expired(levels(7, 1))).toEqual([1, 2]);
  });
});

describe('mismatchWith', () => {
  const oldest = SERVER_API_LEVELS[0].level;

  it('finds nothing when both sides serve each other', () => {
    expect(mismatchWith({level: APP_API_LEVEL, minClientLevel: oldest})).toBeUndefined();
  });

  it('finds the app outdated when the server no longer serves its level', () => {
    expect(mismatchWith({level: APP_API_LEVEL + 6, minClientLevel: APP_API_LEVEL + 1})).toBe('appOutdated');
  });

  it('finds the server outdated when it is older than the oldest level the app speaks', () => {
    expect(mismatchWith({level: oldest - 1, minClientLevel: 0})).toBe('serverOutdated');
  });
});
