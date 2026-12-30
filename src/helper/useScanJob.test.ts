// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {ScanJob} from '../api/types/scan';
import {GIVE_UP_AFTER_MS, ScanStatus} from './scanJob';
import {useScanJob} from './useScanJob';

const {fetchJob, cancelJob} = vi.hoisted(() => ({
  fetchJob: vi.fn<(id: string) => Promise<ScanJob>>(),
  cancelJob: vi.fn<(id: string) => void>(),
}));

vi.mock('../api/endpoints/scan', () => ({
  useLazyGetScanJobQuery: () => [(id: string) => ({unwrap: () => fetchJob(id)})],
  useCancelScanJobMutation: () => [cancelJob],
}));


// A finished ingredient scan always carries its ingredients, even none.
const job = (status: ScanStatus, id = 'job-1'): ScanJob =>
  ({id, jobType: 'ingredient_scan', status, ...(status === 'COMPLETED' && {ingredients: []})});

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return {promise, resolve, reject};
};

// Lets the hook get past its awaits, including the pause before each question.
const wait = (milliseconds = 0) => act(() => vi.advanceTimersByTimeAsync(milliseconds));

describe('useScanJob', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fetchJob.mockReset();
    cancelJob.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('asks after a scan until it is read', async () => {
    fetchJob.mockResolvedValue(job('COMPLETED'));
    const {result} = renderHook(() => useScanJob());

    let started!: Promise<ScanJob | undefined>;
    act(() => {
      started = result.current.start(() => Promise.resolve(job('QUEUED')));
    });
    await wait(1000);

    expect(await started).toEqual(job('COMPLETED'));
    expect(result.current.scan).toEqual({state: 'read', job: job('COMPLETED')});
    expect(cancelJob).not.toHaveBeenCalled();
  });

  it('cancelling a scan that is waiting stops it at the server', async () => {
    const {result} = renderHook(() => useScanJob());

    let started!: Promise<ScanJob | undefined>;
    act(() => {
      started = result.current.start(() => Promise.resolve(job('QUEUED')));
    });
    await wait();
    act(() => result.current.cancel());
    await wait(5000);

    expect(await started).toBeUndefined();
    expect(cancelJob).toHaveBeenCalledWith('job-1');
    expect(fetchJob).not.toHaveBeenCalled();
    expect(result.current.scan).toEqual({state: 'idle'});
  });

  it('cancelling while the photo is still being sent stops the job it turns into', async () => {
    const upload = deferred<ScanJob>();
    const {result} = renderHook(() => useScanJob());

    let started!: Promise<ScanJob | undefined>;
    act(() => {
      started = result.current.start(() => upload.promise);
    });
    act(() => result.current.cancel());
    upload.resolve(job('QUEUED'));
    await wait();

    expect(await started).toBeUndefined();
    expect(cancelJob).toHaveBeenCalledWith('job-1');
    expect(result.current.scan).toEqual({state: 'idle'});
  });

  it('a result that arrives after cancelling is not shown', async () => {
    const answer = deferred<ScanJob>();
    fetchJob.mockReturnValue(answer.promise);
    const {result} = renderHook(() => useScanJob());

    let started!: Promise<ScanJob | undefined>;
    act(() => {
      started = result.current.start(() => Promise.resolve(job('QUEUED')));
    });
    await wait(1000);
    act(() => result.current.cancel());
    answer.resolve(job('COMPLETED'));
    await wait();

    expect(await started).toBeUndefined();
    expect(result.current.scan).toEqual({state: 'idle'});
  });

  it('starting another scan gives up the one before', async () => {
    fetchJob.mockImplementation((id) => Promise.resolve(job('COMPLETED', id)));
    const {result} = renderHook(() => useScanJob());

    let first!: Promise<ScanJob | undefined>;
    act(() => {
      first = result.current.start(() => Promise.resolve(job('QUEUED', 'job-1')));
    });
    await wait();
    let second!: Promise<ScanJob | undefined>;
    act(() => {
      second = result.current.start(() => Promise.resolve(job('QUEUED', 'job-2')));
    });
    await wait(1000);

    expect(await first).toBeUndefined();
    expect(await second).toEqual(job('COMPLETED', 'job-2'));
    expect(cancelJob).toHaveBeenCalledExactlyOnceWith('job-1');
    expect(result.current.scan).toEqual({state: 'read', job: job('COMPLETED', 'job-2')});
  });

  it('leaving the screen gives up the scan', async () => {
    const {result, unmount} = renderHook(() => useScanJob());

    act(() => {
      void result.current.start(() => Promise.resolve(job('QUEUED')));
    });
    await wait();
    unmount();

    expect(cancelJob).toHaveBeenCalledWith('job-1');
  });

  it('a question that fails stops the scan at the server and offers to try again', async () => {
    fetchJob.mockRejectedValue(new Error('offline'));
    const {result} = renderHook(() => useScanJob());

    act(() => {
      void result.current.start(() => Promise.resolve(job('QUEUED')));
    });
    await wait(1000);

    expect(cancelJob).toHaveBeenCalledWith('job-1');
    expect(result.current.scan).toMatchObject({state: 'failed', failure: {retryable: true}});
  });

  it('stops waiting after a while and stops the scan at the server', async () => {
    fetchJob.mockResolvedValue(job('PROCESSING'));
    const {result} = renderHook(() => useScanJob());

    let started!: Promise<ScanJob | undefined>;
    act(() => {
      started = result.current.start(() => Promise.resolve(job('QUEUED')));
    });
    await wait(GIVE_UP_AFTER_MS + 5000);

    expect(await started).toBeUndefined();
    expect(cancelJob).toHaveBeenCalledWith('job-1');
    expect(result.current.scan).toEqual(
        {state: 'failed', failure: {messageKey: 'scan.errors.timedOut', retryable: true}});
  });

  it('sends nothing once the screen is gone', async () => {
    const submit = vi.fn(() => Promise.resolve(job('QUEUED')));
    const {result, unmount} = renderHook(() => useScanJob());
    unmount();

    expect(await result.current.start(submit)).toBeUndefined();
    expect(submit).not.toHaveBeenCalled();
  });
});
