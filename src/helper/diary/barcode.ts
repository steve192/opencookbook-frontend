/** EAN-8, UPC-A and EAN-13. */
const LENGTHS = new Set([8, 12, 13]);

/**
 * @param {string} text what was typed below the bars
 * @return {string | undefined} the barcode, unless its last digit says that one of them is wrong
 */
export const typedBarcode = (text: string): string | undefined => {
  const digits = text.replace(/\s/g, '');
  if (!/^\d+$/.test(digits) || !LENGTHS.has(digits.length)) {
    return undefined;
  }
  const sum = [...digits].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3), 0);
  return sum % 10 === 0 ? digits : undefined;
};

// As printed: 4 012345 678901.
export const formatBarcode = (barcode: string): string =>
  barcode.length === 13 ? `${barcode[0]} ${barcode.slice(1, 7)} ${barcode.slice(7)}` : barcode;
