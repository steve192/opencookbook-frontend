import {DiaryTarget} from '../../api/types/diary';
import {KCAL_PER_GRAM} from '../nutrition';
import {MOST_KCAL} from './entries';

export type Sex = 'FEMALE' | 'MALE';

/** From sitting nearly all day to hard physical work or long training every day. */
export type Activity = 'SITTING' | 'OUT_AND_ABOUT' | 'ON_THE_MOVE' | 'VERY_ACTIVE';

export type Goal = 'KEEP' | 'LOSE' | 'TRACK';

export interface Body {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
}

export const ACTIVITIES: Activity[] = ['SITTING', 'OUT_AND_ABOUT', 'ON_THE_MOVE', 'VERY_ACTIVE'];

export const ADULT_AGE = 18;

export const LOWEST_KCAL = 1200;

export const KCAL_STEP = 50;

const LIMITS = {age: [ADULT_AGE, 110], heightCm: [120, 230], weightKg: [30, 300]} as const;

// kcal = base - perYear * age + perCm * height + perKg * weight, measured for each sex and activity
interface Coefficients {
  base: number;
  perCm: number;
  perKg: number;
}

export const ENERGY_NEED: Record<Sex, {perYear: number, activities: Record<Activity, Coefficients>}> = {
  FEMALE: {
    perYear: 7.01,
    activities: {
      SITTING: {base: 584.90, perCm: 5.72, perKg: 11.71},
      OUT_AND_ABOUT: {base: 575.77, perCm: 6.60, perKg: 12.14},
      ON_THE_MOVE: {base: 710.25, perCm: 6.54, perKg: 12.34},
      VERY_ACTIVE: {base: 511.83, perCm: 9.07, perKg: 12.56},
    },
  },
  MALE: {
    perYear: 10.83,
    activities: {
      SITTING: {base: 753.07, perCm: 6.50, perKg: 14.10},
      OUT_AND_ABOUT: {base: 581.47, perCm: 8.30, perKg: 14.94},
      ON_THE_MOVE: {base: 1004.82, perCm: 6.52, perKg: 15.91},
      VERY_ACTIVE: {base: -517.88, perCm: 15.61, perKg: 19.11},
    },
  },
};

const DEFICIT_KCAL = 500;

const FAT_SHARE = 0.3;

const OLDER_FROM_AGE = 65;

/**
 * @param {Partial<Body>} body what was typed so far
 * @return {boolean} whether the formula can be used with it
 */
export const isAdultBody = (body: Partial<Body>): body is Body =>
  body.sex !== undefined && (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).every((key) => {
    const value = body[key];
    return value !== undefined && value >= LIMITS[key][0] && value <= LIMITS[key][1];
  });

export const energyNeed = ({sex, age, heightCm, weightKg}: Body, activity: Activity): number => {
  const {perYear, activities} = ENERGY_NEED[sex];
  const {base, perCm, perKg} = activities[activity];
  return base - perYear * age + perCm * heightCm + perKg * weightKg;
};

const mayLoseWeight = ({age, heightCm, weightKg}: Body): boolean =>
  weightKg / (heightCm / 100) ** 2 >= (age >= 70 ? 22 : 20);

/**
 * @param {Body} body whose weight it is about
 * @return {Goal[]} what to offer; losing weight not to somebody who weighs little already
 */
export const goalsFor = (body: Body): Goal[] => mayLoseWeight(body) ? ['KEEP', 'LOSE', 'TRACK'] : ['KEEP', 'TRACK'];

const inSteps = (kcal: number) => Math.round(kcal / KCAL_STEP) * KCAL_STEP;

/**
 * @param {Body} body the body
 * @param {Activity} activity what a normal day looks like
 * @param {Goal} goal what to do with the weight
 * @return {number | null} the calories for a day, null for somebody who just keeps track
 */
export const kcalFor = (body: Body, activity: Activity, goal: Goal): number | null => {
  if (goal === 'TRACK') {
    return null;
  }
  const need = energyNeed(body, activity) - (goal === 'LOSE' ? DEFICIT_KCAL : 0);
  return Math.max(LOWEST_KCAL, inSteps(need));
};

export const proteinPerKg = (age: number): number => age >= OLDER_FROM_AGE ? 1 : 0.8;

/**
 * @param {number} energyKcal the calories for a day
 * @param {number} protein grams of protein
 * @return {DiaryTarget} the target with fat at its share of the energy and carbohydrates for the rest
 */
export const targetWithProtein = (energyKcal: number, protein: number): DiaryTarget => {
  const fatKcal = energyKcal * FAT_SHARE;
  const left = energyKcal - fatKcal - protein * KCAL_PER_GRAM.protein;
  return {
    energyKcal,
    protein: Math.round(protein),
    fat: Math.round(fatKcal / KCAL_PER_GRAM.fat),
    carbohydrates: Math.max(0, Math.round(left / KCAL_PER_GRAM.carbohydrates)),
  };
};

export const isAllowedKcal = (kcal: number): boolean =>
  Number.isInteger(kcal) && kcal >= LOWEST_KCAL && kcal <= MOST_KCAL;
