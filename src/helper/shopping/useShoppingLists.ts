import {useCallback, useEffect, useState} from 'react';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {loadShoppingLists} from './shoppingSync';

/**
 * The shopping lists on this device, read again when a screen opens and on coming back online. Everybody has at least
 * one, so none means they were never loaded.
 *
 * @return {object} the lists, what reading them last failed with, and how to read them again
 */
export const useShoppingLists = () => {
  const dispatch = useAppDispatch();
  const online = useIsOnline();
  const lists = useAppSelector((state) => state.shopping.lists);
  const [error, setError] = useState<unknown>();

  const reload = useCallback(() => {
    setError(undefined);
    return dispatch(loadShoppingLists()).catch(setError);
  }, [dispatch]);

  useEffect(() => {
    if (online) {
      void reload();
    }
  }, [online, reload]);

  return {lists, known: lists.length > 0, error, reload};
};
