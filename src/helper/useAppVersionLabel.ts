import {useTranslation} from 'react-i18next';
import {shownLanguage} from '../i18n/languages';
import {resolveAppVersion} from './appVersion';

// Written by scripts/build-time.mjs on every Metro start; only a preview build has a time.
const buildTime = (): string | null => require('./buildTime.generated.json').builtAt;

export const useAppVersionLabel = () => {
  const {t, i18n} = useTranslation('translation');
  const {version, build} = resolveAppVersion();
  if (!version) {
    return '';
  }
  const label = build ? t('common.appVersionWithBuild', {version, build}) : t('common.appVersion', {version});
  const builtAt = buildTime();
  if (!builtAt) {
    return label;
  }
  const time = new Date(builtAt).toLocaleString(shownLanguage(i18n), {dateStyle: 'short', timeStyle: 'short'});
  return t('common.appVersionPreview', {label, time});
};
