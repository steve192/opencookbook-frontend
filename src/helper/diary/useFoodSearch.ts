import {skipToken} from '@reduxjs/toolkit/query';
import {useSearchDiaryFoodsQuery} from '../../api/endpoints/diary';

/** The server searches from two letters on. */
const SHORTEST_SEARCH = 2;

export const useFoodSearch = (text: string) =>
  useSearchDiaryFoodsQuery(text.length >= SHORTEST_SEARCH ? text : skipToken);
