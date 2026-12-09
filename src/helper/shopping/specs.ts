const SEPARATOR = ' + ';

/**
 * Adds what is asked for now to what was asked for before, the way the server does: "1 l + 500 ml".
 *
 * @param {string} first what was there
 * @param {string} second what is added
 * @return {string | null} both, or whichever is not blank
 */
export const joinSpecs = (first: string | null | undefined, second: string | null | undefined): string | null => {
  const before = first?.trim() || null;
  const added = second?.trim() || null;
  if (before === null) {
    return added;
  }
  return added === null ? before : `${before}${SEPARATOR}${added}`;
};

/**
 * The parts additions joined into a spec.
 *
 * @param {string} spec "1 l + 500 ml"
 * @return {string[]} ["1 l", "500 ml"], empty for none
 */
export const specParts = (spec: string | null | undefined): string[] =>
  (spec ?? '').split(SEPARATOR).map((part) => part.trim()).filter((part) => part.length > 0);

/**
 * Parts joined back into a spec.
 *
 * @param {string[]} parts the parts
 * @return {string | null} the spec, null for none
 */
export const specOfParts = (parts: string[]): string | null => parts.length > 0 ? parts.join(SEPARATOR) : null;
