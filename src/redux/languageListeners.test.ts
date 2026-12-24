import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {AxiosResponse} from 'axios';
import i18n from 'i18next';
import {REHYDRATE} from 'redux-persist';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {api} from '../api/api';
import {accountEndpoints} from '../api/endpoints/account';
import {askServerIn} from '../api/client';
import {renewTokens, sendRequest} from '../api/session';
import {AppLanguage} from '../i18n/languages';
import {labelPageIn} from '../i18n/pageLanguage';
import connectivity from '../offline/connectivitySlice';
import auth, {login, logout} from './features/authSlice';
import serverApiLevel, {serverApiLevelRead} from './features/serverApiLevelSlice';
import settings, {languageChosen, settingsSlice} from './features/settingsSlice';
import {registerLanguageListeners} from './languageListeners';
import {listenerMiddleware} from './listenerMiddleware';

vi.mock('../api/client');
vi.mock('../api/secureStorage');
vi.mock('../api/session');
vi.mock('../i18n/pageLanguage');
// A Spanish device: the app has no Spanish, so it shows English.
vi.mock('../i18n/locale', () => ({
  wantedLanguage: (chosen: string | null) => chosen ?? 'es',
  appLanguageFor: (chosen: string | null) => chosen ?? 'en',
}));
vi.mock('../i18n/languages', async (importOriginal) => ({
  ...await importOriginal<typeof import('../i18n/languages')>(),
  shownLanguage: () => 'en',
}));

const renew = vi.mocked(renewTokens);

const reducer = combineReducers({
  auth, settings, serverApiLevel, connectivity, [api.reducerPath]: api.reducer,
});

const store = (preloadedState?: Partial<ReturnType<typeof reducer>>) => configureStore({
  reducer,
  preloadedState,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({serializableCheck: false}).prepend(listenerMiddleware.middleware).concat(api.middleware),
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('switching the app language', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    renew.mockResolvedValue();
    vi.spyOn(i18n, 'changeLanguage').mockResolvedValue(i18n.t);
    listenerMiddleware.clearListeners();
    registerLanguageListeners();
  });

  it('shows the chosen language, asks the server for it and refetches what the account gets translated', async () => {
    const invalidate = vi.spyOn(api.util, 'invalidateTags');
    const app = store();
    app.dispatch(login());

    app.dispatch(languageChosen('de'));
    await settled();

    expect(i18n.changeLanguage).toHaveBeenCalledWith('de');
    expect(askServerIn).toHaveBeenCalledWith('de');
    expect(renew).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith(['Ingredient', 'Nutrition']);
  });

  it('tells a server without account languages by renewing the sign in', async () => {
    const invalidate = vi.spyOn(api.util, 'invalidateTags');
    const app = store();
    app.dispatch(login());
    app.dispatch(serverApiLevelRead({level: 2, minClientLevel: 1}));

    app.dispatch(languageChosen('de'));
    await settled();

    expect(renew).toHaveBeenCalledOnce();
    expect(invalidate).toHaveBeenCalledWith(['Ingredient', 'Nutrition']);
  });

  it('goes back to the device language, and labels the page with the one it shows', async () => {
    const app = store();

    app.dispatch(languageChosen('de'));
    app.dispatch(languageChosen(null));
    await settled();

    expect(askServerIn).toHaveBeenLastCalledWith('es');
    expect(i18n.changeLanguage).toHaveBeenLastCalledWith('es');
    expect(labelPageIn).toHaveBeenLastCalledWith('en');
  });

  it('refetches even when a server without account languages cannot be told right away', async () => {
    renew.mockRejectedValue(new Error('offline'));
    const invalidate = vi.spyOn(api.util, 'invalidateTags');
    const app = store();
    app.dispatch(login());
    app.dispatch(serverApiLevelRead({level: 2, minClientLevel: 1}));

    app.dispatch(languageChosen('de'));
    await settled();

    expect(invalidate).toHaveBeenCalledOnce();
  });

  it('restores the chosen language on start without renewing the sign in', async () => {
    // The persisted slice has taken the stored choice by the time its rehydration reaches the listener.
    const app = store({settings: {...settings(undefined, {type: '@@INIT'}), language: 'de'}});
    app.dispatch(login());

    app.dispatch({type: REHYDRATE, key: settingsSlice.name, payload: {language: 'de'}});
    await settled();

    expect(askServerIn).toHaveBeenCalledWith('de');
    expect(i18n.changeLanguage).toHaveBeenCalledWith('de');
    expect(renew).not.toHaveBeenCalled();
  });
});

describe('the account language', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(i18n, 'changeLanguage').mockResolvedValue(i18n.t);
    listenerMiddleware.clearListeners();
    registerLanguageListeners();
  });

  const signedIn = (seenAccountLanguage: AppLanguage | null, language: AppLanguage | null = null) => {
    const app = store({settings: {...settings(undefined, {type: '@@INIT'}), language, seenAccountLanguage}});
    app.dispatch(login());
    return app;
  };

  const accountLoaded = async (app: ReturnType<typeof store>, language: string | null | undefined) => {
    vi.mocked(sendRequest).mockResolvedValue({data: {email: 'a@cookpal.invalid', language}} as AxiosResponse);
    await app.dispatch(accountEndpoints.getUserInfo.initiate()).unwrap();
  };

  it('is taken over when chosen on another device, without renewing or refetching anything', async () => {
    const invalidate = vi.spyOn(api.util, 'invalidateTags');
    const app = signedIn('de');

    await accountLoaded(app, 'fr');
    await settled();

    expect(app.getState().settings.language).toBe('fr');
    expect(i18n.changeLanguage).toHaveBeenCalledWith('fr');
    expect(renew).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('is only noted when first seen, so a device signing in keeps its own language', async () => {
    const app = signedIn(null);

    await accountLoaded(app, 'fr');
    await settled();

    expect(app.getState().settings).toMatchObject({language: null, seenAccountLanguage: 'fr'});
  });

  it('leaves a device following its own language alone while that is the account\'s', async () => {
    const app = signedIn('de');

    await accountLoaded(app, 'en');
    await settled();

    expect(app.getState().settings).toMatchObject({language: null, seenAccountLanguage: 'en'});
  });

  it.each([null, undefined, 'es'])('changes nothing for an account language of %s', async (language) => {
    const app = signedIn('de');

    await accountLoaded(app, language);
    await settled();

    expect(app.getState().settings).toMatchObject({language: null, seenAccountLanguage: 'de'});
  });

  it('is not taken from an answer that arrives after signing out', async () => {
    let answer: (response: AxiosResponse) => void = () => undefined;
    vi.mocked(sendRequest).mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const app = signedIn('de');
    const loading = app.dispatch(accountEndpoints.getUserInfo.initiate());

    app.dispatch(logout());
    answer({data: {email: 'a@cookpal.invalid', language: 'fr'}} as AxiosResponse);
    await loading;
    await settled();

    expect(app.getState().settings).toMatchObject({language: null, seenAccountLanguage: null});
  });

  it('is forgotten on signing out, so whoever signs in next starts in the device\'s language', async () => {
    const app = signedIn('fr', 'fr');

    app.dispatch(logout());
    await settled();

    expect(app.getState().settings).toMatchObject({language: null, seenAccountLanguage: null});
    expect(i18n.changeLanguage).toHaveBeenLastCalledWith('es');
  });
});
