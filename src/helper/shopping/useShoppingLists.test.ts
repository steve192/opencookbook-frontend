// @vitest-environment happy-dom
import {act, renderHook, waitFor} from '@testing-library/react';
import {beforeEach, expect, it, vi} from 'vitest';
import {useShoppingLists} from './useShoppingLists';

const app = vi.hoisted(() => ({online: true, lists: [] as {id: number}[], load: vi.fn()}));
vi.mock('./shoppingSync', () => ({loadShoppingLists: () => app.load()}));
vi.mock('../../offline/useIsOnline', () => ({useIsOnline: () => app.online}));
const dispatch = (result: unknown) => result;
vi.mock('../../redux/hooks', () => ({
  useAppDispatch: () => dispatch,
  useAppSelector: (select: (state: unknown) => unknown) => select({shopping: {lists: app.lists}}),
}));

beforeEach(() => {
  app.online = true;
  app.lists = [];
  app.load.mockReset().mockResolvedValue(undefined);
});

it('tells lists that were never loaded from why they could not be', async () => {
  const failure = {code: 'INTERNAL_ERROR'};
  app.load.mockRejectedValue(failure);
  const {result} = renderHook(() => useShoppingLists());

  await waitFor(() => expect(result.current.error).toBe(failure));
  expect(result.current.known).toBe(false);
});

it('forgets the failure once reading them again works', async () => {
  app.load.mockRejectedValueOnce(new Error('down'));
  const {result} = renderHook(() => useShoppingLists());
  await waitFor(() => expect(result.current.error).toBeDefined());

  await act(() => result.current.reload());

  expect(result.current.error).toBeUndefined();
});

it('reads the lists on coming back online, and not before', () => {
  app.online = false;
  const {rerender} = renderHook(() => useShoppingLists());
  expect(app.load).not.toHaveBeenCalled();

  app.online = true;
  rerender();

  expect(app.load).toHaveBeenCalledOnce();
});
