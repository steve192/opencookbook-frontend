/** Image plus caption plus the tile's own margins. */
export const RECIPE_TILE_HEIGHT = 250;

const TILE_TARGET_WIDTH = 300;
const MAX_COLUMNS = 4;

/**
 * @param {number} width how wide the list is
 * @return {number} how many tiles fit side by side
 */
export const columnsFor = (width: number): number =>
  Math.max(1, Math.min(MAX_COLUMNS, Math.ceil(width / TILE_TARGET_WIDTH)));

const COLLECTION_TARGET_WIDTH = 150;
const MIN_COLLECTION_COLUMNS = 3;
const MAX_COLLECTION_COLUMNS = 8;

/**
 * @param {number} width how wide the list is
 * @return {number} how many collections fit side by side
 */
export const collectionColumnsFor = (width: number): number =>
  Math.max(MIN_COLLECTION_COLUMNS, Math.min(MAX_COLLECTION_COLUMNS, Math.floor(width / COLLECTION_TARGET_WIDTH)));

const RESULT_TARGET_WIDTH = 400;

/**
 * @param {number} width how wide the list is
 * @return {number} how many search results fit side by side
 */
export const resultColumnsFor = (width: number): number => Math.max(1, Math.floor(width / RESULT_TARGET_WIDTH));
