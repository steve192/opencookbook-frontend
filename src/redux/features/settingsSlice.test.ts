import {describe, expect, it} from 'vitest';
import {logout} from './authSlice';
import reducer, {
  accountLanguageSeen, changeBackendUrl, changeTheme, ingredientEntryChosen, languageChosen, recentlyBoughtToggled,
} from './settingsSlice';

const initialState = () => reducer(undefined, {type: '@@INIT'});

describe('settingsSlice', () => {
  it('starts on the system theme and device language with no backend url, taking ingredients as text, showing recently bought', () => {
    expect(initialState()).toEqual(
        {theme: 'system', backendUrl: '', ingredientEntry: 'text', recentlyBoughtCollapsed: false, language: null,
          seenAccountLanguage: null});
  });

  it('remembers a chosen language and going back to the device language', () => {
    const german = reducer(initialState(), languageChosen('de'));
    expect(german.language).toBe('de');
    expect(reducer(german, languageChosen(null)).language).toBeNull();
  });

  it('forgets the language and the account\'s on signing out', () => {
    const french = reducer(reducer(initialState(), languageChosen('fr')), accountLanguageSeen('fr'));
    expect(french).toMatchObject({language: 'fr', seenAccountLanguage: 'fr'});
    expect(reducer(french, logout())).toMatchObject({language: null, seenAccountLanguage: null});
  });

  it('collapses and expands recently bought', () => {
    const collapsed = reducer(initialState(), recentlyBoughtToggled());
    expect(collapsed.recentlyBoughtCollapsed).toBe(true);
    expect(reducer(collapsed, recentlyBoughtToggled()).recentlyBoughtCollapsed).toBe(false);
  });

  it('remembers how ingredients are entered', () => {
    expect(reducer(initialState(), ingredientEntryChosen('fields')).ingredientEntry).toBe('fields');
  });

  it.each(['light', 'dark', 'system'] as const)('stores the %s theme', (theme) => {
    expect(reducer(initialState(), changeTheme(theme)).theme).toBe(theme);
  });

  it('leaves the theme untouched when the backend url changes', () => {
    const withTheme = reducer(initialState(), changeTheme('dark'));
    expect(reducer(withTheme, changeBackendUrl('https://example.test'))).toEqual(
        {theme: 'dark', backendUrl: 'https://example.test', ingredientEntry: 'text', recentlyBoughtCollapsed: false,
          language: null, seenAccountLanguage: null});
  });
});
