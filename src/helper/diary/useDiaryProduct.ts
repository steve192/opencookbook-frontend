import {skipToken} from '@reduxjs/toolkit/query';
import {toApiError} from '../../api/ApiError';
import {useGetDiaryProductQuery} from '../../api/endpoints/diary';

/**
 * @param {string | undefined} barcode what was scanned; undefined asks for nothing
 * @return {object} the product, or that nobody knows it
 */
export const useDiaryProduct = (barcode: string | undefined) => {
  const {currentData, error, isFetching, ...query} = useGetDiaryProductQuery(barcode ?? skipToken);
  const unknown = !isFetching && error !== undefined && toApiError(error).status === 404;
  // A product that was deleted stays in the cache.
  return {...query, error, unknown, product: unknown ? undefined : currentData};
};
