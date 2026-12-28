import {describe, expect, it} from 'vitest';
import {formatBarcode, typedBarcode} from './barcode';

describe('a barcode', () => {
  it.each([['4012345678901', '4012345678901'], ['4 012345 678901', '4012345678901'], ['96385074', '96385074'], ['036000291452', '036000291452'],
    ['4012345678902', undefined], ['401234567890', undefined], ['abc', undefined], ['', undefined]])('typed as %j is %s', (typed, barcode) => {
    expect(typedBarcode(typed)).toBe(barcode);
  });

  it('is shown as printed', () => {
    expect(formatBarcode('4012345678901')).toBe('4 012345 678901');
  });
});
