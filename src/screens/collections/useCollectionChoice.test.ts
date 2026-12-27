// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useCollectionChoice} from './useCollectionChoice';

const COLLECTIONS = [
  {id: 1, title: 'A', recipeIds: [7, 8], mine: true, ownerDisplayName: null, rule: null},
  {id: 2, title: 'B', recipeIds: [7], mine: true, ownerDisplayName: null, rule: null},
  {id: 3, title: 'C', recipeIds: [], mine: true, ownerDisplayName: null, rule: null},
  {id: 4, title: 'Soups', recipeIds: [7], mine: false, ownerDisplayName: 'Sam', rule: null},
  {id: 5, title: 'a', recipeIds: [], mine: false, ownerDisplayName: 'Sam', rule: null},
];
let collections: object[] = COLLECTIONS;
const change = vi.fn((_change: unknown) => ({unwrap: async () => undefined}));
vi.mock('../../api/endpoints/collections', () => ({
  useGetCollectionsQuery: () => ({data: collections}),
  useCreateCollectionMutation: () => [({title}: {title: string}) => ({unwrap: async () => {
    collections = [...collections, {id: 9, title, recipeIds: [], mine: true, ownerDisplayName: null, rule: null}];
    return {id: 9};
  }})],
  useChangeCollectionRecipesMutation: () => [change],
}));

beforeEach(() => {
  collections = COLLECTIONS;
  change.mockClear();
});
afterEach(cleanup);

const statuses = ({own, statusOf}: ReturnType<typeof useCollectionChoice>) => own.map(statusOf);

describe('useCollectionChoice', () => {
  it('says which collections hold all, some or none of the recipes', () => {
    const {result} = renderHook(() => useCollectionChoice([7, 8]));

    expect(statuses(result.current)).toEqual(['checked', 'indeterminate', 'unchecked']);
    expect(result.current.changed).toBe(false);
  });

  it('saves only what was tapped', async () => {
    const {result} = renderHook(() => useCollectionChoice([7]));

    act(() => result.current.choose('1', false));
    act(() => result.current.choose('3', true));
    expect(result.current.changed).toBe(true);
    await result.current.save([7]);

    expect(change.mock.calls.map(([call]) => call)).toEqual([
      {id: 1, added: [], removed: [7]}, {id: 3, added: [7], removed: []}]);
  });

  it('is unchanged again once a tap is taken back', () => {
    const {result} = renderHook(() => useCollectionChoice([7]));

    act(() => result.current.choose('3', true));
    act(() => result.current.choose('3', false));

    expect(result.current.changed).toBe(false);
  });

  it('puts a recipe that did not exist yet into what was chosen for it, a new collection included', async () => {
    const {result} = renderHook(() => useCollectionChoice([]));
    expect(statuses(result.current)).toEqual(['unchecked', 'unchecked', 'unchecked']);

    await act(() => result.current.create('New'));
    await result.current.save([12]);

    expect(change).toHaveBeenCalledExactlyOnceWith({id: 9, added: [12], removed: []});
  });

  it('leaves out a collection deleted meanwhile and saves the others', async () => {
    const {result, rerender} = renderHook(() => useCollectionChoice([7]));
    act(() => result.current.choose('2', false));
    act(() => result.current.choose('3', true));

    collections = COLLECTIONS.filter(({id}) => id !== 2);
    rerender();
    await result.current.save([7]);

    expect(change).toHaveBeenCalledExactlyOnceWith({id: 3, added: [7], removed: []});
  });

  it('offers what only others have, without letting go of what they put there', () => {
    const {result} = renderHook(() => useCollectionChoice([7]));
    const {others, statusOf, isFixed} = result.current;

    expect(others.map(({title}) => title)).toEqual(['Soups']);
    expect(statusOf(others[0])).toBe('checked');
    expect(isFixed(others[0])).toBe(true);
  });

  it('adds to what only others have by creating yours of that name', async () => {
    const {result, rerender} = renderHook(() => useCollectionChoice([7, 8]));
    act(() => result.current.choose(result.current.others[0].key, true));

    change.mockReturnValueOnce({unwrap: () => Promise.reject(new Error('offline'))} as never);
    await act(() => result.current.save([7, 8]).catch(() => undefined));
    rerender();
    expect(result.current.others).toEqual([]);
    await act(() => result.current.save([7, 8]));

    expect(collections).toHaveLength(COLLECTIONS.length + 1);
    expect(change.mock.calls.map(([call]) => call)).toEqual([
      {id: 9, added: [8], removed: []}, {id: 9, added: [7, 8], removed: []}]);
  });
});
