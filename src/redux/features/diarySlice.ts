import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {DiaryEntry} from '../../api/types/diary';
import {logout} from './authSlice';

export type DiaryChange =
  | {kind: 'SAVE', entry: DiaryEntry}
  | {kind: 'DELETE', id: string, day: string};

export interface DiaryState {
  /** Changes the server does not know yet, oldest first. */
  unsent: DiaryChange[];
  /** Whether portions were weighed the last time, rather than judged by eye. */
  weighing: boolean;
  caloriesInWeekplan: boolean;
  askAfterCooking: boolean;
}

const initialState: DiaryState = {unsent: [], weighing: false, caloriesInWeekplan: true, askAfterCooking: true};

export const diarySlice = createSlice({
  name: 'diary',
  initialState,
  reducers: {
    diaryChanged: (state, {payload}: PayloadAction<DiaryChange>) => {
      state.unsent.push(payload);
    },
    oldestDiaryChangeSent: (state) => {
      state.unsent.shift();
    },
    diaryEmptied: (state) => {
      state.unsent = [];
    },
    portionWayChosen: (state, {payload}: PayloadAction<{weighing: boolean}>) => {
      state.weighing = payload.weighing;
    },
    caloriesInWeekplanChosen: (state, {payload}: PayloadAction<boolean>) => {
      state.caloriesInWeekplan = payload;
    },
    askAfterCookingChosen: (state, {payload}: PayloadAction<boolean>) => {
      state.askAfterCooking = payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const {
  diaryChanged, oldestDiaryChangeSent, diaryEmptied, portionWayChosen, caloriesInWeekplanChosen, askAfterCookingChosen,
} = diarySlice.actions;

export default diarySlice.reducer;
