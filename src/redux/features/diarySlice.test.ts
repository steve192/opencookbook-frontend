import {describe, expect, it} from 'vitest';
import {entry} from '../../helper/diary/testDiary';
import diary, {diaryChanged, entriesAdded, entriesArrived} from './diarySlice';

describe('what was added to the diary', () => {
  const added = diary(undefined, entriesAdded(['oats', 'tea', 'apple']));

  it('waits until the diary showed it arrive', () => {
    expect(diary(added, entriesArrived(['oats', 'apple'])).arriving).toEqual(['tea']);
  });

  it('does not arrive any more once it is taken back', () => {
    expect(diary(added, diaryChanged({kind: 'DELETE', id: 'tea', day: '2026-12-28'})).arriving).toEqual(['oats', 'apple']);
  });

  it('stays announced while it is saved', () => {
    expect(diary(added, diaryChanged({kind: 'SAVE', entry: entry('tea', 5)})).arriving).toEqual(['oats', 'tea', 'apple']);
  });
});
