/**
 * The first item of each key, in the given order.
 *
 * @param {T[]} items the items
 * @param {Function} keyOf what makes two items the same
 * @return {T[]} a new list without later duplicates
 */
export const uniqueBy = <T>(items: T[], keyOf: (item: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

/**
 * The items by key, each group in the given order.
 *
 * @param {T[]} items the items
 * @param {Function} keyOf the group an item belongs to
 * @return {Map} the groups in the order their keys first appear
 */
export const groupBy = <K, T>(items: T[], keyOf: (item: T) => K): Map<K, T[]> => {
  const groups = new Map<K, T[]>();
  items.forEach((item) => {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });
  return groups;
};
