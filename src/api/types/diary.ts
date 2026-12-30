import {Aisle} from '../aisles';
import {Nutrients} from './nutrition';
import {MealType} from './recipes';
import {DishState} from './diaryCooking';

export type DiaryMeal = Exclude<MealType, 'DESSERT'>;

export type FoodUnit = 'GRAM' | 'MILLILITRE';

/** What people count of a food. */
export type CountedKind = 'PIECE' | 'SLICE' | 'BAR' | 'PORTION' | 'PACKAGE';

/** WEIGHED: they weigh it every time. */
export type PortionKind = CountedKind | 'WEIGHED';

/** How people usually have a product. */
export interface UsualPortion {
  kind: PortionKind;
  /** Of one, in the unit of the product; null for PACKAGE and WEIGHED. */
  amount: number | null;
}

export interface ProductSizes {
  packageSize: number | null;
  portion: UsualPortion | null;
}

export interface FoodPicture {
  icon: string | null;
  aisle: Aisle;
}

export interface DiaryEntry {
  /** Chosen by the app, so an entry made offline can be changed before it was ever sent. */
  id: string;
  /** yyyy-MM-dd */
  day: string;
  meal: DiaryMeal;
  name: string;
  /** Null, like the unit, where only the calories are known. */
  amount: number | null;
  unit: FoodUnit | 'SERVING' | null;
  /** How many of what `countedAs` says the amount is, null for something weighed; servers before level 11 don't know either. */
  count?: number | null;
  countedAs?: CountedKind | null;
  /** Of the whole amount. */
  nutrients: Nutrients;
  recipeId: number | null;
  catalogueFoodId: number | null;
  diaryFoodId: number | null;
  /** The product of Open Food Facts it was; servers before level 11 leave it out. */
  openFoodFactsBarcode?: string | null;
  /** The weekplan meal it was. */
  plannedMealId: string | null;
  /** What it was cooked as; null for anything else. */
  dishId: number | null;
  /** Null for a recipe, which has a photo, and for just calories. */
  picture: FoodPicture | null;
}

/** What each meal gets of a day's target, in percent. */
export interface MealShares {
  breakfast: number;
  lunch: number;
  dinner: number;
  snack: number;
}

/** What a day has. Without numbers for somebody who just keeps track. */
export interface DiaryTarget {
  energyKcal: number | null;
  protein: number | null;
  carbohydrates: number | null;
  fat: number | null;
  /** Null where the day isn't divided. Servers before level 9 don't know it, nor the weekend. */
  mealShares?: MealShares | null;
}

/** As somebody set it, for an average day of the week. */
export interface StoredDiaryTarget extends DiaryTarget {
  /** How much more Saturday and Sunday get than the other days, which get less for it. */
  weekendExtraPercent?: number;
}

export interface DatedDiaryTarget extends StoredDiaryTarget {
  /** yyyy-MM-dd */
  validFrom: string;
}

export interface DiaryDays {
  entries: DiaryEntry[];
  /** Oldest first; each counts until the next one starts. */
  targets: DatedDiaryTarget[];
}

export interface DiaryHabit {
  /** As they had it last. */
  last: DiaryEntry;
  times: number;
}

/** Something to add on a day, before anybody has to search for it. */
export interface OpenDish {
  /** Null, like the state, while nobody tracked it or filled a plate. */
  dishId: number | null;
  state: DishState | null;
  /** Null for a dish without a recipe. */
  recipeId: number | null;
  /** Empty for a dish nobody named. */
  title: string;
  /** Of a dish without a recipe. */
  picture: FoodPicture | null;
  /** Null for a dish nobody planned. */
  plannedMealId: string | null;
  /** Earlier than the day for leftovers. */
  cookedOn: string;
  servings: number | null;
  /** What somebody else put on your plate. */
  plate: {servedBy: string, grams: number[], nutrients: Nutrients | null} | null;
}

/** How the weight of a pot is known, the best first. */
export type WeightSource = 'WEIGHED' | 'PLAIN_FOOD' | 'LIKE_LAST_TIME' | 'ESTIMATED';

export interface DishPot {
  ingredients: {id: number, name: string}[];
  /** Of everything in it. */
  nutrients: Nutrients;
  /** Of the finished food; null, like its source, where nothing says how heavy it is. */
  grams: number | null;
  source: WeightSource | null;
}

export type DiaryQuality = 'COMPLETE' | 'INCOMPLETE' | 'UNAVAILABLE';

/** What was cooked on a day. */
export interface Dish {
  /** Null while nobody weighed or tracked it. */
  dishId: number | null;
  title: string;
  cookedOn: string;
  servings: number;
  quality: DiaryQuality;
  /** The first holds whatever has no pot of its own. */
  pots: DishPot[];
  /** What you had of it last, by eye. */
  lastServings: number | null;
  /** The others you can fill a plate for. */
  members: {id: number, name: string}[];
  /** What the pot it was cooked in weighs empty; null where nobody chose one. */
  emptyPot: number | null;
}

export interface DishChange {
  servings: number;
  pots: {ingredientIds: number[], grams: number | null}[];
}

/** What somebody put on the plates of others. */
export interface ServedPlates {
  /** The day they are eaten. */
  servedOn: string;
  /** Grams for each pot, in their order; all zero takes the plate back. */
  plates: {memberId: number, grams: number[]}[];
}

/** Something to add by weight or volume. */
export interface FoodOrProduct {
  /** The plain food it is or is linked to. */
  catalogueFoodId: number | null;
  /** Null for a plain food, and for a product of Open Food Facts. */
  diaryFoodId: number | null;
  barcode: string | null;
  /** Null for a plain food, or where nobody said; servers before level 9 leave it out. */
  brand?: string | null;
  name: string;
  packageSize: number | null;
  unit: FoodUnit;
  /** Per 100 of the unit. */
  nutrients: Nutrients;
  /** What pieces of it weigh, by unit key. */
  portions: {unitKey: string, grams: number}[];
  /** Null for a plain food, or where nobody said; servers before level 11 leave it out, like `lastAmount`. */
  portion?: UsualPortion | null;
  /** What you weighed the last time you had it; null where you counted it, or never had it. */
  lastAmount?: number | null;
  /** Whose entry it is, or where else it is from; null for a plain food. */
  origin: 'MINE' | 'HOUSEHOLD' | 'EVERYBODY' | 'OPEN_FOOD_FACTS' | null;
  picture: FoodPicture | null;
}

/** Either linked to a plain food or with the values on its label. */
export interface ProductDraft {
  brand: string | null;
  name: string;
  /** For servers before level 11; later ones keep it with the other sizes. */
  packageSize: number | null;
  unit: FoodUnit;
  catalogueFoodId?: number;
  /** Per 100 of the unit. */
  nutrients?: Nutrients;
}

export interface DiaryFoodSearch {
  plainFoods: FoodOrProduct[];
  products: FoodOrProduct[];
  /** A list of its own, never mixed with the products; servers before level 11 leave it out. */
  openFoodFacts?: FoodOrProduct[];
}

/** What a barcode is, from two sources that stay apart; both null where nobody knows. */
export interface ScannedProduct {
  own: FoodOrProduct | null;
  openFoodFacts: FoodOrProduct | null;
}

export interface DiaryStatistics {
  /** Those with entries, in order. */
  days: DiaryStatisticsDay[];
  sources: DiarySource[];
}

export interface DiaryStatisticsDay {
  day: string;
  nutrients: Nutrients;
  /** Per nutrient the energy of the entries that know it. */
  knownForKcal: Nutrients;
}

/** One thing and all you had of it. */
export interface DiarySource {
  last: DiaryEntry;
  times: number;
  nutrients: Nutrients;
}
