import {describe, expect, it} from 'vitest';
import {NO_PHOTO_INGREDIENTS, withDecidedByHand, withNewPhoto, withoutLatestPhoto, withRecognised} from './photoIngredients';
import {emptySuggestionRequest} from './recipeSuggestion';

const MAX = 50;

const answers = (ingredientIds: number[]) =>
  ({request: {...emptySuggestionRequest(), maxTotalTimeMinutes: 30, ingredientIds}, fromPhotos: NO_PHOTO_INGREDIENTS});

describe('ingredients from a photo', () => {
  it('are chosen beside what was chosen by hand, and the other answers stay', () => {
    const {request, fromPhotos} = withRecognised(answers([1]), [2, 3], MAX);

    expect(request.ingredientIds).toEqual([1, 2, 3]);
    expect(request.maxTotalTimeMinutes).toBe(30);
    expect(fromPhotos).toEqual({all: [2, 3], latest: [2, 3]});
  });

  it('leave an ingredient chosen by hand as the cook\'s own choice', () => {
    const seen = withRecognised(answers([1]), [1, 2], MAX);

    expect(seen.request.ingredientIds).toEqual([1, 2]);
    expect(seen.fromPhotos.all).toEqual([2]);
    expect(withoutLatestPhoto(seen).request.ingredientIds).toEqual([1]);
  });

  it('go with their photo, while those of an earlier photo stay', () => {
    const second = withRecognised(withRecognised(answers([1]), [2, 3], MAX), [3, 4], MAX);
    const {request, fromPhotos} = withoutLatestPhoto(second);

    expect(request.ingredientIds).toEqual([1, 2, 3]);
    expect(fromPhotos).toEqual({all: [2, 3], latest: []});
  });

  it('stay when a later photo is taken back before it was read', () => {
    const {request, fromPhotos} = withoutLatestPhoto(withNewPhoto(withRecognised(answers([1]), [2, 3], MAX)));

    expect(request.ingredientIds).toEqual([1, 2, 3]);
    expect(fromPhotos).toEqual({all: [2, 3], latest: []});
  });

  it('are chosen only up to the limit', () => {
    const {request, fromPhotos} = withRecognised(answers([1, 2]), [3, 4, 5], 3);

    expect(request.ingredientIds).toEqual([1, 2, 3]);
    expect(fromPhotos).toEqual({all: [3], latest: [3]});
  });

  it('add nothing once the limit is reached', () => {
    expect(withRecognised(answers([1, 2]), [3], 2).request.ingredientIds).toEqual([1, 2]);
  });

  it('belong to the cook once decided by hand', () => {
    const {fromPhotos} = withRecognised(answers([]), [2, 3], MAX);

    expect(withDecidedByHand(fromPhotos, 2)).toEqual({all: [3], latest: [3]});
  });
});
