import {useScanNutritionLabelMutation, useScanPackageFrontMutation} from '../../api/endpoints/scan';
import {BRAND_MAX_LENGTH, PRODUCT_NAME_MAX_LENGTH} from '../nameLimits';
import {usePhotoScan} from './usePhotoScan';

// The values in the nutrition table on a package.
export const useLabelScan = (onRead: () => void, firstPhoto: string | undefined) => {
  const [submit] = useScanNutritionLabelMutation();
  return usePhotoScan((photoUri) => submit(photoUri).unwrap(), ({nutritionLabel}) => nutritionLabel, onRead, firstPhoto);
};

// The brand and name on the front of a package. With its barcode the brand is recognised more often.
export const useFrontScan = (onRead: () => void, barcode: string | undefined) => {
  const [submit] = useScanPackageFrontMutation();
  return usePhotoScan((photoUri) => submit({photoUri, barcode}).unwrap(), ({packageFront}) => packageFront && {
    brand: packageFront.brand?.slice(0, BRAND_MAX_LENGTH),
    name: packageFront.name?.slice(0, PRODUCT_NAME_MAX_LENGTH),
  }, onRead);
};
