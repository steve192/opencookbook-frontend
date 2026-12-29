// @vitest-environment happy-dom
import {skipToken} from '@reduxjs/toolkit/query';
import {renderHook} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {useScannedProduct} from './useScannedProduct';

const BARCODE = '4006381333931';
const OWN = {name: 'Ours'};
const THEIRS = {name: 'Theirs'};

const server = {
  openFoodFacts: null as object | null,
  both: undefined as {own: object | null, openFoodFacts: object | null} | undefined,
  ownOnly: {product: undefined as object | undefined, unknown: false},
};
const asked = {both: vi.fn(), ownOnly: vi.fn()};

vi.mock('../useInstanceFeatures', () => ({useInstanceFeatures: () => ({openFoodFacts: server.openFoodFacts})}));
vi.mock('./useDiaryProduct', () => ({useDiaryProduct: (barcode: unknown) => {
  asked.ownOnly(barcode);
  return barcode === undefined ? {product: undefined, unknown: false} : server.ownOnly;
}}));
vi.mock('../../api/endpoints/diary', () => ({useGetScannedProductQuery: (barcode: unknown) => {
  asked.both(barcode);
  return {currentData: barcode === skipToken ? undefined : server.both};
}}));

const scanned = (barcode: string | undefined) => renderHook(() => useScannedProduct(barcode)).result.current;

describe('a scanned product', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(server, {openFoodFacts: {products: 3}, both: undefined, ownOnly: {product: undefined, unknown: false}});
  });

  it('is asked for in one go where the server has Open Food Facts', () => {
    server.both = {own: OWN, openFoodFacts: THEIRS};
    expect(scanned(BARCODE)).toMatchObject({own: OWN, openFoodFacts: THEIRS, unknown: false});
    expect(asked.ownOnly).toHaveBeenCalledWith(undefined);
  });

  it('is unknown only when neither knows it', () => {
    expect(scanned(BARCODE).unknown).toBe(false);
    server.both = {own: null, openFoodFacts: THEIRS};
    expect(scanned(BARCODE)).toMatchObject({own: undefined, unknown: false});
    server.both = {own: null, openFoodFacts: null};
    expect(scanned(BARCODE).unknown).toBe(true);
  });

  it('is only asked for among our own on a server without the data, which may be too old to know the other way', () => {
    Object.assign(server, {openFoodFacts: null, ownOnly: {product: OWN, unknown: false}});
    expect(scanned(BARCODE)).toMatchObject({own: OWN, openFoodFacts: undefined, unknown: false});
    expect(asked.both).toHaveBeenCalledWith(skipToken);
    server.ownOnly = {product: undefined, unknown: true};
    expect(scanned(BARCODE).unknown).toBe(true);
  });

  it('is nothing before anything was scanned', () => {
    server.both = {own: OWN, openFoodFacts: THEIRS};
    expect(scanned(undefined)).toMatchObject({own: undefined, openFoodFacts: undefined, unknown: false});
  });
});
