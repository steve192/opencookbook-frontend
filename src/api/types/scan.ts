import {FoodOrProduct} from './diary';
import {Nutrients} from './nutrition';
import {Ingredient, Recipe} from './recipes';

/** One area of a photograph holding a kind of content, as fractions of the picture. */
export interface RecipeScanBlock {
  pageIndex: number;
  lineCount: number;
  box: {left: number; top: number; right: number; bottom: number};
}

/** Where the server thinks the page is in a photograph. */
export interface DetectedPage {
  /** Four corners as [x, y] fractions of the picture, clockwise from the top left. */
  corners: [number, number][];
  confidence: number;
  /** False when nothing convincing was found; the corners are then the whole frame. */
  detected: boolean;
}

/** What a nutrition table says in 100 of the unit. */
export interface NutritionLabel {
  /** Null where a value could not be read for sure. */
  nutrients: Nutrients;
  /** Null when the table does not say what its 100 are. */
  unit: FoodOrProduct['unit'] | null;
}

/** As printed on a package. Null where it could not be read for sure. */
export interface PackageFront {
  brand: string | null;
  name: string | null;
}

/** What the server says about photographs being read. */
export interface ScanJob {
  id: string;
  jobType: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  /** The recipe that was read, once a recipe scan is done. Not saved anywhere until somebody says so. */
  recipe?: Recipe;
  /** Those of the cook's own ingredients that were recognised, once an ingredient scan is done. May be none. */
  ingredients?: (Ingredient & {id: number})[];
  /** What was read off a nutrition table, once a nutrition label scan is done. */
  nutritionLabel?: NutritionLabel;
  /** The brand and name of a product, once a scan of the front of its package is done. */
  packageFront?: PackageFront;
  /** Where each kind of content was found. Either half may be null: none found is an answer. */
  blocks?: {
    ingredients?: RecipeScanBlock[] | null;
    steps?: RecipeScanBlock[] | null;
  };
  /**
   * What is wrong with the photograph. Beside the recipe rather than instead of it: a page that
   * could not be read is still read as far as it goes.
   */
  photo?: {usable: boolean; problem?: string | null; pageIndex?: number | null};
  /** How many scans are ahead of this one, while it is still waiting. */
  queuePosition?: number | null;
  /** Whether handwriting is being read right now, which takes longer than print. */
  readingHandwriting?: boolean;
  error?: {code: string; retryable: boolean};
}
