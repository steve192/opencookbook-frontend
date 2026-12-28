import {describe, expect, it} from 'vitest';
import {typedAmount, typedNumber} from './typedNumber';

describe('typedNumber', () => {
  it.each([['1,5', 1.5], [' 200 ', 200], ['-3', -3], ['', undefined], ['abc', undefined]])('%j is %s', (text, number) => {
    expect(typedNumber(text)).toBe(number);
  });
});

describe('typedAmount', () => {
  it.each([['1,5', 1.5], ['0', 0], ['-3', undefined], ['', undefined]])('%j is %s', (text, amount) => {
    expect(typedAmount(text)).toBe(amount);
  });
});
