// @vitest-environment happy-dom
import {act, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useCountedNumber} from './useCountedNumber';

const motion = vi.hoisted(() => ({reduced: false}));
vi.mock('react-native-reanimated', () => ({useReducedMotion: () => motion.reduced}));

describe('a number that counts', () => {
  beforeEach(() => {
    motion.reduced = false;
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  const counting = () => renderHook(({target}) => useCountedNumber(target), {initialProps: {target: 500}});

  it('starts where it is and ends exactly at the new number', () => {
    const {result, rerender} = counting();
    expect(result.current).toBe(500);
    rerender({target: -120});
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBeLessThan(500);
    expect(result.current).toBeGreaterThan(-120);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(-120);
  });

  it('goes on from where it is when the number changes again', () => {
    const {result, rerender} = counting();
    rerender({target: 100});
    act(() => vi.advanceTimersByTime(200));
    const between = result.current;
    rerender({target: 0});
    act(() => vi.advanceTimersByTime(20));
    expect(Math.abs(result.current - between)).toBeLessThan(80);
  });

  it('jumps for somebody who wants less motion', () => {
    motion.reduced = true;
    const {result, rerender} = counting();
    rerender({target: 100});
    expect(result.current).toBe(100);
  });
});
