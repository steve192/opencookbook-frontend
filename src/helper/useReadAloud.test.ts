// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useReadAloud} from './useReadAloud';

const speech = vi.hoisted(() => ({
  maxSpeechInputLength: 20,
  getAvailableVoicesAsync: vi.fn(async () => [{language: 'de-DE'}]),
  speak: vi.fn(),
  stop: vi.fn(async () => undefined),
}));

vi.mock('expo-speech', () => speech);

const reader = () => {
  const onUnavailable = vi.fn();
  return {...renderHook(() => useReadAloud(onUnavailable)), onUnavailable};
};

const spoken = () => speech.speak.mock.calls.map(([text]) => text);

describe('useReadAloud', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('reads a long text in portions, until the last one is done', async () => {
    const {result} = reader();
    await act(() => result.current.read('Zwiebeln schälen und fein würfeln.', 'de'));
    expect(spoken()).toEqual(['Zwiebeln schälen und', 'fein würfeln.']);
    act(() => speech.speak.mock.calls[0][1].onDone());
    expect(result.current.reading).toBe(true);
    act(() => speech.speak.mock.calls[1][1].onDone());
    expect(result.current.reading).toBe(false);
  });

  it('says so when the phone has no voice for the language', async () => {
    const {result, onUnavailable} = reader();
    await act(() => result.current.read('Peel the onions.', 'en'));
    expect(onUnavailable).toHaveBeenCalledOnce();
    expect(speech.speak).not.toHaveBeenCalled();
    expect(result.current.reading).toBe(false);
  });

  it('has nothing to read in an empty step', async () => {
    const {result} = reader();
    await act(() => result.current.read(' ', 'de'));
    expect(speech.speak).not.toHaveBeenCalled();
    expect(result.current.reading).toBe(false);
  });

  it('is not ended by the reading it replaced', async () => {
    const {result} = reader();
    await act(() => result.current.read('Erster Schritt.', 'de'));
    await act(() => result.current.read('Zweiter Schritt.', 'de'));
    act(() => speech.speak.mock.calls[0][1].onDone());
    expect(result.current.reading).toBe(true);
    act(() => result.current.stop());
    expect(result.current.reading).toBe(false);
  });
});
