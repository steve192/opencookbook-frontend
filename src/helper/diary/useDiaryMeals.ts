import {useMemo} from 'react';
import {useGetUserInfoQuery} from '../../api/endpoints/account';
import {DiaryMeal} from '../../api/types/diary';
import {DIARY_MEALS} from './entries';

/**
 * @return {DiaryMeal[]} the meals somebody eats, without those they hid
 */
export const useDiaryMeals = (): DiaryMeal[] => {
  const hidden = useGetUserInfoQuery().data?.hiddenDiaryMeals;
  return useMemo(() => DIARY_MEALS.filter((meal) => !hidden?.includes(meal)), [hidden]);
};
