import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {AppLanguage} from '../../i18n/languages';
import {logout} from './authSlice';

type themes = 'light' | 'dark' | 'system';

/** How the recipe editor takes ingredients: one text line each, or amount, unit and name apart. */
export type IngredientEntry = 'text' | 'fields';

export interface SettingsState {
    theme: themes;
    backendUrl: string;
    ingredientEntry: IngredientEntry;
    recentlyBoughtCollapsed: boolean;
    /** The language chosen on this device or taken from the account; none follows the device's language. */
    language: AppLanguage | null;
    /** The account's language as this device last saw it, so that only a change of it is taken over. */
    seenAccountLanguage: AppLanguage | null;
}

const initialState: SettingsState = {
  theme: 'system',
  backendUrl: '',
  ingredientEntry: 'text',
  recentlyBoughtCollapsed: false,
  language: null,
  seenAccountLanguage: null,
};

export const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    changeTheme: (state, action: PayloadAction<themes>) => {
      state.theme = action.payload;
    },
    changeBackendUrl: (state, action: PayloadAction<string>) => {
      state.backendUrl = action.payload;
    },
    ingredientEntryChosen: (state, action: PayloadAction<IngredientEntry>) => {
      state.ingredientEntry = action.payload;
    },
    recentlyBoughtToggled: (state) => {
      state.recentlyBoughtCollapsed = !state.recentlyBoughtCollapsed;
    },
    languageChosen: (state, action: PayloadAction<AppLanguage | null>) => {
      state.language = action.payload;
    },
    accountLanguageSeen: (state, action: PayloadAction<AppLanguage>) => {
      state.seenAccountLanguage = action.payload;
    },
    accountLanguageAdopted: (state, action: PayloadAction<AppLanguage>) => {
      state.language = action.payload;
    },
  },
  extraReducers: (builder) => {
    // The language is the account's, so whoever signs in next starts in the device's.
    builder.addCase(logout, (state) => {
      state.language = null;
      state.seenAccountLanguage = null;
    });
  },
});

export const {
  changeTheme, changeBackendUrl, ingredientEntryChosen, recentlyBoughtToggled, languageChosen, accountLanguageSeen,
  accountLanguageAdopted,
} = settingsSlice.actions;

export default settingsSlice.reducer;
