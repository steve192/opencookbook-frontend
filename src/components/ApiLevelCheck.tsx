import * as Application from 'expo-application';
import {useEffect} from 'react';
import {useTranslation} from 'react-i18next';
import {Linking, Platform} from 'react-native';
import {SnackbarUtil} from '../helper/GlobalSnackbar';
import {apiLevelMismatchShown, selectUnshownMismatch} from '../redux/features/serverApiLevelSlice';
import {useAppDispatch, useAppSelector} from '../redux/hooks';

// Web updates itself through the service worker and iOS runs the web app; only Android has a store.
const openStore = Platform.OS === 'android' ?
  () => Linking.openURL('market://details?id=' + Application.applicationId)
      .catch(() => Linking.openURL('https://play.google.com/store/apps/details?id=' + Application.applicationId)) :
  undefined;

/**
 * Says once per run of the app and sign in when the app or the server is too old for the other.
 *
 * @return {null} nothing to render
 */
export const ApiLevelCheck = () => {
  const {t} = useTranslation('translation');
  const dispatch = useAppDispatch();
  const mismatch = useAppSelector(selectUnshownMismatch);

  useEffect(() => {
    if (!mismatch) {
      return;
    }
    dispatch(apiLevelMismatchShown());
    SnackbarUtil.show(mismatch === 'appOutdated' ?
      {message: t('apiLevel.appOutdated'), action: openStore && t('apiLevel.update'), onAction: openStore} :
      {message: t('apiLevel.serverOutdated')});
  }, [mismatch, dispatch, t]);

  return null;
};
