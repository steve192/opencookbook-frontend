import {Recipe} from '../api/types/recipes';

// Says so where others read and change the note too.
export const noteTitleKey = (recipe: Recipe) =>
  recipe.householdIds?.length ? 'screens.recipe.note.sharedTitle' : 'screens.recipe.note.title';
