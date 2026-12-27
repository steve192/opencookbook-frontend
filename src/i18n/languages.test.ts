import {describe, expect, it} from 'vitest';
import {APP_LANGUAGES, OWN_WORD_SECTIONS, resources} from './languages';

const PLURAL = /_(zero|one|two|few|many|other)$/;
/** Counts of everyday life: French has a form of its own from a million on, which no text here reaches. */
const COUNTS = [0, 1, 2, 3, 5, 11, 21];
const PLACEHOLDER = /\{\{\s*([\w.]+)/g;

const leaves = (node: unknown, path = ''): Map<string, unknown> => {
  if (node === null || typeof node !== 'object' || Array.isArray(node)) {
    return new Map([[path, node]]);
  }
  return new Map(Object.entries(node).flatMap(([key, value]) => [...leaves(value, path ? `${path}.${key}` : key)]));
};

const placeholders = (text: unknown) =>
  [...JSON.stringify(text).matchAll(PLACEHOLDER)].map((match) => match[1]).sort();

const english = leaves(resources.en.translation);

const isTranslation = (path: string) =>
  !OWN_WORD_SECTIONS.some((section) => path === section || path.startsWith(`${section}.`));

describe.each(APP_LANGUAGES.filter((language) => language !== 'en'))('%s', (language) => {
  const texts = leaves(resources[language].translation);

  it('has every English text, in the plural forms the language needs', () => {
    const rules = new Intl.PluralRules(language);
    const forms = [...new Set(COUNTS.map((count) => rules.select(count)))];
    // A language may need plural forms where English has one text for every count.
    const isPlural = (path: string) => !path.endsWith('_zero') && (PLURAL.test(path) || !texts.has(path));
    const needed = [...english.keys()].filter(isTranslation).flatMap((path) =>
      isPlural(path) ? forms.map((form) => `${path.replace(PLURAL, '')}_${form}`) : [path]);
    expect([...new Set(needed)].filter((path) => !texts.has(path))).toEqual([]);
  });

  it('has no text English lacks', () => {
    const extra = [...texts.keys()].filter(isTranslation).filter((path) =>
      !english.has(path) && !english.has(path.replace(PLURAL, '')) && !english.has(path.replace(PLURAL, '_other')));
    expect(extra).toEqual([]);
  });

  it('fills in what English fills in', () => {
    const differing = [...texts.entries()].filter(([path]) => isTranslation(path)).filter(([path, text]) => {
      const original = english.get(path) ?? english.get(path.replace(PLURAL, '')) ??
        english.get(path.replace(PLURAL, '_other'));
      return JSON.stringify(placeholders(original)) !== JSON.stringify(placeholders(text));
    }).map(([path]) => path);
    expect(differing).toEqual([]);
  });

  it('names its language and the words its steps are read with', () => {
    const translation = resources[language].translation;
    expect(translation.languageName).not.toBe(resources.en.translation.languageName);
    expect(translation.stepMatching.stopwords.length).toBeGreaterThan(0);
    expect(translation.stepMatching.inflectionEndings.length).toBeGreaterThan(0);
    for (const words of Object.values(translation.stepDurations)) {
      expect(words.length).toBeGreaterThan(0);
    }
    expect(translation.voiceControl.wakePhrase).not.toBe('');
    for (const phrases of Object.values(translation.voiceControl.commands)) {
      expect(phrases.length).toBeGreaterThan(0);
    }
  });
});

describe('French texts', () => {
  it('put only the narrow no-break space before ? ! : ;, so a line never starts with one', () => {
    const translations = [...leaves(resources.fr.translation).entries()].filter(([path]) => isTranslation(path));
    const plainSpaced = translations.filter(([, text]) => typeof text === 'string' &&
      /[ \u00a0][?!:;]/.test(text.replace(/\{\{[^}]*\}\}/g, ''))).map(([path]) => path);
    expect(plainSpaced).toEqual([]);
  });
});
