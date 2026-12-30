/**
 * Cuts a text around the part somebody looked for, to make that part stand out.
 *
 * @param {string} text the whole text
 * @param {string} part what to find in it, in upper or lower case
 * @return {string[]} what is before the part, the part as it is in the text, and what is after it
 */
export const textAround = (text: string, part: string): [string, string, string] => {
  const start = text.toLocaleLowerCase().indexOf(part.toLocaleLowerCase());
  const end = start + part.length;
  return start < 0 ? [text, '', ''] : [text.slice(0, start), text.slice(start, end), text.slice(end)];
};
