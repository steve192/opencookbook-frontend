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

/** What a body uses at rest: a base for its sex, plus something for its weight and height, minus something for its age. */
export const RESTING_ENERGY = {base: {FEMALE: -161, MALE: 5}, perKg: 10, perCm: 6.25, perYear: 5} as const;

/** How many times that a normal day takes. */
export const ACTIVITY_FACTORS: Record<Activity, number> = {
  SITTING: 1.2, OUT_AND_ABOUT: 1.375, ON_THE_MOVE: 1.55, VERY_ACTIVE: 1.725,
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
  const {base, perKg, perCm, perYear} = RESTING_ENERGY;
  return (perKg * weightKg + perCm * heightCm - perYear * age + base[sex]) * ACTIVITY_FACTORS[activity];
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
