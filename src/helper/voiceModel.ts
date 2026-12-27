import {Directory, File, Paths} from 'expo-file-system';
import {apiLevelHeader, apiUrl, bearer} from '../api/client';
import {currentAccessToken, renewTokens} from '../api/session';
import {unzip} from '../../modules/voice-control';

const root = () => new Directory(Paths.document, 'voice');
const directoryOf = (language: string) => new Directory(root(), language);

export const isVoiceModelInstalled = (language: string): boolean => directoryOf(language).exists;

/**
 * @param {string} language the language's code
 * @return {string} where its model is, as the recognizer takes it: a path, not a URI
 */
export const voiceModelPath = (language: string): string => decodeURIComponent(directoryOf(language).uri.replace('file://', ''));

/**
 * Loads a language's voice model from the server onto the device.
 *
 * @param {string} language the language's code
 * @param {Function} onProgress told how much has arrived, from 0 to 1
 * @param {AbortSignal} signal calls it off
 * @return {Promise<void>} resolves once the model can be used
 */
export const installVoiceModel = async (language: string, onProgress: (progress: number) => void, signal: AbortSignal): Promise<void> => {
  // Unpacked aside and moved in one go, so a model that is there is complete.
  const unfinished = new Directory(Paths.cache, `voice-${Date.now()}`);
  unfinished.create();
  try {
    const archive = new File(unfinished, 'model.zip');
    // The file system downloads without the api client, so it could not renew an expired token on the way.
    await renewTokens();
    await File.downloadFileAsync(await apiUrl(`/voice-models/${language}`), archive, {
      headers: {...apiLevelHeader, ...bearer(await currentAccessToken())},
      signal,
      onProgress: ({bytesWritten, totalBytes}) => onProgress(totalBytes > 0 ? bytesWritten / totalBytes : 0),
    });
    const unpacked = new Directory(unfinished, 'unpacked');
    await unzip(archive.uri, unpacked.uri);
    signal.throwIfAborted();
    // Another screen may have installed it meanwhile; moved onto that one, it would land inside it.
    if (!isVoiceModelInstalled(language)) {
      const [model] = unpacked.list();
      root().create({idempotent: true});
      await model.move(directoryOf(language));
    }
  } finally {
    unfinished.delete();
  }
};
