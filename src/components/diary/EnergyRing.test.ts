// @vitest-environment happy-dom
import {act, cleanup, render} from '@testing-library/react';
import {createElement} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {EnergyRing} from './EnergyRing';

const page = vi.hoisted(() => ({focused: true, still: false, gone: () => {}, sparkled: () => {}}));
vi.mock('@react-navigation/native', () => ({useIsFocused: () => page.focused}));
vi.mock('react-native', () => ({
  StyleSheet: {create: (styles: object) => styles}, View: ({children}: {children: React.ReactNode}) => children}));
vi.mock('react-native-paper', () => ({Text: () => null}));
vi.mock('react-native-reanimated', () => ({
  default: {View: ({children}: {children: React.ReactNode}) => children},
  useReducedMotion: () => page.still, useSharedValue: () => ({set: vi.fn()}), useAnimatedStyle: () => ({}),
  withSequence: vi.fn(), withSpring: vi.fn(), withTiming: vi.fn(),
}));
vi.mock('react-i18next', () => ({useTranslation: () => ({t: (key: string) => key})}));
vi.mock('../../styles/CentralStyles', () => ({useAppTheme: () => ({colors: {}})}));
vi.mock('../../helper/diary/useDiaryTexts', () => ({useDiaryTexts: () => ({number: String})}));
vi.mock('../../helper/measureView', () => ({measureView: () => Promise.resolve({x: 0, y: 0, width: 120, height: 120})}));
vi.mock('./ProgressRing', () => ({ProgressRing: () => null}));
vi.mock('./Sparkles', () => ({Sparkles: ({onDone}: {onDone: () => void}) => {
  page.sparkled = onDone;
  return 'sparkles ';
}}));
vi.mock('./SadFace', () => ({SadFace: ({onGone}: {onGone: () => void}) => {
  page.gone = onGone;
  return 'sad ';
}}));

const target = {current: null};
const start = (eaten: number, landings = 0) => {
  const ring = (state: {eaten: number, landings?: number, arriving?: boolean}) =>
    createElement(EnergyRing, {ref: target, target: 2000, landings: 0, arriving: false, ...state});
  const view = render(ring({eaten, landings}));
  return async (state: Parameters<typeof ring>[0]) => {
    view.rerender(ring(state));
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    return view.container.textContent;
  };
};

describe('the calorie ring', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(page, {focused: true, still: false});
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('is sad once each time the target is passed', async () => {
    const show = start(1500);
    expect(await show({eaten: 2100})).toBe('sad ');
    act(() => page.gone());
    expect(await show({eaten: 2300})).toBe('');
    expect(await show({eaten: 1900})).toBe('');
    expect(await show({eaten: 2100})).toBe('sad ');
  });

  it('is not sad about a day that was over already, nor with less motion', async () => {
    expect(await start(2100)({eaten: 2200})).toBe('');
    page.still = true;
    expect(await start(1500)({eaten: 2100})).toBe('');
  });

  it('waits until everything has landed and the page is seen', async () => {
    const show = start(1500);
    expect(await show({eaten: 2100, arriving: true})).toBe('');
    page.focused = false;
    expect(await show({eaten: 2300})).toBe('');
    page.focused = true;
    expect(await show({eaten: 2300})).toBe('sad ');
  });

  it('sparkles for each landing until that is over', async () => {
    const show = start(1000);
    expect(await show({eaten: 1500, landings: 1})).toBe('sparkles ');
    expect(await show({eaten: 1600, landings: 2})).toBe('sparkles sparkles ');
    act(() => page.sparkled());
    expect(await show({eaten: 1600, landings: 2})).toBe('sparkles ');
  });

  it('does not make up for sparkles later', async () => {
    const over = start(1900);
    expect(await over({eaten: 2100, landings: 1})).toBe('sad ');
    act(() => page.gone());
    expect(await over({eaten: 1900, landings: 1})).toBe('');
    cleanup();

    expect(await start(1000, 3)({eaten: 1000, landings: 3})).toBe('');
  });
});
