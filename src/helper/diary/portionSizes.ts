import {CountedKind, FoodOrProduct, FoodUnit, PortionKind, ProductSizes, UsualPortion} from '../../api/types/diary';
import {uniqueBy} from '../arrays';
import {formatAmount} from '../servings';
import {typedAmount} from '../typedNumber';
import {CountedAmount, MOST_AMOUNT} from './entries';

/** What people count of a food, and what one of it holds. */
export interface Size {
  kind: CountedKind;
  amount: number;
}

/** An amount while somebody types it: so many of a kind, or null for grams and millilitres. */
export interface ChosenAmount {
  typed: string;
  kind: CountedKind | null;
}

/** What says how much one of a food holds. */
export type SizedFood = Pick<FoodOrProduct, 'packageSize' | 'portion'> & Partial<Pick<FoodOrProduct, 'portions'>>;

const USUAL_AMOUNT = 100;

/** What recipes count of a plain food and people eat of it, too. */
const KINDS_BY_UNIT: Record<string, CountedKind> = {piece: 'PIECE', slice: 'SLICE', portion: 'PORTION'};

// The kinds that need a size of their own.
export const isPiece = (kind: PortionKind | null | undefined): kind is Exclude<PortionKind, 'PACKAGE' | 'WEIGHED'> =>
  kind != null && kind !== 'PACKAGE' && kind !== 'WEIGHED';

export const pieceOf = (portion: UsualPortion | null | undefined): Size | undefined =>
  portion?.amount && isPiece(portion.kind) ? {kind: portion.kind, amount: portion.amount} : undefined;

/**
 * @param {SizedFood} food the food or product
 * @return {Size[]} what of it can be counted; a package that is a single piece only once
 */
export const sizesOf = ({packageSize, portion, portions = []}: SizedFood): Size[] => uniqueBy([
  pieceOf(portion),
  ...portions.flatMap(({unitKey, grams}) => unitKey in KINDS_BY_UNIT ? [{kind: KINDS_BY_UNIT[unitKey], amount: grams}] : []),
  packageSize ? {kind: 'PACKAGE' as const, amount: packageSize} : undefined,
].filter((size) => size !== undefined), ({amount}) => String(amount));

const usualSize = (food: SizedFood): Size | undefined => {
  const usual = food.portion?.kind;
  return usual === 'WEIGHED' ? undefined :
    sizesOf(food).find(({kind}) => usual ? kind === usual : kind !== 'PACKAGE');
};

/**
 * @param {FoodOrProduct} food the food or product
 * @return {number | undefined} what somebody weighed of it last, unless that was one of its sizes
 */
export const lastWeighed = (food: FoodOrProduct): number | undefined =>
  food.lastAmount && !sizesOf(food).some(({amount}) => amount === food.lastAmount) ? food.lastAmount : undefined;

export const startingAmount = (food: FoodOrProduct, locale: string): ChosenAmount => {
  const usual = usualSize(food);
  return usual ? {typed: '1', kind: usual.kind} : {typed: formatAmount(lastWeighed(food) ?? USUAL_AMOUNT, locale), kind: null};
};

/**
 * @param {ChosenAmount} chosen what was typed
 * @param {Size[]} sizes what one of each kind holds
 * @return {CountedAmount | undefined} what that is; undefined unless something was typed
 */
export const countedAmount = ({typed, kind}: ChosenAmount, sizes: Size[]): CountedAmount | undefined => {
  const count = typedAmount(typed);
  if (!count) {
    return undefined;
  }
  if (kind === null) {
    return {amount: count, count: null, countedAs: null};
  }
  const size = sizes.find((each) => each.kind === kind);
  return size && {amount: count * size.amount, count, countedAs: kind};
};

/**
 * @param {ChosenAmount} chosen the amount so far
 * @param {CountedKind | null} kind what to count from now on, null to weigh
 * @param {Size[]} sizes what one of each kind holds
 * @param {string} locale how a decimal is written
 * @return {ChosenAmount} one of it, or as many grams as it was; the same where that is what is counted already
 */
export const countedIn = (chosen: ChosenAmount, kind: CountedKind | null, sizes: Size[], locale: string): ChosenAmount =>
  kind === chosen.kind && typedAmount(chosen.typed) ? chosen :
    ({kind, typed: kind === null ? formatAmount(countedAmount(chosen, sizes)?.amount ?? USUAL_AMOUNT, locale) : '1'});

/** The sizes of a product while somebody types them. */
export interface TypedSizes {
  kind: PortionKind | null;
  packageSize: string;
  /** Of one piece. */
  amount: string;
  /** Pieces in a package. */
  count: string;
  /** Which of these two was typed last; the other follows from it. */
  leads: 'amount' | 'count';
}

const quotient = (whole: string, part: string, locale: string): string => {
  const [dividend, divisor] = [typedAmount(whole), typedAmount(part)];
  return dividend && divisor ? formatAmount(dividend / divisor, locale) : '';
};

/**
 * @param {TypedSizes} sizes what was typed so far
 * @param {Partial<TypedSizes>} change what was typed now
 * @param {string} locale how a decimal is written
 * @return {TypedSizes} with what follows from it: 200 g with 16 pieces are 12.5 g each
 */
export const typedSizes = (sizes: TypedSizes, change: Partial<TypedSizes>, locale: string): TypedSizes => {
  const typed = {...sizes, ...change};
  const {packageSize, amount, count, leads} = typed;
  if (leads === 'amount') {
    return {...typed, count: quotient(packageSize, amount, locale)};
  }
  return {...typed, amount: count === '' ? amount : quotient(packageSize, count, locale)};
};

export const typedSizesOf = ({packageSize, portion}: Pick<FoodOrProduct, 'packageSize' | 'portion'>, locale: string): TypedSizes => {
  const text = (amount: number | null | undefined) => amount ? formatAmount(amount, locale) : '';
  return typedSizes({kind: portion?.kind ?? null, packageSize: text(packageSize), amount: text(portion?.amount), count: '', leads: 'amount'}, {},
      locale);
};

const savable = (text: string): number | null | undefined => {
  if (text.trim() === '') {
    return null;
  }
  const amount = typedAmount(text);
  return amount && amount <= MOST_AMOUNT ? amount : undefined;
};

/**
 * @param {TypedSizes} sizes what was typed
 * @return {ProductSizes | undefined} the sizes to save; undefined while something is missing or can't be
 */
export const sizesToSave = ({kind, ...typed}: TypedSizes): ProductSizes | undefined => {
  const packageSize = savable(typed.packageSize);
  if (kind === 'WEIGHED') {
    // Its form doesn't show the package, so nobody could correct it.
    return {packageSize: packageSize ?? null, portion: {kind, amount: null}};
  }
  if (kind === null || packageSize === undefined || (kind === 'PACKAGE' && packageSize === null)) {
    return undefined;
  }
  if (!isPiece(kind)) {
    return {packageSize, portion: {kind, amount: null}};
  }
  const amount = savable(typed.amount);
  return amount ? {packageSize, portion: {kind, amount}} : undefined;
};

/** What recipes call so many of a kind. */
export type PieceWord = (kind: CountedKind, count: number) => string;

export const kindOfUnit = (unit: string | null, sizes: Size[], pieceWord: PieceWord): CountedKind | undefined =>
  sizes.find(({kind}) => unit === pieceWord(kind, 1) || unit === pieceWord(kind, 2))?.kind;

export const isLiquid = (unit: FoodUnit): boolean => unit === 'MILLILITRE';
