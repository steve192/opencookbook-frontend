import * as ImagePicker from 'expo-image-picker';
import {TFunction} from 'i18next';
import {SnackbarUtil} from './GlobalSnackbar';

export type PhotoSource = 'camera' | 'library';

/**
 * Lets somebody take or choose one photo, and says so when the app may not.
 *
 * @param {TFunction} t the translation function of the calling screen
 * @param {PhotoSource} source where the photo comes from
 * @return {Promise<string | undefined>} where the photo is, or nothing when there is none
 */
export const pickPhoto = async (t: TFunction, source: PhotoSource): Promise<string | undefined> => {
  const permission = source === 'camera' ?
    await ImagePicker.requestCameraPermissionsAsync() :
    await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    SnackbarUtil.show({message: t('screens.recipeScan.permissionRefused')});
    return undefined;
  }

  const result = source === 'camera' ?
    await ImagePicker.launchCameraAsync({quality: 0.8}) :
    await ImagePicker.launchImageLibraryAsync({quality: 0.8});
  return result.assets?.[0]?.uri;
};
