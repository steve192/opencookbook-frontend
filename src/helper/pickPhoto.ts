import * as ImagePicker from 'expo-image-picker';
import {TFunction} from 'i18next';
import {SnackbarUtil} from './GlobalSnackbar';
import {shrinkPhoto} from './shrinkPhoto';

export type PhotoSource = 'camera' | 'library';

const OPTIONS: ImagePicker.ImagePickerOptions = {quality: 0.8};

/**
 * Lets somebody take or choose one photo, and says so when that is not possible.
 *
 * @param {TFunction} t the translation function of the calling screen
 * @param {PhotoSource} source where the photo comes from
 * @return {Promise<string | undefined>} where the photo is, or nothing when there is none
 */
export const pickPhoto = async (t: TFunction, source: PhotoSource): Promise<string | undefined> => {
  try {
    if (source === 'library') {
      return uriOf(await ImagePicker.launchImageLibraryAsync(OPTIONS));
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.granted) {
      return uriOf(await ImagePicker.launchCameraAsync(OPTIONS));
    }
    SnackbarUtil.show({message: t('photo.cameraRefused')});
  } catch {
    SnackbarUtil.show({message: t('photo.failed')});
  }
  return undefined;
};

/**
 * Like pickPhoto, for photos nobody has to read small print on.
 *
 * @param {TFunction} t the translation function of the calling screen
 * @param {PhotoSource} source where the photo comes from
 * @return {Promise<string | undefined>} where the smaller copy is, or nothing when there is none
 */
export const pickShrunkPhoto = async (t: TFunction, source: PhotoSource): Promise<string | undefined> => {
  const uri = await pickPhoto(t, source);
  try {
    return uri && await shrinkPhoto(uri);
  } catch {
    SnackbarUtil.show({message: t('photo.failed')});
    return undefined;
  }
};

const uriOf = (result: ImagePicker.ImagePickerResult) => result.assets?.[0]?.uri;
