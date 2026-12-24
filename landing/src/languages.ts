// The languages of the site; English is the default, at the root.
export const languages = ['en', 'de', 'fr'] as const;

export type Lang = (typeof languages)[number];

/** Open Graph's locale for each language. */
export const ogLocales: Record<Lang, string> = { en: 'en_US', de: 'de_DE', fr: 'fr_FR' };
