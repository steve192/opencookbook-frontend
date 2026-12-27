import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {CookedDay} from '../../api/types/cooking';
import {logout} from './authSlice';

/** Looking at a recipe for longer than this is probably cooking it. */
const PROBABLY_COOKING_MILLIS = 10 * 60 * 1000;

interface RecipeOnDay {
  recipeId: number;
  day: string;
}

export interface CookingState {
  /** The recipe page open last, and for how long it was in front of somebody. */
  viewed: RecipeOnDay & {millis: number} | null;
  /** Whether this was cooked is being asked. */
  asking: RecipeOnDay | null;
  /** What was asked about, which is once per recipe and day. */
  asked: {day: string, recipeIds: number[]} | null;
  /** Answers the server does not know yet, oldest first. */
  unsent: CookedDay[];
}

const initialState: CookingState = {viewed: null, asking: null, asked: null, unsent: []};

const ask = (state: CookingState, {recipeId, day}: RecipeOnDay) => {
  const askedToday = state.asked?.day === day ? state.asked.recipeIds : [];
  if (!askedToday.includes(recipeId)) {
    state.asked = {day, recipeIds: [...askedToday, recipeId]};
    state.asking = {recipeId, day};
  }
};

export const cookingSlice = createSlice({
  name: 'cooking',
  initialState,
  reducers: {
    // `millis`: how much longer it was looked at.
    recipeViewed: (state, {payload}: PayloadAction<RecipeOnDay & {millis: number}>) => {
      const {viewed} = state;
      const earlier = viewed?.recipeId === payload.recipeId && viewed.day === payload.day ? viewed.millis : 0;
      state.viewed = {...payload, millis: earlier + payload.millis};
    },
    // Also at the start of the app, for a page it was closed on.
    recipePageLeft: (state, {payload}: PayloadAction<{today: string}>) => {
      const {viewed} = state;
      state.viewed = null;
      if (state.asking && state.asking.day !== payload.today) {
        state.asking = null;
      }
      if (viewed && viewed.day === payload.today && viewed.millis > PROBABLY_COOKING_MILLIS) {
        ask(state, viewed);
      }
    },
    cookingFinished: (state, {payload}: PayloadAction<RecipeOnDay>) => ask(state, payload),
    cookedQuestionClosed: (state) => {
      state.asking = null;
    },
    // `lastCookedOn`: what its recipe is to say from now on.
    cookedAnswered: (state, {payload}: PayloadAction<CookedDay & {lastCookedOn: string | null}>) => {
      const {recipeId, day, cooked} = payload;
      state.asking = null;
      state.unsent.push({recipeId, day, cooked});
    },
    oldestAnswerSent: (state) => {
      state.unsent.shift();
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const {recipeViewed, recipePageLeft, cookingFinished, cookedQuestionClosed, cookedAnswered, oldestAnswerSent} =
  cookingSlice.actions;

export default cookingSlice.reducer;
