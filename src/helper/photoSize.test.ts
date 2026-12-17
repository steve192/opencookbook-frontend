import {describe, expect, it} from 'vitest';
import {shrunkSize} from './photoSize';

describe('shrunkSize', () => {
  it('limits the longer side, whichever it is', () => {
    expect(shrunkSize({width: 4000, height: 3000}, 1600)).toEqual({width: 1600});
    expect(shrunkSize({width: 3000, height: 4000}, 1600)).toEqual({height: 1600});
    expect(shrunkSize({width: 2000, height: 2000}, 1600)).toEqual({width: 1600});
  });

  it('never enlarges a photo', () => {
    expect(shrunkSize({width: 1600, height: 900}, 1600)).toBeUndefined();
  });
});
