// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {NutritionLabel, ScanJob} from '../../api/types/scan';
import {useLabelScan} from './useLabelScan';

const submit = vi.hoisted(() => vi.fn<(photoUri: string) => Promise<ScanJob>>());

vi.mock('../../api/endpoints/scan', () => ({
  useScanNutritionLabelMutation: () => [(photoUri: string) => ({unwrap: () => submit(photoUri)})],
  useLazyGetScanJobQuery: () => [vi.fn()],
  useCancelScanJobMutation: () => [vi.fn()],
}));

const label = (fat: number) => ({nutrients: {fat}, unit: 'GRAM'}) as NutritionLabel;
const read = (nutritionLabel: NutritionLabel): ScanJob => ({id: 'job-1', jobType: 'nutrition_label', status: 'COMPLETED', nutritionLabel});
const failed: ScanJob = {id: 'job-2', jobType: 'nutrition_label', status: 'FAILED', error: {code: 'SCAN_TIMED_OUT', retryable: true}};

const open = async (photo?: string) => {
  const {result} = renderHook(() => useLabelScan(photo));
  await act(async () => {});
  return result;
};

describe('reading a nutrition table', () => {
  beforeEach(() => submit.mockReset());
  afterEach(cleanup);

  it('starts with the photo taken before', async () => {
    submit.mockResolvedValue(read(label(14)));

    const result = await open('first.jpg');

    expect(submit).toHaveBeenCalledExactlyOnceWith('first.jpg');
    expect(result.current.label).toEqual(label(14));
  });

  it('waits for a photo where there is none yet', async () => {
    const result = await open();

    expect(submit).not.toHaveBeenCalled();
    expect(result.current.scan.state).toBe('idle');
  });

  it('keeps what was read when another photo fails, and tries that photo again', async () => {
    submit.mockResolvedValueOnce(read(label(14))).mockResolvedValueOnce(failed).mockResolvedValueOnce(read(label(12)));
    const result = await open('first.jpg');

    await act(() => result.current.read('second.jpg'));
    expect(result.current.scan.state).toBe('failed');
    expect(result.current.label).toEqual(label(14));

    await act(async () => {
      await result.current.retry();
    });
    expect(submit).toHaveBeenLastCalledWith('second.jpg');
    expect(result.current.label).toEqual(label(12));
  });
});
