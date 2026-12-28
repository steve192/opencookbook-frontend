import {useEffect, useState} from 'react';

const TYPING_PAUSE_MS = 300;

/**
 * @param {string} typed the text of a search field
 * @return {string} the text once somebody stopped typing, for a search the server does
 */
export const useDelayed = (typed: string): string => {
  const [settled, setSettled] = useState(typed.trim());
  useEffect(() => {
    const timer = setTimeout(() => setSettled(typed.trim()), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed]);
  return settled;
};
