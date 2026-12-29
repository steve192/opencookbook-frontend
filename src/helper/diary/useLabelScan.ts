import {useEffect, useState} from 'react';
import {useScanNutritionLabelMutation} from '../../api/endpoints/scan';
import {NutritionLabel} from '../../api/types/scan';
import {useScanJob} from '../useScanJob';

/**
 * Reads photos of a nutrition table, one at a time.
 *
 * @param {string | undefined} firstPhoto read at once, if there is one
 * @return {object} how far the scan is, what was read last, and the ways to read a photo and to try the last one again
 */
export const useLabelScan = (firstPhoto: string | undefined) => {
  const {scan, start} = useScanJob();
  const [submit] = useScanNutritionLabelMutation();
  const [photo, setPhoto] = useState(firstPhoto);
  const [label, setLabel] = useState<NutritionLabel>();

  const read = async (uri: string) => {
    setPhoto(uri);
    const job = await start(() => submit(uri).unwrap());
    if (job) {
      setLabel(job.nutritionLabel);
    }
  };

  useEffect(() => {
    if (firstPhoto) {
      void read(firstPhoto);
    }
  }, []);

  return {scan, label, read, retry: () => photo && read(photo)};
};
