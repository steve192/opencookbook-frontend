/** Handing a read-but-unsaved recipe to the wizard. */

import {Recipe} from '../api/types/recipes';
import {handover} from './handover';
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

const {hold, take} = handover<Draft>();

export const holdDraft = (recipe: Recipe, donatedScan?: DonatedScan): void => hold({recipe, donatedScan});

export const takeDraft = take;
