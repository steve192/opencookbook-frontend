import {useCallback, useEffect, useState} from 'react';
import AppPersistence from '../AppPersistence';

/**
 * Which cookbook the recipe list shows, remembered on this device.
 *
 * @param {string | undefined} askedHouseholdId the household it was opened for, if it was
 * @param {Function} onAsked called once that is shown, to forget the request, so the same one can be asked for again
 * @return {object} the household whose cookbook is shown, undefined for your own, and how to show another
 */
export const useShownCookbook = (askedHouseholdId: string | undefined, onAsked: () => void) => {
  const [shownHouseholdId, setShownHouseholdId] = useState(askedHouseholdId);

  const showCookbook = useCallback((householdId: string | undefined) => {
    setShownHouseholdId(householdId);
    void AppPersistence.setShownCookbook(householdId);
  }, []);

  useEffect(() => {
    if (askedHouseholdId === undefined) {
      void AppPersistence.getShownCookbook().then((stored) => setShownHouseholdId((shown) => shown ?? stored));
    }
  }, []);

  useEffect(() => {
    if (askedHouseholdId !== undefined) {
      showCookbook(askedHouseholdId);
      onAsked();
    }
  }, [askedHouseholdId]);

  return {shownHouseholdId, showCookbook};
};
