import {beforeEach, describe, expect, it, vi} from 'vitest';
import {listenForSpeech} from './speechRecognizer';

const {calls, vosk} = vi.hoisted(() => {
  const calls: string[] = [];
  return {calls, vosk: {
    loadModel: vi.fn(async (path: string) => {
      calls.push(`load ${path}`);
    }),
    start: vi.fn(async () => {
      calls.push('start');
    }),
    unload: vi.fn(() => {
      calls.push('unload');
    }),
    onPartialResult: vi.fn(() => ({remove: () => undefined})),
    onResult: vi.fn(() => ({remove: () => undefined})),
    onError: vi.fn(() => ({remove: () => undefined})),
  }};
});

vi.mock('react-native-vosk', () => vosk);

const listen = (modelPath: string) => {
  const told = {onReady: vi.fn(), onSpeech: vi.fn(), onPartialSpeech: vi.fn(), onError: vi.fn()};
  return {...told, stop: listenForSpeech({modelPath, phrases: ['[unk]'], ...told})};
};

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('listenForSpeech', () => {
  beforeEach(() => {
    calls.length = 0;
  });

  it('loads the model, starts and says so', async () => {
    const {onReady, stop} = listen('de');
    await settled();
    expect(calls).toEqual(['load de', 'start']);
    expect(onReady).toHaveBeenCalledOnce();
    stop();
    await settled();
    expect(calls.at(-1)).toBe('unload');
  });

  it('releases the recognizer before the next one takes it, even when stopped while loading', async () => {
    const first = listen('de');
    await Promise.resolve();
    first.stop();
    const second = listen('fr');
    await settled();
    expect(calls).toEqual(['load de', 'unload', 'load fr', 'start']);
    expect(first.onReady).not.toHaveBeenCalled();
    expect(second.onReady).toHaveBeenCalledOnce();
    second.stop();
    await settled();
  });

  it('reports a model that does not load, and can be used again', async () => {
    vosk.loadModel.mockRejectedValueOnce(new Error('broken'));
    const {onError, stop} = listen('de');
    await settled();
    expect(onError).toHaveBeenCalledOnce();
    stop();
    const next = listen('de');
    await settled();
    expect(next.onReady).toHaveBeenCalledOnce();
    next.stop();
    await settled();
  });
});
