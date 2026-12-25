import {useTranslation} from 'react-i18next';
import {resolveAppVersion} from './appVersion';

export const useAppVersionLabel = () => {
  const {t} = useTranslation('translation');
  const {version, build} = resolveAppVersion();
  if (!version) {
    return '';
  }
  return build ? t('common.appVersionWithBuild', {version, build}) : t('common.appVersion', {version});
};
