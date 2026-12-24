import * as Localization from 'expo-localization';
import {AppLanguage, FALLBACK_LANGUAGE, isAppLanguage} from './languages';

export const deviceLanguage = Localization.getLocales()[0]?.languageCode ?? FALLBACK_LANGUAGE;

/**
 * @param {AppLanguage | null} chosen the language chosen in the settings, if one is
 * @return {string} the language the user wants: every request's Accept-Language asks for it, and the app shows it if it has it
 */
export const wantedLanguage = (chosen: AppLanguage | null): string => chosen ?? deviceLanguage;

/**
 * @param {AppLanguage | null} chosen the language chosen in the settings, if one is
 * @return {AppLanguage} the language the app shows for it, which is what the account is set to
 */
export const appLanguageFor = (chosen: AppLanguage | null): AppLanguage =>
  chosen ?? (isAppLanguage(deviceLanguage) ? deviceLanguage : FALLBACK_LANGUAGE);

/** What the device measures in; only "us" means imperial units in the kitchen. */
export const deviceMeasurementSystem = Localization.getLocales()[0]?.measurementSystem ?? null;
