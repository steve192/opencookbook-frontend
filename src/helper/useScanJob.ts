import {useEffect, useRef, useState} from 'react';
import {toApiError} from '../api/ApiError';
import {useCancelScanJobMutation, useLazyGetScanJobQuery} from '../api/endpoints/scan';
import {ScanJob} from '../api/types/scan';
import {failureFromError, hasWaitedLongEnough, nextPollDelay, outcomeOf, ScanFailure} from './scanJob';

export type Scan =
  | {state: 'idle'}
  /** Without a job until the server has accepted the photos. */
  | {state: 'running'; job?: ScanJob}
  | {state: 'read'; job: ScanJob}
  | {state: 'failed'; failure: ScanFailure};

const IDLE: Scan = {state: 'idle'};

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Starts a scan and asks after it until it is done. One at a time: starting another, cancelling or leaving the screen
 * gives up the running one, so it no longer holds its place in the queue.
 *
 * @return {{scan: Scan, start: Function, cancel: Function}} how far the scan is, and the ways to start and give it up.
 *   Starting resolves to the finished job, or to nothing when it failed or was given up.
 */
export const useScanJob = () => {
  const [scan, setScan] = useState<Scan>(IDLE);
  const [fetchScanJob] = useLazyGetScanJobQuery();
  const [cancelScanJob] = useCancelScanJobMutation();
  const running = useRef<{jobId?: string} | undefined>(undefined);
  const left = useRef(false);

  const abandon = () => {
    const jobId = running.current?.jobId;
    running.current = undefined;
    if (jobId) {
      void cancelScanJob(jobId);
    }
  };

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      abandon();
    };
  }, []);

  const cancel = () => {
    abandon();
    setScan(IDLE);
  };

  const start = async (submit: () => Promise<ScanJob>): Promise<ScanJob | undefined> => {
    // A photo takes a while to prepare, and the screen may be gone by then.
    if (left.current) {
      return undefined;
    }
    abandon();
    const attempt: {jobId?: string} = {};
    running.current = attempt;
    const abandoned = () => running.current !== attempt;

    const finish = (result: Scan) => {
      running.current = undefined;
      setScan(result);
    };

    setScan({state: 'running'});
    try {
      let job = await submit();
      if (abandoned()) {
        void cancelScanJob(job.id);
        return undefined;
      }
      attempt.jobId = job.id;

      const startedAt = Date.now();
      let outcome = outcomeOf(job);
      let asked = 0;
      while (outcome.next === 'keepWaiting') {
        setScan({state: 'running', job});
        await pause(nextPollDelay(asked));
        asked += 1;
        if (abandoned()) {
          return undefined;
        }
        if (hasWaitedLongEnough(Date.now() - startedAt)) {
          abandon();
          finish({state: 'failed', failure: {messageKey: 'scan.errors.timedOut', retryable: true}});
          return undefined;
        }
        job = await fetchScanJob(job.id).unwrap();
        if (abandoned()) {
          return undefined;
        }
        outcome = outcomeOf(job);
      }

      if (outcome.next === 'giveUp') {
        finish({state: 'failed', failure: outcome.failure});
        return undefined;
      }
      finish({state: 'read', job});
      return job;
    } catch (error) {
      if (!abandoned()) {
        abandon();
        setScan({state: 'failed', failure: failureFromError(toApiError(error))});
      }
      return undefined;
    }
  };

  return {scan, start, cancel};
};
