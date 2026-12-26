/**
 * Handing a read-but-unsaved recipe to the wizard, out of band: a recipe passed as a
 * navigation param lands in the address bar as `draftRecipe=%5Bobject%20Object%5D`.
 */

import {Recipe} from '../api/types/recipes';
import {BlockAreas} from './recipeScanBlocks';

/** The scan a draft was read from, when what becomes of it may be learned from. */
export interface DonatedScan {
  jobId: string;
  /** What was found and somebody said was right. */
  confirmed: BlockAreas;
}

export interface Draft {
  recipe: Recipe;
  donatedScan?: DonatedScan;
}

let waiting: Draft | undefined;

export const holdDraft = (recipe: Recipe, donatedScan?: DonatedScan): void => {
  waiting = {recipe, donatedScan};
};

// Takes the draft, if one is waiting. Leaves none behind, so a reload does not re-open it.
export const takeDraft = (): Draft | undefined => {
  const draft = waiting;
  waiting = undefined;
  return draft;
};
