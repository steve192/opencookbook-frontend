import {useTranslation} from 'react-i18next';
import {ScanJob} from '../api/types/scan';
import {jobsAhead} from './scanJob';

// Says how many scans are ahead of one, where there are any.
export const useQueueHint = () => {
  const {t} = useTranslation('translation');
  return (job?: ScanJob) => {
    const ahead = jobsAhead(job?.status ?? 'QUEUED', job?.queuePosition);
    return ahead === undefined ? undefined : t('scan.queuedBehind', {count: ahead});
  };
};
