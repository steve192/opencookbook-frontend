// @vitest-environment happy-dom
import {cleanup, renderHook} from '@testing-library/react';
import {useEffect} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Recipe} from '../api/types/recipes';
import {cookedAnswered, recipePageLeft, recipeViewed} from '../redux/features/cookingSlice';
import {SnackbarUtil} from './GlobalSnackbar';
import {useAskWhetherCookedOnLeaving, useMarkAsCooked} from './useCookedQuestion';

const MINUTE = 60_000;
const dispatch = vi.fn();
let focused = true;

vi.mock('react-native', () => ({
  AppState: {currentState: 'active', addEventListener: () => ({remove: () => undefined})},
}));
vi.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => (() => void) | undefined) => {
    const inFront = focused;
    useEffect(() => inFront ? effect() : undefined, [effect, inFront]);
  },
}));
vi.mock('../redux/hooks', () => ({useAppDispatch: () => dispatch}));
vi.mock('react-i18next', () => ({useTranslation: () => ({t: (key: string) => key})}));
vi.mock('./GlobalSnackbar', () => ({SnackbarUtil: {show: vi.fn()}}));
vi.mock('./useCookbook', () => ({useServerWithoutCollections: () => false}));

const actions = () => dispatch.mock.calls.map(([action]) => action);
const counted = () => actions().filter(recipeViewed.match).reduce((sum, {payload}) => sum + payload.millis, 0);

describe('asking on leaving a recipe whether it was cooked', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    dispatch.mockClear();
    focused = true;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('counts up to the moment of leaving, then asks', () => {
    const {unmount} = renderHook(() => useAskWhetherCookedOnLeaving(1));
    vi.advanceTimersByTime(11 * MINUTE + 10_000);
    unmount();

    expect(counted()).toBe(11 * MINUTE + 10_000);
    expect(recipePageLeft.match(actions().at(-1))).toBe(true);
  });

  it('does not count while another page is in front', () => {
    const {rerender, unmount} = renderHook(() => useAskWhetherCookedOnLeaving(1));
    vi.advanceTimersByTime(MINUTE);
    focused = false;
    rerender();
    vi.advanceTimersByTime(20 * MINUTE);
    unmount();

    expect(counted()).toBe(MINUTE);
  });

  it('does not count the time a device was asleep', () => {
    const {unmount} = renderHook(() => useAskWhetherCookedOnLeaving(1));
    vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);
    unmount();

    expect(counted()).toBe(30_000);
  });
});

describe('a recipe that was cooked', () => {
  const recipe = {id: 1, lastCookedOn: '2026-12-01'} as Recipe;

  beforeEach(() => {
    dispatch.mockClear();
    vi.mocked(SnackbarUtil.show).mockClear();
  });
  afterEach(cleanup);

  it('is marked without a word where the diary says so already', () => {
    renderHook(useMarkAsCooked).result.current.quietly(recipe, '2026-12-28');

    expect(actions()).toEqual([cookedAnswered({recipeId: 1, day: '2026-12-28', cooked: true, lastCookedOn: '2026-12-28'})]);
    expect(SnackbarUtil.show).not.toHaveBeenCalled();
  });

  it('gets its earlier day back on undo', () => {
    renderHook(useMarkAsCooked).result.current.withUndo(recipe, '2026-12-28');
    vi.mocked(SnackbarUtil.show).mock.calls[0][0].onAction?.();

    expect(actions().at(-1)).toEqual(cookedAnswered({recipeId: 1, day: '2026-12-28', cooked: false, lastCookedOn: '2026-12-01'}));
  });
});
