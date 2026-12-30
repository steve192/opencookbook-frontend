import {useEffect, useState} from 'react';
import {ScanJob} from '../../api/types/scan';
import {useScanJob} from '../useScanJob';

/**
 * Reads photos of a package, one at a time.
 *
 * @param {Function} submit sends a photo to be read
 * @param {Function} resultOf takes what was read out of the finished job
 * @param {Function} onRead told whenever there is a new result
 * @param {string | undefined} firstPhoto read at once, if there is one
 * @return {object} how far the scan is, its photo, what was read last, and the ways to read a photo, to try the last one again and to give up
 */
export const usePhotoScan = <T>(submit: (photoUri: string) => Promise<ScanJob>, resultOf: (job: ScanJob) => T | undefined,
  onRead: () => void, firstPhoto?: string) => {
  const {scan, start, cancel} = useScanJob();
  const [photo, setPhoto] = useState(firstPhoto);
  const [result, setResult] = useState<T>();

  const read = async (uri: string) => {
    setPhoto(uri);
    const job = await start(() => submit(uri));
    if (job) {
      setResult(resultOf(job));
      onRead();
    }
  };

  useEffect(() => {
    if (firstPhoto) {
      void read(firstPhoto);
    }
  }, []);

  return {scan, photo, result, read, cancel, retry: () => photo && read(photo)};
};
