import {describe, expect, it} from 'vitest';
import {textAround} from './textAround';

describe('making a part of a text stand out', () => {
  it.each([
    ['Kornhof', 'ko', ['', 'Ko', 'rnhof']],
    ['Bio Korn', 'KORN', ['Bio ', 'Korn', '']],
    ['Kornhof', 'müsli', ['Kornhof', '', '']],
  ])('%s around %s', (text, part, parts) => {
    expect(textAround(text, part)).toEqual(parts);
  });
});
