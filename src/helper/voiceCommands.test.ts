import {describe, expect, it} from 'vitest';
import {APP_LANGUAGES, resources} from '../i18n/languages';
import {hasWakePhrase, readSpeech, recognizerPhrases, VoiceCommand} from './voiceCommands';

describe.each(APP_LANGUAGES)('voice commands in %s', (language) => {
  const words = resources[language].translation.voiceControl;
  const wakePhrase = words.wakePhrase.toLowerCase();
  const commands = (Object.keys(words.commands) as VoiceCommand[]).flatMap((command) =>
    words.commands[command].map((phrase) => ({command, phrase: phrase.toLowerCase()})));

  it('takes a command after the wake phrase, whatever is said around them', () => {
    for (const {command, phrase} of commands) {
      expect(readSpeech(`${wakePhrase} ${phrase}`, words, false).command).toBe(command);
      expect(readSpeech(`[unk] ${wakePhrase} ${phrase} [unk]`, words, false).command).toBe(command);
    }
  });

  it('ignores a command nobody called for', () => {
    for (const {phrase} of commands) {
      expect(readSpeech(phrase, words, false).command).toBeUndefined();
      expect(readSpeech(`${wakePhrase} [unk] ${phrase}`, words, false).command).toBeUndefined();
    }
  });

  it('takes the command on its own right after the wake phrase alone', () => {
    expect(readSpeech(`[unk] ${wakePhrase}`, words, false)).toEqual({command: undefined, awaitingCommand: true});
    for (const {command, phrase} of commands) {
      expect(readSpeech(`${phrase} [unk]`, words, true)).toEqual({command, awaitingCommand: false});
    }
    expect(readSpeech(`${words.otherWords[0]} ${commands[0].phrase}`, words, true).command).toBeUndefined();
  });

  it('knows the wake phrase in the middle of other talk', () => {
    expect(hasWakePhrase(`[unk] ${wakePhrase} [unk]`, words)).toBe(true);
    expect(hasWakePhrase(words.otherWords.join(' '), words)).toBe(false);
  });

  it('offers the recognizer every phrase once, in lower case, and a way to say none of them', () => {
    const phrases = recognizerPhrases(words);
    expect(new Set(phrases).size).toBe(phrases.length);
    expect(phrases).toEqual(phrases.map((phrase) => phrase.toLowerCase()));
    expect(phrases).toEqual(expect.arrayContaining(['[unk]', wakePhrase, `${wakePhrase} ${commands[0].phrase}`]));
  });
});
