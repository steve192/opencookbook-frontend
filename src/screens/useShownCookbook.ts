import {useCallback, useEffect, useState} from 'react';
import AppPersistence from '../AppPersistence';

/**
 * Which cookbook the recipe list shows, remembered on this device.
 *
 * @param {string | null | undefined} asked the household it was opened for, null for your own cookbook
 * @param {Function} onAsked called once that is shown, to forget the request, so the same one can be asked for again
 * @return {object} the household whose cookbook is shown, undefined for your own, whether that is known yet, and how to
 * show another
 */
export const useShownCookbook = (asked: string | null | undefined, onAsked: () => void) => {
  // Undefined until it is known.
  const [shown, setShown] = useState(asked);

  const showCookbook = useCallback((householdId: string | undefined) => {
    setShown(householdId ?? null);
    void AppPersistence.setShownCookbook(householdId);
  }, []);

  useEffect(() => {
    if (asked === undefined) {
      void AppPersistence.getShownCookbook().then((stored) =>
        setShown((current) => current === undefined ? stored ?? null : current));
    }
  }, []);

  useEffect(() => {
    if (asked !== undefined) {
      // Your own is asked for only to show something in it, which is no choice to remember.
      if (asked === null) {
        setShown(null);
      } else {
        showCookbook(asked);
      }
      onAsked();
    }
  }, [asked]);

  return {shownHouseholdId: shown ?? undefined, known: shown !== undefined, showCookbook};
};
