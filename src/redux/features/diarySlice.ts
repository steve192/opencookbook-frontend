import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {DiaryEntry} from '../../api/types/diary';
import {logout} from './authSlice';

export type DiaryChange =
  | {kind: 'SAVE', entry: DiaryEntry}
  | {kind: 'DELETE', id: string, day: string};

export interface DiaryState {
  /** Changes the server does not know yet, oldest first. */
  unsent: DiaryChange[];
  /** What was added since its day was last looked at, so the diary can show it arrive. */
  arriving: string[];
  /** Whether portions were weighed the last time, rather than judged by eye. */
  weighing: boolean;
  caloriesInWeekplan: boolean;
  askWhenCooking: boolean;
  /** Whether somebody read that ingredients can be changed while cooking. */
  cookingHintDismissed: boolean;
}

const initialState: DiaryState = {
  unsent: [], arriving: [], weighing: false, caloriesInWeekplan: true, askWhenCooking: true, cookingHintDismissed: false,
};

export const diarySlice = createSlice({
  name: 'diary',
  initialState,
  reducers: {
    diaryChanged: (state, {payload}: PayloadAction<DiaryChange>) => {
      state.unsent.push(payload);
      if (payload.kind === 'DELETE') {
        state.arriving = state.arriving.filter((id) => id !== payload.id);
      }
    },
    entriesAdded: (state, {payload}: PayloadAction<string[]>) => {
      state.arriving.push(...payload);
    },
    entriesArrived: (state, {payload}: PayloadAction<string[]>) => {
      state.arriving = state.arriving.filter((id) => !payload.includes(id));
    },
    oldestDiaryChangeSent: (state) => {
      state.unsent.shift();
    },
    diaryEmptied: (state) => {
      state.unsent = [];
      state.arriving = [];
    },
    portionWayChosen: (state, {payload}: PayloadAction<{weighing: boolean}>) => {
      state.weighing = payload.weighing;
    },
    caloriesInWeekplanChosen: (state, {payload}: PayloadAction<boolean>) => {
      state.caloriesInWeekplan = payload;
    },
    askWhenCookingChosen: (state, {payload}: PayloadAction<boolean>) => {
      state.askWhenCooking = payload;
    },
    cookingHintClosed: (state) => {
      state.cookingHintDismissed = true;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const {
  diaryChanged, entriesAdded, entriesArrived, oldestDiaryChangeSent, diaryEmptied, portionWayChosen, caloriesInWeekplanChosen,
  askWhenCookingChosen, cookingHintClosed,
} = diarySlice.actions;

export default diarySlice.reducer;
