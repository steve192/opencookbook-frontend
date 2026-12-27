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

const open = async (asked?: string | null) => {
  const hook = renderHook(({householdId}: {householdId?: string | null}) => useShownCookbook(householdId, onAsked), {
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

  it('knows at once what it is opened for, also your own cookbook, which is not remembered', async () => {
    stored = 'h1';
    const render = (householdId?: string | null) =>
      renderHook(() => useShownCookbook(householdId, onAsked)).result.current;

    expect(render(undefined)).toMatchObject({known: false});
    expect(render('h2')).toMatchObject({known: true, shownHouseholdId: 'h2'});
    expect(render(null)).toMatchObject({known: true, shownHouseholdId: undefined});

    stored = 'h1';
    const {result} = await open(null);
    expect(result.current.shownHouseholdId).toBeUndefined();
    expect((await open()).result.current.shownHouseholdId).toBe('h1');
  });
});
