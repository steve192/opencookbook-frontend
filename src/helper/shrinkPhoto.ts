import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
import {shrunkSize} from './photoSize';

/** Enough to recognise food in, and quick to send on mobile data. */
const LONGEST_SIDE = 1600;

/**
 * A smaller copy of a photo, to be sent to the server. Writing it anew also leaves out where the photo was taken.
 *
 * @param {string} uri where the photo is
 * @return {Promise<string>} where the copy is
 */
export const shrinkPhoto = async (uri: string): Promise<string> => {
  const context = ImageManipulator.manipulate(uri);
  const original = await context.renderAsync();
  const size = shrunkSize(original, LONGEST_SIDE);
  const shrunk = size ? await context.resize(size).renderAsync() : original;
  return (await shrunk.saveAsync({compress: 0.8, format: SaveFormat.JPEG})).uri;
};
