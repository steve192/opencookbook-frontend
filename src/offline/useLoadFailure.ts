import {useTranslation} from 'react-i18next';
import {errorMessageKey} from '../helper/apiErrorMessage';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {probeRequested, selectIsServerUnreachable} from './connectivitySlice';
import {useIsOnline} from './useIsOnline';

interface LoadFailure {
  icon: string;
  message: string;
  hint?: string;
  /** Absent when trying again is pointless, as without a network. */
  retry?: () => void;
}

/**
 * Why data that was never loaded is missing.
 *
 * @param {unknown} error what reading it failed with, if it did
 * @param {Function} onRetry reads it again
 * @return {LoadFailure | undefined} what to tell the reader, undefined while still loading
 */
export const useLoadFailure = (error: unknown, onRetry: () => void): LoadFailure | undefined => {
  const {t} = useTranslation('translation');
  const dispatch = useAppDispatch();
  const online = useIsOnline();
  const unreachable = useAppSelector(selectIsServerUnreachable);

  if (online) {
    return error ? {icon: 'alert-circle-outline', message: t(errorMessageKey(error)), retry: onRetry} : undefined;
  }
  if (unreachable) {
    return {icon: 'cloud-off-outline', message: t('offline.unreachable'), hint: t('offline.unreachableHint'),
      // Nothing is read while offline; what is missing is read again once the server answers.
      retry: () => dispatch(probeRequested())};
  }
  return {icon: 'cloud-off-outline', message: t('offline.notCached'), hint: t('offline.notCachedHint')};
};
