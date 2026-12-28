import {File, Paths} from 'expo-file-system';
import {shareAsync} from 'expo-sharing';

/**
 * Hands a text over as a file: to another app on a phone, to the downloads in a browser.
 *
 * @param {string} name the name of the file
 * @param {string} type its media type
 * @param {string} text what is in it
 */
export const saveTextFile = async (name: string, type: string, text: string): Promise<void> => {
  const file = new File(Paths.cache, name);
  file.create({overwrite: true});
  await file.write(text);
  await shareAsync(file.uri, {mimeType: type, dialogTitle: name});
};
