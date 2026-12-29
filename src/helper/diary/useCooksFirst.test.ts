// @vitest-environment happy-dom
import {renderHook} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {useCooksFirst} from './useCooksFirst';

const account = {tracksCooking: true, online: true};

vi.mock('./useTracksCooking', () => ({useTracksCooking: () => account.tracksCooking}));
vi.mock('../../offline/useIsOnline', () => ({useIsOnline: () => account.online}));
vi.mock('../weekplan', () => ({todayKey: () => '2026-12-29'}));

const TODAY = '2026-12-29';
const YESTERDAY = '2026-12-28';

const cooksFirst = (lastCookedOn: string | null, cookedOn: string) => renderHook(useCooksFirst).result.current({lastCookedOn}, cookedOn);

describe('a planned meal', () => {
  beforeEach(() => {
    Object.assign(account, {tracksCooking: true, online: true});
  });

  it('is cooked first today', () => {
    expect(cooksFirst(null, TODAY)).toBe(true);
    expect(cooksFirst(YESTERDAY, TODAY)).toBe(true);
  });

  it('is only eaten once it was cooked, as leftovers or on another day', () => {
    expect(cooksFirst(TODAY, TODAY)).toBe(false);
    expect(cooksFirst(null, YESTERDAY)).toBe(false);
  });

  it.each([{online: false}, {tracksCooking: false}])('cannot be tracked with %o', (changed) => {
    Object.assign(account, changed);
    expect(cooksFirst(null, TODAY)).toBe(false);
  });
});
