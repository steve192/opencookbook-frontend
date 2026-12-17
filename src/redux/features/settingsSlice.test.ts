import {describe, expect, it} from 'vitest';
import reducer, {changeBackendUrl, changeTheme, ingredientEntryChosen, recentlyBoughtToggled} from './settingsSlice';

const initialState = () => reducer(undefined, {type: '@@INIT'});

describe('settingsSlice', () => {
  it('starts on the system theme with no backend url, taking ingredients as text, showing recently bought', () => {
    expect(initialState()).toEqual(
        {theme: 'system', backendUrl: '', ingredientEntry: 'text', recentlyBoughtCollapsed: false});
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
        {theme: 'dark', backendUrl: 'https://example.test', ingredientEntry: 'text', recentlyBoughtCollapsed: false});
  });
});
