/**
 * @param {string} text what was typed, with either decimal mark
 * @return {number | undefined} the number, or undefined for anything that is none
 */
export const typedNumber = (text: string): number | undefined => {
  const parsed = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(parsed) ? parsed : undefined;
};

// Of something to weigh or count, which can't be negative.
export const typedAmount = (text: string): number | undefined => {
  const parsed = typedNumber(text);
  return parsed !== undefined && parsed >= 0 ? parsed : undefined;
};

// A number as somebody would type it, to fill a field with.
export const textOfNumber = (value: number, locale: string | undefined): string =>
  value.toLocaleString(locale, {maximumFractionDigits: 3, useGrouping: false});
