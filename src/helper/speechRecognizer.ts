import * as Vosk from 'react-native-vosk';

interface Listening {
  /** Where the language's voice model is. */
  modelPath: string;
  phrases: string[];
  onReady: () => void;
  /** Called at every pause with what was said before it. */
  onSpeech: (heard: string) => void;
  /** Called while somebody talks, with what was understood so far. */
  onPartialSpeech: (heard: string) => void;
  onError: () => void;
}

// There is one recognizer: the next one waits until the one before has let go of it.
let released: Promise<void> = Promise.resolve();

/**
 * Listens on the microphone, which the user has to have allowed. Nothing leaves the device.
 *
 * @param {Listening} listening what to listen for, and who to tell
 * @return {Function} stops listening
 */
export const listenForSpeech = ({modelPath, phrases, onReady, onSpeech, onPartialSpeech, onError}: Listening): () => void => {
  let stopped = false;
  const subscriptions = [Vosk.onResult(onSpeech), Vosk.onPartialResult(onPartialSpeech), Vosk.onError(onError)];

  const start = async () => {
    await released;
    if (!stopped) {
      await Vosk.loadModel(modelPath);
    }
    if (!stopped) {
      await Vosk.start({grammar: phrases});
    }
    if (!stopped) {
      onReady();
    }
  };
  const started = start().catch(() => {
    if (!stopped) {
      onError();
    }
  });

  return () => {
    stopped = true;
    subscriptions.forEach((subscription) => subscription.remove());
    released = started.then(() => Vosk.unload());
  };
};
