import * as Speech from 'expo-speech';
import {useEffect, useRef, useState} from 'react';

// The phone's voice takes texts up to a length, so long ones are cut between words.
const portions = (text: string): string[] =>
  text.match(new RegExp(`\\S[\\s\\S]{0,${Speech.maxSpeechInputLength - 1}}(?=\\s|$)`, 'g')) ?? [];

const hasVoiceFor = async (language: string) =>
  (await Speech.getAvailableVoicesAsync()).some((voice) => voice.language.split(/[-_]/)[0] === language);

/**
 * Reads texts with the phone's own voice.
 *
 * @param {Function} onUnavailable told when the phone has no voice for the language, or it fails
 * @return {object} whether it is reading, and how to start and stop it
 */
export const useReadAloud = (onUnavailable: () => void) => {
  const [reading, setReading] = useState(false);
  // Told apart from the reading before, whose end is announced after it was stopped.
  const current = useRef(0);

  const stop = () => {
    current.current++;
    setReading(false);
    void Speech.stop();
  };

  const read = async (text: string, language: string) => {
    stop();
    const texts = portions(text);
    if (texts.length === 0) {
      return;
    }
    const mine = current.current;
    const isCurrent = () => mine === current.current;
    const fail = () => {
      if (isCurrent()) {
        stop();
        onUnavailable();
      }
    };
    setReading(true);
    if (!await hasVoiceFor(language).catch(() => false)) {
      fail();
      return;
    }
    if (!isCurrent()) {
      return;
    }
    texts.forEach((portion, index) => Speech.speak(portion, {
      language,
      onDone: () => {
        if (isCurrent() && index === texts.length - 1) {
          setReading(false);
        }
      },
      onError: fail,
    }));
  };

  useEffect(() => stop, []);

  return {reading, read, stop};
};
