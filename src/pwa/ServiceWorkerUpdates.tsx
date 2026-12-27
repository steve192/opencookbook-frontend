import {useEffect} from 'react';
import {useTranslation} from 'react-i18next';
import {SnackbarUtil} from '../helper/GlobalSnackbar';
import {UPDATE_NOTICE_ENABLED} from '../updateNotice';
import {registerServiceWorker} from './serviceWorker';

/**
 * Downloads new versions of the web app, and offers them at once if the update notice is enabled.
 *
 * @return {null} nothing to render
 */
export const ServiceWorkerUpdates = () => {
  const {t} = useTranslation('translation');
  useEffect(() => {
    registerServiceWorker((reload) => UPDATE_NOTICE_ENABLED && SnackbarUtil.show({
      message: t('pwa.update.available'),
      action: t('pwa.update.reload'),
      onAction: reload,
      duration: Number.POSITIVE_INFINITY,
    })).catch((error) => console.error('Service worker registration failed', error));
  }, []);
  return null;
};
