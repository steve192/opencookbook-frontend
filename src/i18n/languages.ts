import type {i18n as I18n} from 'i18next';
import de from './de.json';
import en from './en.json';
import fr from './fr.json';

/** Every language the app is translated into. Each file also names its language and holds the words its recipe steps are read with and its spoken commands. */
export const resources = {
  en: {
    translation: en,
  },
  de: {
    translation: de,
  },
  fr: {
    translation: fr,
  },
} as const;

export type AppLanguage = keyof typeof resources;

export const APP_LANGUAGES = Object.keys(resources) as AppLanguage[];

/** Shown on devices in a language the app has no translation for. */
export const FALLBACK_LANGUAGE: AppLanguage = 'en';

export const isAppLanguage = (language: string | null | undefined): language is AppLanguage =>
  APP_LANGUAGES.some((appLanguage) => appLanguage === language);

/**
 * @param {I18n} i18n the app's i18next instance
 * @return {string} the language the app shows, for formatting and for a request's lang parameter, whose answer sits among the
 *     app's own texts: "en" on a Spanish device
 */
export const shownLanguage = (i18n: I18n): string => i18n.resolvedLanguage ?? i18n.language;

type Translation = (typeof resources)[AppLanguage]['translation'];

/** The parts of a language file that hold its own words rather than a translation of English. */
export const OWN_WORD_SECTIONS = ['stepMatching', 'stepDurations', 'voiceControl'] as const;

/**
 * A recipe may be written in any language, so every language's words count.
 *
 * @param {string} key the part of the language files holding the words
 * @return {Array} that part of every language's file
 */
export const wordsOfEveryLanguage = <K extends Exclude<(typeof OWN_WORD_SECTIONS)[number], 'voiceControl'>>(key: K): Translation[K][] =>
  Object.values(resources).map((language) => language.translation[key]);

export type VoiceWords = Translation['voiceControl'];

/**
 * @param {I18n} i18n the app's i18next instance
 * @return {VoiceWords} what the user can say in the language the app shows
 */
export const voiceWords = (i18n: I18n): VoiceWords => resources[shownLanguage(i18n) as AppLanguage].translation.voiceControl;
