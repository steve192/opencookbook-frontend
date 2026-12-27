// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useCollectionChoice} from './useCollectionChoice';

const collections = [
  {id: 1, title: 'A', recipeIds: [7, 8], mine: true, rule: null},
  {id: 2, title: 'B', recipeIds: [7], mine: true, rule: null},
  {id: 3, title: 'C', recipeIds: [], mine: true, rule: null},
  {id: 4, title: 'Not mine', recipeIds: [7], mine: false, rule: null},
];
const change = vi.fn((_change: unknown) => ({unwrap: async () => undefined}));
vi.mock('../../api/endpoints/collections', () => ({
  useGetCollectionsQuery: () => ({data: collections}),
  useCreateCollectionMutation: () => [() => ({unwrap: async () => ({id: 9})})],
  useChangeCollectionRecipesMutation: () => [change],
}));

beforeEach(() => change.mockClear());
afterEach(cleanup);

const statuses = ({collections: shown, statusOf}: ReturnType<typeof useCollectionChoice>) => shown.map(statusOf);

describe('useCollectionChoice', () => {
  it('says which collections hold all, some or none of the recipes', () => {
    const {result} = renderHook(() => useCollectionChoice([7, 8]));

    expect(statuses(result.current)).toEqual(['checked', 'indeterminate', 'unchecked']);
    expect(result.current.changed).toBe(false);
  });

  it('saves only what was tapped', async () => {
    const {result} = renderHook(() => useCollectionChoice([7]));

    act(() => result.current.choose(1, false));
    act(() => result.current.choose(3, true));
    expect(result.current.changed).toBe(true);
    await result.current.save([7]);

    expect(change.mock.calls.map(([call]) => call)).toEqual([
      {id: 1, added: [], removed: [7]}, {id: 3, added: [7], removed: []}]);
  });

  it('is unchanged again once a tap is taken back', () => {
    const {result} = renderHook(() => useCollectionChoice([7]));

    act(() => result.current.choose(3, true));
    act(() => result.current.choose(3, false));

    expect(result.current.changed).toBe(false);
  });

  it('puts a recipe that did not exist yet into what was chosen for it, a new collection included', async () => {
    const {result} = renderHook(() => useCollectionChoice([]));
    expect(statuses(result.current)).toEqual(['unchecked', 'unchecked', 'unchecked']);

    await act(() => result.current.create('New'));
    await result.current.save([12]);

    expect(change).toHaveBeenCalledExactlyOnceWith({id: 9, added: [12], removed: []});
  });
});
