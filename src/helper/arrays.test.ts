import {describe, expect, it} from 'vitest';
import {groupBy, uniqueBy} from './arrays';

describe('uniqueBy', () => {
  it('keeps the first item of each key in order', () => {
    const items = [{id: 1, key: 'a'}, {id: 2, key: 'b'}, {id: 3, key: 'a'}];
    expect(uniqueBy(items, (item) => item.key).map((item) => item.id)).toEqual([1, 2]);
  });
});

describe('groupBy', () => {
  it('groups by key in the order the keys first appear', () => {
    const items = [{id: 1, key: 'b'}, {id: 2, key: 'a'}, {id: 3, key: 'b'}];
    expect([...groupBy(items, (item) => item.key)].map(([key, group]) => [key, group.map((item) => item.id)]))
        .toEqual([['b', [1, 3]], ['a', [2]]]);
  });
});
