// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useShownCookbook} from './useShownCookbook';

let stored: string | undefined;
vi.mock('../AppPersistence', () => ({default: {
  getShownCookbook: async () => stored,
  setShownCookbook: async (householdId: string | undefined) => {
    stored = householdId;
  },
}}));

const onAsked = vi.fn();

const open = async (asked?: string) => {
  const hook = renderHook(({householdId}) => useShownCookbook(householdId, onAsked), {
    initialProps: {householdId: asked},
  });
  await act(async () => undefined);
  return hook;
};

beforeEach(() => {
  stored = undefined;
  onAsked.mockClear();
});
afterEach(cleanup);

describe('useShownCookbook', () => {
  it('shows the cookbook it was left with', async () => {
    stored = 'h1';

    const {result} = await open();

    expect(result.current.shownHouseholdId).toBe('h1');
    expect(onAsked).not.toHaveBeenCalled();
  });

  it('shows the household it is opened for and remembers it', async () => {
    stored = 'h1';

    const {result} = await open('h2');

    expect(result.current.shownHouseholdId).toBe('h2');
    expect(stored).toBe('h2');
    expect(onAsked).toHaveBeenCalledOnce();
  });

  it('keeps the household once the request is forgotten, and shows it again when asked again', async () => {
    const {result, rerender} = await open('h2');

    rerender({householdId: undefined});
    expect(result.current.shownHouseholdId).toBe('h2');

    act(() => result.current.showCookbook(undefined));
    expect(result.current.shownHouseholdId).toBeUndefined();

    rerender({householdId: 'h2'});
    expect(result.current.shownHouseholdId).toBe('h2');
  });
});
