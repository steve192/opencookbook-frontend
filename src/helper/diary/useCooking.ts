import {skipToken} from '@reduxjs/toolkit/query';
import {useIsFocused} from '@react-navigation/native';
import {useEffect} from 'react';
import {useGetCookingQuery} from '../../api/endpoints/diaryCooking';
import {useForeground} from '../useForeground';

// A dish as it is cooked, once it was started. Somebody else at home may cook along, so it is read again on coming back to it.
export const useCooking = (dishId: number | undefined) => {
  const query = useGetCookingQuery(dishId ?? skipToken);
  const focused = useIsFocused();
  const foreground = useForeground();
  useEffect(() => {
    if (dishId !== undefined && focused && foreground) {
      void query.refetch();
    }
  }, [focused, foreground]);
  return query;
};
