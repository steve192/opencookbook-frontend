import {RecipeSuggestionRequest} from '../api/types/planning';

/** Which of the chosen ingredients came from photos, so they can be told apart and taken back together. */
interface PhotoIngredients {
  /** From any photo so far. */
  all: number[];
  /** From the latest photo alone. */
  latest: number[];
}

interface Answers {
  request: RecipeSuggestionRequest;
  fromPhotos: PhotoIngredients;
}

export const NO_PHOTO_INGREDIENTS: PhotoIngredients = {all: [], latest: []};

const without = (ids: number[], removed: number[]) => ids.filter((id) => !removed.includes(id));

/**
 * @param {Answers} answers the answers so far
 * @return {Answers} the answers for a new photo nothing is known about yet, keeping what earlier ones added
 */
export const withNewPhoto = ({request, fromPhotos}: Answers): Answers =>
  ({request, fromPhotos: {...fromPhotos, latest: []}});

/**
 * @param {Answers} answers the answers so far
 * @param {number[]} recognised the ingredients seen in a new photo
 * @param {number} max how many may be chosen in all
 * @return {Answers} the answers with them chosen up to max; what was chosen already stays as it was
 */
export const withRecognised = ({request, fromPhotos}: Answers, recognised: number[], max: number): Answers => {
  const chosen = request.ingredientIds ?? [];
  const added = without(recognised, chosen).slice(0, Math.max(0, max - chosen.length));
  return {
    request: {...request, ingredientIds: [...chosen, ...added]},
    fromPhotos: {all: [...fromPhotos.all, ...added], latest: added},
  };
};

/**
 * @param {Answers} answers the answers so far
 * @return {Answers} the answers without what only the latest photo added
 */
export const withoutLatestPhoto = ({request, fromPhotos}: Answers): Answers => ({
  request: {...request, ingredientIds: without(request.ingredientIds ?? [], fromPhotos.latest)},
  fromPhotos: {all: without(fromPhotos.all, fromPhotos.latest), latest: []},
});

/**
 * @param {PhotoIngredients} fromPhotos what came from photos
 * @param {number} ingredientId an ingredient somebody chose or removed by hand
 * @return {PhotoIngredients} what still counts as coming from photos
 */
export const withDecidedByHand = (fromPhotos: PhotoIngredients, ingredientId: number): PhotoIngredients => ({
  all: without(fromPhotos.all, [ingredientId]),
  latest: without(fromPhotos.latest, [ingredientId]),
});
