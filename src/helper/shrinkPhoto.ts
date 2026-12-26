import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';

/** Enough to show a recipe or recognise food in, and quick to send on mobile data. */
const LONGEST_SIDE = 1600;

/**
 * A smaller copy of a photo, to be sent to the server. Writing it anew also leaves out where the photo was taken.
 *
 * @param {string} uri where the photo is
 * @return {Promise<string>} where the copy is
 */
export const shrinkPhoto = async (uri: string): Promise<string> => {
  const shrunk = await ImageManipulator.manipulate(uri, {maxWidth: LONGEST_SIDE, maxHeight: LONGEST_SIDE}).renderAsync();
  return (await shrunk.saveAsync({compress: 0.8, format: SaveFormat.JPEG})).uri;
};
