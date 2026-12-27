import {describe, expect, it} from 'vitest';
import {logout} from './authSlice';
import reducer, {
  cookedAnswered, cookedQuestionClosed, cookingFinished, CookingState, oldestAnswerSent, recipePageLeft, recipeViewed,
} from './cookingSlice';

const TODAY = '2026-12-27';
const MINUTE = 60_000;

type Action = Parameters<typeof reducer>[1];
const after = (...actions: Action[]): CookingState => actions.reduce(reducer, reducer(undefined, {type: ''}));

const viewed = (minutes: number, recipeId = 1, day = TODAY) => recipeViewed({recipeId, day, millis: minutes * MINUTE});
const left = recipePageLeft({today: TODAY});

describe('asking whether a recipe was cooked', () => {
  it('follows leaving its page after more than ten minutes', () => {
    expect(after(viewed(6), viewed(5), left).asking).toEqual({recipeId: 1, day: TODAY});
    expect(after(viewed(6), viewed(4), left).asking).toBeNull();
  });

  it('starts counting anew for another recipe and another day', () => {
    expect(after(viewed(9, 1), viewed(9, 2), left).asking).toBeNull();
    expect(after(viewed(9, 1, '2026-12-26'), viewed(9), left).asking).toBeNull();
    expect(after(viewed(5), left, viewed(6), left).asking).toBeNull();
  });

  it('follows the end of cooking at once', () => {
    expect(after(cookingFinished({recipeId: 1, day: TODAY})).asking).toEqual({recipeId: 1, day: TODAY});
  });

  it('happens once per recipe and day', () => {
    const closed = after(cookingFinished({recipeId: 1, day: TODAY}), cookedQuestionClosed());
    const again = [viewed(11), left].reduce(reducer, closed);
    expect(again.asking).toBeNull();
    expect(reducer(again, cookingFinished({recipeId: 2, day: TODAY})).asking).toMatchObject({recipeId: 2});
    expect(reducer(again, cookingFinished({recipeId: 1, day: '2026-12-28'})).asking).toMatchObject({day: '2026-12-28'});
  });

  it('is dropped the next day, whether it was shown already or not', () => {
    expect(after(viewed(20, 1, '2026-12-26'), left).asking).toBeNull();
    expect(after(cookingFinished({recipeId: 1, day: '2026-12-26'}), left).asking).toBeNull();
    expect(after(cookingFinished({recipeId: 1, day: TODAY}), left).asking).not.toBeNull();
  });
});

describe('an answer', () => {
  const yes = cookedAnswered({recipeId: 1, day: TODAY, cooked: true, lastCookedOn: TODAY});
  const undone = cookedAnswered({recipeId: 1, day: TODAY, cooked: false, lastCookedOn: null});

  it('waits to be sent, oldest first', () => {
    const answered = after(cookingFinished({recipeId: 1, day: TODAY}), yes, undone);
    expect(answered.asking).toBeNull();
    expect(answered.unsent.map(({cooked}) => cooked)).toEqual([true, false]);
    expect(reducer(answered, oldestAnswerSent()).unsent).toEqual([{recipeId: 1, day: TODAY, cooked: false}]);
  });

  it('goes with the account', () => {
    expect(after(yes, logout()).unsent).toEqual([]);
  });
});
