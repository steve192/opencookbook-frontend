// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {NutritionLabel, ScanJob} from '../../api/types/scan';
import {useFrontScan, useLabelScan} from './packageScans';

const submit = vi.hoisted(() => vi.fn<(photoUri: string) => Promise<ScanJob>>());
const submitFront = vi.hoisted(() => vi.fn<(front: {photoUri: string, barcode?: string}) => Promise<ScanJob>>());

const onRead = vi.fn();

vi.mock('../../api/endpoints/scan', () => ({
  useScanNutritionLabelMutation: () => [(photoUri: string) => ({unwrap: () => submit(photoUri)})],
  useScanPackageFrontMutation: () => [(front: {photoUri: string}) => ({unwrap: () => submitFront(front)})],
  useLazyGetScanJobQuery: () => [vi.fn()],
  useCancelScanJobMutation: () => [vi.fn()],
}));

const label = (fat: number) => ({nutrients: {fat}, unit: 'GRAM'}) as NutritionLabel;
const read = (nutritionLabel: NutritionLabel): ScanJob => ({id: 'job-1', jobType: 'nutrition_label', status: 'COMPLETED', nutritionLabel});
const failed: ScanJob = {id: 'job-2', jobType: 'nutrition_label', status: 'FAILED', error: {code: 'SCAN_TIMED_OUT', retryable: true}};

const open = async (photo?: string) => {
  const {result} = renderHook(() => useLabelScan(onRead, photo));
  await act(async () => {});
  return result;
};

describe('reading a nutrition table', () => {
  beforeEach(() => {
    submit.mockReset();
    onRead.mockReset();
  });
  afterEach(cleanup);

  it('starts with the photo taken before', async () => {
    submit.mockResolvedValue(read(label(14)));

    const result = await open('first.jpg');

    expect(submit).toHaveBeenCalledExactlyOnceWith('first.jpg');
    expect(result.current.result).toEqual(label(14));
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
    expect(onRead).toHaveBeenCalledTimes(1);
    expect(result.current.result).toEqual(label(14));

    await act(async () => {
      await result.current.retry();
    });
    expect(submit).toHaveBeenLastCalledWith('second.jpg');
    expect(result.current.result).toEqual(label(12));
    expect(onRead).toHaveBeenCalledTimes(2);
  });
});

describe('giving up a photo', () => {
  const never = () => new Promise<ScanJob>(() => {});

  beforeEach(() => submit.mockReset());
  afterEach(cleanup);

  it('leaves what an earlier one gave', async () => {
    submit.mockResolvedValueOnce(read(label(14))).mockImplementationOnce(never);
    const result = await open('first.jpg');
    act(() => void result.current.read('second.jpg'));

    act(() => result.current.cancel());

    expect(result.current.scan.state).toBe('idle');
    expect(result.current.result).toEqual(label(14));
  });

  it('still tells that there was one', async () => {
    submit.mockImplementationOnce(never);
    const result = await open('first.jpg');

    act(() => result.current.cancel());

    expect(result.current).toMatchObject({photo: 'first.jpg', result: undefined, scan: {state: 'idle'}});
  });
});

describe('reading brand and name', () => {
  const front = (brand: string | null, name: string | null): ScanJob =>
    ({id: 'job-3', jobType: 'package_front', status: 'COMPLETED', packageFront: {brand, name}});

  afterEach(cleanup);

  it('sends the barcode along', async () => {
    submitFront.mockResolvedValue(front('Mühlental', null));
    const {result} = renderHook(() => useFrontScan(onRead, '4000001000004'));

    await act(() => result.current.read('front.jpg'));

    expect(submitFront).toHaveBeenCalledExactlyOnceWith({photoUri: 'front.jpg', barcode: '4000001000004'});
    expect(result.current.result).toEqual({brand: 'Mühlental', name: undefined});
  });

  it('keeps to what fits into the fields', async () => {
    submitFront.mockResolvedValue(front('B'.repeat(100), 'N'.repeat(200)));
    const {result} = renderHook(() => useFrontScan(onRead, undefined));

    await act(() => result.current.read('front.jpg'));

    expect(result.current.result?.brand).toHaveLength(60);
    expect(result.current.result?.name).toHaveLength(120);
  });
});
