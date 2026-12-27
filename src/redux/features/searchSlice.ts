import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {logout} from './authSlice';

const REMEMBERED = 5;

export interface SearchState {
  /** What was searched for on this device, latest first. */
  recent: string[];
}

const initialState: SearchState = {recent: []};

export const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    searchedFor: (state, {payload}: PayloadAction<string>) => {
      state.recent = [payload, ...state.recent.filter((earlier) => earlier !== payload)].slice(0, REMEMBERED);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const {searchedFor} = searchSlice.actions;

export default searchSlice.reducer;
