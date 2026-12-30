import {api, KEEP_BRIEFLY_SECONDS} from '../api';
import type {ApiRequest, baseQuery} from '../baseQuery';
import {formImage} from '../formImage';
import {imageForm, uploadRequest} from '../upload';
import {BlockAreas} from '../../helper/recipeScanBlocks';
import {DonatedScan} from '../../helper/recipeDraftHandover';
import {DetectedPage, ScanJob} from '../types/scan';

type BaseQuery = (request: ApiRequest) => ReturnType<typeof baseQuery>;

const upload = async <T>(send: BaseQuery, url: string, body: FormData) => {
  const result = await send(uploadRequest(url, body));
  return result.error ? {error: result.error} : {data: result.data as T};
};

const scanApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Several pictures are one scan: a recipe printed across a spread would otherwise be two halves.
    scanRecipe: builder.mutation<ScanJob, {imageUris: string[], payload: string, trainingConsent: boolean}>({
      queryFn: async ({imageUris, payload, trainingConsent}, _api, _extra, baseQuery) => {
        const body = new FormData();
        for (const image of await Promise.all(imageUris.map(formImage))) {
          body.append('images', image);
        }
        body.append('payload', payload);
        body.append('trainingConsent', String(trainingConsent));
        return upload<ScanJob>(baseQuery, '/ml/recipe-ocr', body);
      },
    }),
    // Shares the daily allowance of recipe scans; the photo is never kept for improving recognition.
    scanIngredients: builder.mutation<ScanJob, string>({
      queryFn: async (imageUri, _api, _extra, baseQuery) => upload<ScanJob>(baseQuery, '/ml/ingredient-scan', await imageForm('image', imageUri)),
    }),
    // Has a daily allowance of its own; the photo is never kept for improving recognition.
    scanNutritionLabel: builder.mutation<ScanJob, string>({
      queryFn: async (imageUri, _api, _extra, baseQuery) => upload<ScanJob>(baseQuery, '/ml/nutrition-label', await imageForm('image', imageUri)),
    }),
    // Shares the allowance of nutrition labels; the photo is never kept either.
    scanPackageFront: builder.mutation<ScanJob, {photoUri: string, barcode?: string}>({
      queryFn: async ({photoUri, barcode}, _api, _extra, baseQuery) => {
        const body = await imageForm('image', photoUri);
        if (barcode) {
          body.append('barcode', barcode);
        }
        return upload<ScanJob>(baseQuery, '/ml/package-front', body);
      },
    }),
    // Answered at once and costs no allowance, so it is asked for every picture taken.
    detectPageEdges: builder.mutation<DetectedPage, string>({
      queryFn: async (imageUri, _api, _extra, baseQuery) => upload<DetectedPage>(baseQuery, '/ml/page-edges', await imageForm('image', imageUri)),
    }),
    getScanJob: builder.query<ScanJob, string>({
      query: (jobId) => ({url: `/ml/jobs/${jobId}`}),
      keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
    }),
    // Relabels what has been read already rather than reading it again.
    refineRecipeScan: builder.mutation<ScanJob, {jobId: string, corrections: BlockAreas}>({
      query: ({jobId, corrections}) => ({url: `/ml/jobs/${jobId}/refine`, method: 'POST', body: {blocks: corrections}}),
    }),
    // Kept by the server to improve recognition.
    reportScanOutcome: builder.mutation<void, DonatedScan & {recipeId: number}>({
      query: ({jobId, recipeId, confirmed}) =>
        ({url: `/ml/jobs/${jobId}/outcome`, method: 'POST', body: {recipeId, blocks: confirmed}}),
    }),
    // Gives up a scan, so its place in the queue is not spent on something nobody wants.
    cancelScanJob: builder.mutation<void, string>({
      query: (jobId) => ({url: `/ml/jobs/${jobId}`, method: 'DELETE'}),
    }),
    // Whether there are donated scans that could stay when the account is deleted.
    getDonatedScans: builder.query<{canOutliveAccount: boolean}, void>({
      query: () => ({url: '/ml/training-data'}),
      keepUnusedDataFor: KEEP_BRIEFLY_SECONDS,
    }),
    // Withdraws consent: the photographs kept for improving recognition are deleted, with all that came of them.
    deleteScanTrainingData: builder.mutation<void, void>({
      query: () => ({url: '/ml/training-data', method: 'DELETE'}),
    }),
  }),
});

export const {
  useScanRecipeMutation,
  useScanIngredientsMutation,
  useScanNutritionLabelMutation,
  useScanPackageFrontMutation,
  useDetectPageEdgesMutation,
  useLazyGetScanJobQuery,
  useRefineRecipeScanMutation,
  useReportScanOutcomeMutation,
  useCancelScanJobMutation,
  useGetDonatedScansQuery,
  useDeleteScanTrainingDataMutation,
} = scanApi;
