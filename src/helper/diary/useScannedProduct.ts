import {skipToken} from '@reduxjs/toolkit/query';
import {useGetScannedProductQuery} from '../../api/endpoints/diary';
import {useInstanceFeatures} from '../useInstanceFeatures';
import {useDiaryProduct} from './useDiaryProduct';

/**
 * @param {string | undefined} barcode what was scanned; undefined asks for nothing
 * @return {object} what it is according to the people here and to Open Food Facts, or that neither knows it
 */
export const useScannedProduct = (barcode: string | undefined) => {
  // Only a server that has the data also has the endpoint that asks both.
  const asksBoth = useInstanceFeatures().openFoodFacts !== null;
  const {product, ...own} = useDiaryProduct(asksBoth ? undefined : barcode);
  const {currentData, error, refetch} = useGetScannedProductQuery(asksBoth && barcode ? barcode : skipToken);
  if (!asksBoth) {
    return {...own, own: product, openFoodFacts: undefined};
  }
  return {
    own: currentData?.own ?? undefined,
    openFoodFacts: currentData?.openFoodFacts ?? undefined,
    unknown: currentData !== undefined && !currentData.own && !currentData.openFoodFacts,
    error, refetch,
  };
};
