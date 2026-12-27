import {VoiceWords} from '../i18n/languages';

export type VoiceCommand = keyof VoiceWords['commands'];

const UNKNOWN = '[unk]';

const spoken = (phrase: string) => phrase.toLowerCase();

const wordsIn = (phrase: string) => phrase.split(' ').filter((word) => word.length > 0);

const commandPhrases = (words: VoiceWords): [VoiceCommand, string][] =>
  (Object.keys(words.commands) as VoiceCommand[]).flatMap((command) =>
    words.commands[command].map((phrase): [VoiceCommand, string] => [command, spoken(phrase)]));

/**
 * Everything the recognizer may answer with. Besides the full commands it knows their parts and
 * everyday words: without them it would press ordinary talk into the nearest command.
 *
 * @param {VoiceWords} words the language's spoken words
 * @return {string[]} the phrases, each once
 */
export const recognizerPhrases = (words: VoiceWords): string[] => {
  const wakePhrase = spoken(words.wakePhrase);
  const commands = commandPhrases(words).map(([, phrase]) => phrase);
  return [...new Set([
    ...commands.map((command) => `${wakePhrase} ${command}`),
    ...commands,
    wakePhrase,
    ...wordsIn(wakePhrase),
    ...words.otherWords,
    UNKNOWN,
  ])];
};

const includesPhrase = (heard: string, phrase: string) => ` ${wordsIn(heard).join(' ')} `.includes(` ${phrase} `);

export const hasWakePhrase = (heard: string, words: VoiceWords): boolean => includesPhrase(heard, spoken(words.wakePhrase));

/** What one stretch of speech asked for. */
interface HeardSpeech {
  command?: VoiceCommand;
  /** Only the wake phrase was said, so the command is still to come. */
  awaitingCommand: boolean;
}

/**
 * Reads a command out of what was heard. It counts only right after the wake phrase, or as all that
 * was said when the wake phrase came just before.
 *
 * @param {string} heard what the recognizer understood, from one pause to the next
 * @param {VoiceWords} words the language's spoken words
 * @param {boolean} awaitingCommand whether the wake phrase was said just before
 * @return {HeardSpeech} the command, if there was one
 */
export const readSpeech = (heard: string, words: VoiceWords, awaitingCommand: boolean): HeardSpeech => {
  const known = wordsIn(heard).filter((word) => word !== UNKNOWN).join(' ');
  const wakePhrase = spoken(words.wakePhrase);
  const said = commandPhrases(words).find(([, phrase]) =>
    includesPhrase(heard, `${wakePhrase} ${phrase}`) || (awaitingCommand && known === phrase));
  return {command: said?.[0], awaitingCommand: known === wakePhrase};
};
