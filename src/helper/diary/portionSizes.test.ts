import {describe, expect, it} from 'vitest';
import {
  countedAmount, countedIn, lastWeighed, Size, sizesOf, sizesToSave, startingAmount, typedSizes, TypedSizes, typedSizesOf,
} from './portionSizes';
import {food} from './testDiary';

const BISCUITS = food({packageSize: 200, portion: {kind: 'PIECE', amount: 12.5}});
const PIECE: Size = {kind: 'PIECE', amount: 12.5};
const PACKAGE: Size = {kind: 'PACKAGE', amount: 200};
const NOTHING_TYPED: TypedSizes = {kind: 'PIECE', packageSize: '', amount: '', count: '', leads: 'amount'};

describe('sizesOf', () => {
  it('counts pieces and packages', () => {
    expect(sizesOf(BISCUITS)).toEqual([PIECE, PACKAGE]);
  });

  it('shows a package that is one piece only once', () => {
    expect(sizesOf(food({packageSize: 25, portion: {kind: 'BAR', amount: 25}}))).toEqual([{kind: 'BAR', amount: 25}]);
  });

  it('counts what recipes count of a plain food', () => {
    expect(sizesOf(food({portions: [{unitKey: 'slice', grams: 45}, {unitKey: 'cup', grams: 130}]}))).toEqual([{kind: 'SLICE', amount: 45}]);
  });
});

describe('startingAmount', () => {
  it('starts with one of the usual size', () => {
    expect(startingAmount(BISCUITS, 'de')).toEqual({typed: '1', kind: 'PIECE'});
    expect(startingAmount(food({packageSize: 150, portion: {kind: 'PACKAGE', amount: null}}), 'de')).toEqual({typed: '1', kind: 'PACKAGE'});
  });

  it('starts with the last weight, or 100, without a usual size', () => {
    expect(startingAmount(food({packageSize: 200, lastAmount: 32.5}), 'de')).toEqual({typed: '32,5', kind: null});
    expect(startingAmount(food({packageSize: 200, lastAmount: 60, portion: {kind: 'WEIGHED', amount: null}}), 'en'))
        .toEqual({typed: '60', kind: null});
    expect(startingAmount(food({packageSize: 200}), 'de')).toEqual({typed: '100', kind: null});
  });
});

describe('lastWeighed', () => {
  it('is only a weight of its own', () => {
    expect(lastWeighed({...BISCUITS, lastAmount: 30})).toBe(30);
    expect(lastWeighed({...BISCUITS, lastAmount: 200})).toBeUndefined();
    expect(lastWeighed({...BISCUITS, lastAmount: null})).toBeUndefined();
  });
});

describe('countedAmount', () => {
  it('weighs what was counted', () => {
    expect(countedAmount({typed: '3', kind: 'PIECE'}, [PIECE])).toEqual({amount: 37.5, count: 3, countedAs: 'PIECE'});
    expect(countedAmount({typed: '80', kind: null}, [PIECE])).toEqual({amount: 80, count: null, countedAs: null});
  });

  it('is nothing while nothing is typed', () => {
    expect(countedAmount({typed: '', kind: 'PIECE'}, [PIECE])).toBeUndefined();
    expect(countedAmount({typed: '0', kind: null}, [])).toBeUndefined();
  });
});

describe('countedIn', () => {
  it('keeps the weight when somebody changes to grams', () => {
    expect(countedIn({typed: '3', kind: 'PIECE'}, null, [PIECE], 'de')).toEqual({typed: '37,5', kind: null});
  });

  it('starts with one of another size', () => {
    expect(countedIn({typed: '3', kind: 'PIECE'}, 'PACKAGE', [PIECE, PACKAGE], 'de')).toEqual({typed: '1', kind: 'PACKAGE'});
  });

  it('changes nothing when somebody taps what they count already', () => {
    expect(countedIn({typed: '3', kind: 'PIECE'}, 'PIECE', [PIECE], 'de')).toEqual({typed: '3', kind: 'PIECE'});
    expect(countedIn({typed: '', kind: 'PIECE'}, 'PIECE', [PIECE], 'de')).toEqual({typed: '1', kind: 'PIECE'});
  });
});

describe('typedSizes', () => {
  it('finds the weight of one from the pieces in a package, in any order', () => {
    const counted = typedSizes(NOTHING_TYPED, {count: '16', leads: 'count'}, 'de');
    expect(counted.amount).toBe('');
    expect(typedSizes(counted, {packageSize: '200'}, 'de')).toMatchObject({amount: '12,5', count: '16'});
  });

  it('finds the pieces in a package from the weight of one', () => {
    expect(typedSizes({...NOTHING_TYPED, packageSize: '200'}, {amount: '12,5', leads: 'amount'}, 'de').count).toBe('16');
  });

  it('starts with what is known', () => {
    expect(typedSizesOf(BISCUITS, 'de')).toEqual({kind: 'PIECE', packageSize: '200', amount: '12,5', count: '16', leads: 'amount'});
  });
});

describe('sizesToSave', () => {
  it('needs the weight of a piece, but no package', () => {
    expect(sizesToSave(NOTHING_TYPED)).toBeUndefined();
    expect(sizesToSave({...NOTHING_TYPED, amount: '12,5'})).toEqual({packageSize: null, portion: {kind: 'PIECE', amount: 12.5}});
  });

  it('needs the package where all of it is usual', () => {
    expect(sizesToSave({...NOTHING_TYPED, kind: 'PACKAGE'})).toBeUndefined();
    expect(sizesToSave({...NOTHING_TYPED, kind: 'PACKAGE', packageSize: '150'}))
        .toEqual({packageSize: 150, portion: {kind: 'PACKAGE', amount: null}});
  });

  it('keeps the package of what is always different', () => {
    expect(sizesToSave({...NOTHING_TYPED, kind: 'WEIGHED', packageSize: '500'}))
        .toEqual({packageSize: 500, portion: {kind: 'WEIGHED', amount: null}});
    expect(sizesToSave({...NOTHING_TYPED, kind: 'WEIGHED', packageSize: 'x'}))
        .toEqual({packageSize: null, portion: {kind: 'WEIGHED', amount: null}});
  });

  it('is nothing while no kind is chosen or a size makes no sense', () => {
    expect(sizesToSave({...NOTHING_TYPED, kind: null, packageSize: '200'})).toBeUndefined();
    expect(sizesToSave({...NOTHING_TYPED, amount: '20', packageSize: 'x'})).toBeUndefined();
  });
});
