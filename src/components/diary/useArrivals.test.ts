// @vitest-environment happy-dom
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {act, cleanup, render} from '@testing-library/react';
import {createElement} from 'react';
import {Provider, ProviderProps} from 'react-redux';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DiaryEntry} from '../../api/types/diary';
import {entry} from '../../helper/diary/testDiary';
import diary, {diaryChanged, entriesAdded} from '../../redux/features/diarySlice';
import {useArrivals} from './useArrivals';

const page = vi.hoisted(() => ({
  focused: true, still: false, place: {x: 0, y: 0, width: 120, height: 120} as object | undefined, flights: new Map<string, VoidFunction>(),
  thud: vi.fn(),
}));
vi.mock('@react-navigation/native', () => ({useIsFocused: () => page.focused}));
vi.mock('react-native-reanimated', () => ({useReducedMotion: () => page.still}));
vi.mock('../../helper/measureView', () => ({measureView: () => Promise.resolve(page.place)}));
vi.mock('../../helper/VibrationUtil', () => ({VibrationUtils: {thud: page.thud}}));
vi.mock('../ScrollPosition', () => ({useScrollPosition: () => undefined}));
vi.mock('../FlightLayer', () => ({FlightLayer: ({children}: {children: React.ReactNode}) => children}));
vi.mock('./FlyingEntry', () => ({FlyingEntry: ({entry: {id}, onLanded}: {entry: DiaryEntry, onLanded: () => void}) => {
  page.flights.set(id, onLanded);
  return `flying ${id} `;
}}));

const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const target = {current: null};
let arrivals: ReturnType<typeof useArrivals>;

const Day = ({entries}: {entries: DiaryEntry[]}) => {
  arrivals = useArrivals(entries, target);
  return arrivals.flights ?? null;
};

const start = async (ids: string[], millis = 1_000) => {
  const store = configureStore({reducer: combineReducers({diary})});
  store.dispatch(entriesAdded(ids));
  const dayOf = (shown: string[]) => createElement(Provider, {store} as ProviderProps,
      createElement(Day, {entries: shown.map((id) => entry(id, 100))}));
  const view = render(dayOf(ids));
  await act(() => vi.advanceTimersByTimeAsync(millis));
  return {store, show: (shown = ids) => view.rerender(dayOf(shown)), flying: () => view.container.textContent};
};
const land = (id: string) => act(() => page.flights.get(id)!());
const landed = () => arrivals.landed.map(({id}) => id);

describe('what was added to the diary', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(page, {focused: true, still: false, place: {x: 0, y: 0, width: 120, height: 120}});
    page.flights.clear();
    page.thud.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('counts once it has landed', async () => {
    await start(['a', 'b']);
    expect(landed()).toEqual([]);
    land('a');
    expect(landed()).toEqual(['a']);
    expect(arrivals).toMatchObject({landings: 1, arriving: true});
    land('b');
    expect(landed()).toEqual(['a', 'b']);
    expect(arrivals).toMatchObject({landings: 2, arriving: false, flights: undefined});
  });

  it('flies five at a time; the others land with the last', async () => {
    await start(IDS);
    expect([...page.flights.keys()]).toEqual(IDS.slice(0, 5));
    IDS.slice(0, 5).forEach(land);
    expect(landed()).toEqual(IDS);
  });

  it('waits while another page is on top', async () => {
    page.focused = false;
    const {show, flying} = await start(['a', 'b']);
    expect(flying()).toBe('');
    page.focused = true;
    show();
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    land('a');

    page.focused = false;
    show();
    expect(flying()).toBe('');
    page.focused = true;
    show();
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(flying()).toBe('flying b ');
  });

  it('is not celebrated when it was taken back on the way', async () => {
    const {store, show} = await start(['a', 'b']);
    act(() => void store.dispatch(diaryChanged({kind: 'DELETE', id: 'a', day: '2026-12-28'})));
    show(['b']);
    land('a');
    expect(arrivals.landings).toBe(0);
    expect(page.thud).not.toHaveBeenCalled();
    land('b');
    expect(arrivals.landings).toBe(1);
  });

  it('counts at once when less motion is wanted', async () => {
    page.still = true;
    await start(['a', 'b'], 0);
    expect(landed()).toEqual(['a', 'b']);
  });

  it('counts without flying when there is nowhere to fly', async () => {
    page.place = undefined;
    await start(['a', 'b']);
    expect(page.flights.size).toBe(0);
    expect(landed()).toEqual(['a', 'b']);
  });
});
