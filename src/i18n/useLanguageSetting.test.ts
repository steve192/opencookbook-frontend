// @vitest-environment happy-dom
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {act, cleanup, renderHook} from '@testing-library/react';
import {createElement, ReactNode} from 'react';
import {Provider, ProviderProps} from 'react-redux';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import connectivity, {wentOffline} from '../offline/connectivitySlice';
import serverApiLevel, {serverApiLevelRead} from '../redux/features/serverApiLevelSlice';
import settings from '../redux/features/settingsSlice';
import {useLanguageSetting} from './useLanguageSetting';

const {setLanguage, mutation} = vi.hoisted(() => ({
  setLanguage: vi.fn<(language: string) => Promise<unknown>>(),
  mutation: {isLoading: false},
}));

vi.mock('../api/endpoints/account', () => ({
  useSetLanguageMutation: () => [(language: string) => ({unwrap: () => setLanguage(language)}), mutation],
}));
// A French device.
vi.mock('./locale', () => ({appLanguageFor: (chosen: string | null) => chosen ?? 'fr'}));

const store = () => configureStore({reducer: combineReducers({settings, serverApiLevel, connectivity})});

const render = (app: ReturnType<typeof store>) =>
  renderHook(() => useLanguageSetting(), {
    wrapper: ({children}: {children: ReactNode}) => createElement(Provider, {store: app} as ProviderProps, children),
  }).result;

describe('useLanguageSetting', () => {
  beforeEach(() => {
    setLanguage.mockReset().mockResolvedValue({});
    mutation.isLoading = false;
  });
  afterEach(cleanup);

  it('sets the account\'s language before the app\'s', async () => {
    const app = store();
    setLanguage.mockImplementation(async () => {
      expect(app.getState().settings.language).toBeNull();
      return {};
    });
    const setting = render(app);

    await act(() => setting.current.choose('de'));

    expect(setLanguage).toHaveBeenCalledWith('de');
    expect(app.getState().settings.language).toBe('de');
  });

  it('sets the account to the device\'s language when the app follows the device', async () => {
    const app = store();
    const setting = render(app);

    await act(() => setting.current.choose(null));

    expect(setLanguage).toHaveBeenCalledWith('fr');
    expect(app.getState().settings.language).toBeNull();
  });

  it('keeps the language when the account cannot be told', async () => {
    setLanguage.mockRejectedValue({code: 'NETWORK_UNREACHABLE'});
    const app = store();
    const setting = render(app);

    await act(() => expect(setting.current.choose('de')).rejects.toEqual({code: 'NETWORK_UNREACHABLE'}));

    expect(app.getState().settings.language).toBeNull();
  });

  it('cannot be changed again while the account is being told', () => {
    mutation.isLoading = true;
    const app = store();

    expect(render(app).current.changeable).toBe(false);
  });

  it('cannot be changed offline, like the other account settings', () => {
    const app = store();
    app.dispatch(wentOffline('unreachable'));

    expect(render(app).current.changeable).toBe(false);
  });

  it('is the device\'s alone on a server without account languages, even offline', async () => {
    const app = store();
    app.dispatch(serverApiLevelRead({level: 2, minClientLevel: 1}));
    app.dispatch(wentOffline('unreachable'));
    const setting = render(app);

    expect(setting.current.changeable).toBe(true);
    await act(() => setting.current.choose('de'));

    expect(setLanguage).not.toHaveBeenCalled();
    expect(app.getState().settings.language).toBe('de');
  });
});
