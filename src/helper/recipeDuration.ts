import {Recipe} from '../api/types/recipes';
import {wordsOfEveryLanguage} from '../i18n/languages';

const MINUTES_PER_HOUR = 60;

/**
 * Renders a number of minutes the way a recipe would say it.
 *
 * @param {number} [minutes] duration in minutes, absent for a recipe that has none
 * @return {string | undefined} the duration, or undefined when there is nothing to show
 */
export const formatDuration = (minutes?: number | null): string | undefined => {
  if (!minutes || minutes <= 0) {
    return undefined;
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const remainder = minutes % MINUTES_PER_HOUR;
  if (hours === 0) {
    return `${remainder} min`;
  }
  return remainder === 0 ? `${hours} h` : `${hours} h ${remainder} min`;
};

export const recipeMinutes = (recipe: Recipe): number | undefined =>
  recipe.totalTime ?? recipe.preparationTime ?? undefined;

/**
 * @param {Recipe} recipe the recipe
 * @return {string | undefined} how long it takes in all, falling back to its preparation time
 */
export const formatRecipeTime = (recipe: Recipe): string | undefined =>
  formatDuration(recipeMinutes(recipe));

/** A duration mentioned in a preparation step, offered as a timer. */
export interface StepDuration {
  /** What the step said, e.g. "5 minutes" */
  label: string;
  seconds: number;
}

const DURATION_WORDS = wordsOfEveryLanguage('stepDurations');

const SECONDS_PER = {hours: 3600, minutes: 60, seconds: 1} as const;

/** What a unit is worth in seconds, by the ways a recipe writes it. */
const UNIT_SECONDS = new Map(DURATION_WORDS.flatMap((words) =>
  (Object.keys(SECONDS_PER) as (keyof typeof SECONDS_PER)[]).flatMap((unit) =>
    words[unit].map((word): [string, number] => [word, SECONDS_PER[unit]]))));

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const RANGE_WORDS = [...new Set(DURATION_WORDS.flatMap((words) => words.rangeWords))].map(escapeRegExp).join('|');

const spellingsOf = (unit: keyof typeof SECONDS_PER) =>
  [...new Set(DURATION_WORDS.flatMap((words) => words[unit]))].map(escapeRegExp).join('|');

const GAP = '[^\\S\\r\\n]{0,3}';
const MINUTES = `[0-5]?\\d${GAP}(?:${spellingsOf('minutes')})`;

/** An hour and its minutes: "1 h 30", "1h05", "1 Std. 5 Min.". Without a unit it takes two digits and no "°". */
const HOUR_AND_MINUTES =
  `(${spellingsOf('hours')})(?:\\.(?=${GAP}${MINUTES}))?${GAP}(${MINUTES}|[0-5]\\d(?!${GAP}°))`;

/**
 * Optionally the lower bound of a range and its separator, then a number, then a word.
 *
 * Whether the word is a unit is decided in code rather than spelled out as an alternation
 * of every spelling, except for an hour that minutes follow. That keeps the pattern simple
 * enough to reason about, as it runs over imported recipe text, which is as long and as odd
 * as the site it came from, and leaves the vocabulary to the language files.
 *
 * Every repetition is bounded, well above anything a recipe writes but low enough that a
 * step of nothing but digits cannot make the engine backtrack over the whole text.
 */
const DURATION_PATTERN = new RegExp(
    `(?:(\\d[\\d.,]{0,15})\\s{0,3}(?:[-–—]|${RANGE_WORDS})\\s{0,3})?(\\d[\\d.,]{0,15})\\s{0,3}` +
    `(?:${HOUR_AND_MINUTES}|(\\p{L}{1,12}))(?![\\p{L}\\p{N}_])`,
    'giu');

/** Anything shorter than this is not worth a timer. */
const SHORTEST_TIMER_SECONDS = 60;

/**
 * Converts one matched amount and unit into seconds.
 *
 * Timers stay in seconds rather than whole minutes, so "90 seconds" runs for 90 seconds
 * instead of being rounded up to two minutes.
 *
 * @param {string} amount the number as it was written
 * @param {string} unit the word that followed it
 * @return {number | undefined} the duration in seconds, or undefined if that was not a unit
 */
const toSeconds = (amount: string, unit: string): number | undefined => {
  const secondsPerUnit = UNIT_SECONDS.get(unit.toLowerCase());
  if (secondsPerUnit === undefined) {
    return undefined;
  }
  return Math.round(Number.parseFloat(amount.replace(',', '.')) * secondsPerUnit);
};

/**
 * Finds the durations a preparation step mentions, so each can be started as a timer.
 *
 * A range keeps its lower bound: "simmer for 20-25 minutes" is worth being called back to
 * at 20, not at 25 when it may already be too late.
 *
 * @param {string} step the preparation step text
 * @return {StepDuration[]} the durations mentioned, in reading order, without duplicates
 */
export const findStepDurations = (step: string): StepDuration[] => {
  const durations: StepDuration[] = [];
  const seen = new Set<number>();

  for (const [text, rangeStart, amount, hourUnit, minutes, unit] of step.matchAll(DURATION_PATTERN)) {
    const minutesOfHour = minutes && !rangeStart ? Number.parseInt(minutes, 10) * SECONDS_PER.minutes : 0;
    const seconds = (toSeconds(rangeStart ?? amount, hourUnit ?? unit) ?? 0) + minutesOfHour;
    if (seconds < SHORTEST_TIMER_SECONDS || seen.has(seconds)) {
      continue;
    }
    seen.add(seconds);
    durations.push({label: text.trim(), seconds});
  }
  return durations;
};

/**
 * Formats a countdown as minutes and seconds.
 *
 * @param {number} secondsRemaining seconds left on the timer, never below zero
 * @return {string} the remaining time, e.g. "4:05"
 */
export const formatCountdown = (secondsRemaining: number): string => {
  const safeSeconds = Math.max(0, Math.round(secondsRemaining));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};
