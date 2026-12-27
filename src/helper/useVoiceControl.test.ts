// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useVoiceControl} from './useVoiceControl.android';

const {ask, request, storage, reader, listenForSpeech, stop, model, i18n, state} = vi.hoisted(() => ({
  ask: vi.fn(async () => true),
  request: vi.fn(async () => 'granted'),
  listenForSpeech: vi.fn(),
  stop: vi.fn(),
  model: {isVoiceModelInstalled: vi.fn(() => true), installVoiceModel: vi.fn<(language: string, onProgress: (progress: number) => void, signal: AbortSignal) => Promise<void>>(), voiceModelPath: (language: string) => language},
  storage: {getVoiceControlEnabled: vi.fn<() => Promise<boolean | undefined>>(), setVoiceControlEnabled: vi.fn(async () => undefined)},
  reader: {reading: false, read: vi.fn(async () => undefined), stop: vi.fn()},
  i18n: {language: 'de', resolvedLanguage: 'de'},
  state: {foreground: true, serverLevel: 7, online: true, focused: true},
}));

vi.mock('react-native', () => ({
  Linking: {openSettings: vi.fn()},
  PermissionsAndroid: {request, PERMISSIONS: {RECORD_AUDIO: 'audio'}, RESULTS: {GRANTED: 'granted'}},
}));
vi.mock('react-i18next', () => ({useTranslation: () => ({t: (key: string) => key, i18n})}));
vi.mock('@react-navigation/native', () => ({useIsFocused: () => state.focused}));
vi.mock('./GlobalSnackbar', () => ({SnackbarUtil: {show: vi.fn()}}));
vi.mock('./Prompt', () => ({PromptUtil: {ask}}));
vi.mock('./useForeground', () => ({useForeground: () => state.foreground}));
vi.mock('../redux/features/serverApiLevelSlice', () => ({selectServerAtMost: (level: number) => () => state.serverLevel <= level}));
vi.mock('../redux/hooks', () => ({useAppSelector: (selector: () => unknown) => selector()}));
vi.mock('../offline/useIsOnline', () => ({useIsOnline: () => state.online}));
vi.mock('../AppPersistence', () => ({default: storage}));
vi.mock('./useReadAloud', () => ({useReadAloud: () => reader}));
vi.mock('./speechRecognizer', () => ({listenForSpeech}));
vi.mock('./voiceModel', () => model);

const recognizer = () => listenForSpeech.mock.lastCall![0];

const entered = async () => {
  const onCommand = vi.fn();
  const hook = await act(async () => renderHook(() => useVoiceControl(onCommand)));
  return {...hook, onCommand};
};

describe('useVoiceControl', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    listenForSpeech.mockReturnValue(stop);
    model.isVoiceModelInstalled.mockReturnValue(true);
    storage.getVoiceControlEnabled.mockResolvedValue(true);
    state.foreground = true;
    state.serverLevel = 7;
    state.online = true;
    state.focused = true;
    model.installVoiceModel.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('starts by itself once enabled, passes on what was said, and stays off once turned off', async () => {
    const {result, onCommand} = await entered();
    act(() => recognizer().onReady());
    expect(result.current?.status).toEqual({state: 'listening'});
    act(() => recognizer().onSpeech('hey kochbuch weiter'));
    expect(onCommand).toHaveBeenCalledExactlyOnceWith('next');
    act(() => result.current?.turnOff());
    expect(result.current?.status).toEqual({state: 'off'});
    expect(stop).toHaveBeenCalledOnce();
    expect(storage.setVoiceControlEnabled).toHaveBeenLastCalledWith(false);
  });

  it('waits a moment for the command after the wake phrase alone', async () => {
    const {result, onCommand} = await entered();
    act(() => recognizer().onReady());
    act(() => recognizer().onSpeech('hey kochbuch'));
    expect(result.current?.status).toEqual({state: 'awaitingCommand'});
    act(() => recognizer().onSpeech('zurück'));
    expect(onCommand).toHaveBeenCalledExactlyOnceWith('back');

    act(() => recognizer().onSpeech('hey kochbuch'));
    act(() => vi.advanceTimersByTime(6000));
    expect(result.current?.status).toEqual({state: 'listening'});
    act(() => recognizer().onSpeech('zurück'));
    expect(onCommand).toHaveBeenCalledOnce();
  });

  it.each(['foreground', 'focused'] as const)('lets go of the microphone when not %s and takes it again afterwards', async (condition) => {
    const {rerender} = await entered();
    state[condition] = false;
    rerender();
    expect(stop).toHaveBeenCalledOnce();
    state[condition] = true;
    rerender();
    expect(listenForSpeech).toHaveBeenCalledTimes(2);
  });

  it('offers itself the first time, and remembers a yes', async () => {
    storage.getVoiceControlEnabled.mockResolvedValue(undefined);
    model.isVoiceModelInstalled.mockReturnValue(false);
    await entered();
    expect(ask).toHaveBeenCalledOnce();
    expect(model.installVoiceModel).toHaveBeenCalledOnce();
    expect(listenForSpeech).toHaveBeenCalledOnce();
    expect(storage.setVoiceControlEnabled).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('remembers a no, and can still be turned on', async () => {
    storage.getVoiceControlEnabled.mockResolvedValue(undefined);
    model.isVoiceModelInstalled.mockReturnValue(false);
    ask.mockResolvedValueOnce(false);
    const {result} = await entered();
    expect(result.current?.status).toEqual({state: 'off'});
    expect(storage.setVoiceControlEnabled).toHaveBeenCalledExactlyOnceWith(false);
    await act(async () => result.current?.turnOn());
    expect(listenForSpeech).toHaveBeenCalledOnce();
  });

  it('does not offer a download while offline, but asks the next time', async () => {
    storage.getVoiceControlEnabled.mockResolvedValue(undefined);
    model.isVoiceModelInstalled.mockReturnValue(false);
    state.online = false;
    const {result} = await entered();
    expect(result.current?.status).toEqual({state: 'off'});
    expect(ask).not.toHaveBeenCalled();
    expect(storage.setVoiceControlEnabled).not.toHaveBeenCalled();
  });

  it('works offline with a model that is there', async () => {
    state.online = false;
    await entered();
    expect(listenForSpeech).toHaveBeenCalledOnce();
  });

  it('shows the download, and calls it off when turned off', async () => {
    model.isVoiceModelInstalled.mockReturnValue(false);
    let arrive: () => void = () => undefined;
    model.installVoiceModel.mockReturnValue(new Promise((resolve) => {
      arrive = resolve;
    }));
    const {result} = await entered();
    const [language, onProgress, signal] = model.installVoiceModel.mock.lastCall!;
    expect(language).toBe('de');
    act(() => onProgress(0.42));
    expect(result.current?.status).toEqual({state: 'downloading', percent: 42});
    act(() => result.current?.turnOff());
    expect(signal.aborted).toBe(true);
    await act(async () => arrive());
    expect(result.current?.status).toEqual({state: 'off'});
    expect(listenForSpeech).not.toHaveBeenCalled();
    expect(storage.setVoiceControlEnabled).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('downloads nothing when the screen was left while asking', async () => {
    model.isVoiceModelInstalled.mockReturnValue(false);
    let answer: (yes: boolean) => void = () => undefined;
    ask.mockReturnValueOnce(new Promise((resolve) => {
      answer = resolve;
    }));
    const {unmount} = await entered();
    unmount();
    await act(async () => answer(true));
    expect(request).not.toHaveBeenCalled();
    expect(model.installVoiceModel).not.toHaveBeenCalled();
  });

  it('does not ask again after a failed download', async () => {
    model.isVoiceModelInstalled.mockReturnValue(false);
    model.installVoiceModel.mockRejectedValueOnce(new Error('unavailable'));
    await entered();
    expect(storage.setVoiceControlEnabled).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('asks nothing and stays off when it was turned off', async () => {
    storage.getVoiceControlEnabled.mockResolvedValue(false);
    const {result} = await entered();
    expect(result.current?.status).toEqual({state: 'off'});
    expect(ask).not.toHaveBeenCalled();
    expect(listenForSpeech).not.toHaveBeenCalled();
  });

  it('is not there with a server that has no voice models', async () => {
    storage.getVoiceControlEnabled.mockResolvedValue(undefined);
    state.serverLevel = 6;
    const {result} = await entered();
    expect(result.current).toBeUndefined();
    expect(ask).not.toHaveBeenCalled();
    expect(listenForSpeech).not.toHaveBeenCalled();
  });

  it('goes quiet as soon as the wake phrase is heard', async () => {
    await entered();
    reader.stop.mockClear();
    act(() => recognizer().onPartialSpeech('[unk] weiter'));
    expect(reader.stop).not.toHaveBeenCalled();
    act(() => recognizer().onPartialSpeech('[unk] hey kochbuch'));
    expect(reader.stop).toHaveBeenCalledOnce();
  });

  it.each([
    ['the microphone is refused', () => request.mockResolvedValueOnce('denied')],
    ['the download fails', () => {
      model.isVoiceModelInstalled.mockReturnValue(false);
      model.installVoiceModel.mockRejectedValueOnce(new Error('offline'));
    }],
  ])('stays off when %s', async (reason, prepare) => {
    prepare();
    const {result} = await entered();
    expect(result.current?.status).toEqual({state: 'off'});
    expect(listenForSpeech).not.toHaveBeenCalled();
  });

  it('turns itself off when the recognizer fails, and tries again next time', async () => {
    const {result} = await entered();
    act(() => recognizer().onError());
    expect(result.current?.status).toEqual({state: 'off'});
    expect(storage.setVoiceControlEnabled).not.toHaveBeenCalledWith(false);
  });
});
