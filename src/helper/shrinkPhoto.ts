import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';

/** Longest sides in pixels, no more than needed: people send photos on mobile data. */
export const PHOTO_SIZES = {
  /** Enough to show a recipe or recognise food in. */
  picture: 1600,
  /** Enough to read the small print on a package that fills only part of the photo. */
  smallPrint: 2600,
};

/**
 * A smaller copy of a photo, to be sent to the server. Writing it anew also leaves out where the photo was taken.
 *
 * @param {string} uri where the photo is
 * @param {number} longestSide in pixels
 * @return {Promise<string>} where the copy is
 */
export const shrinkPhoto = async (uri: string, longestSide: number): Promise<string> => {
  const shrunk = await ImageManipulator.manipulate(uri, {maxWidth: longestSide, maxHeight: longestSide}).renderAsync();
  return (await shrunk.saveAsync({compress: 0.8, format: SaveFormat.JPEG})).uri;
};
