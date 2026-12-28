import {Nutrients} from '../../api/types/nutrition';

/** The three nutrients a day's target has besides its calories, in the order they are shown. */
export const MACROS = [
  {key: 'protein', label: 'diary.macros.protein'},
  {key: 'carbohydrates', label: 'diary.macros.carbohydrates'},
  {key: 'fat', label: 'diary.macros.fat'},
] as const;

/** What a target or an entry without a food is made of. */
export type EnergyAndMacros = Pick<Nutrients, 'energyKcal' | (typeof MACROS)[number]['key']>;
