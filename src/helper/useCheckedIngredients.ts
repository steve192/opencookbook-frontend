import {useCallback, useState} from 'react';

export interface CheckedIngredients<Key = number> {
  /** Everything ticked off: indexes in the recipe's ingredient list, or ids */
  checked: Set<Key>;
  toggle: (key: Key) => void;
  reset: () => void;
}

/**
 * Which ingredients have been dealt with.
 *
 * Held by the index of the ingredient in the recipe rather than by its position in whatever
 * list is being shown, so a screen that splits the ingredients over several lists still
 * agrees with itself about what has been ticked off.
 *
 * @return {CheckedIngredients} the ticked off ingredients and the ways to change them
 */
export const useCheckedIngredients = <Key = number>(): CheckedIngredients<Key> => {
  const [checked, setChecked] = useState<Set<Key>>(new Set());

  const toggle = useCallback((key: Key) => {
    setChecked((previous) => {
      const next = new Set(previous);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }, []);

  const reset = useCallback(() => setChecked(new Set()), []);

  return {checked, toggle, reset};
};
