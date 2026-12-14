export interface PhotoSize {
  width: number;
  height: number;
}

/**
 * @param {PhotoSize} photo how large a photo is
 * @param {number} longestSide how long its longer side may be
 * @return {Partial<PhotoSize> | undefined} the longer side's new length, the other following from it; nothing when
 *   the photo fits already
 */
export const shrunkSize = (photo: PhotoSize, longestSide: number): Partial<PhotoSize> | undefined => {
  if (Math.max(photo.width, photo.height) <= longestSide) {
    return undefined;
  }
  return photo.width >= photo.height ? {width: longestSide} : {height: longestSide};
};
