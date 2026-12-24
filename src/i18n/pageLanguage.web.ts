/** @param {string} language what screen readers read the page in and browsers offer to translate from */
export const labelPageIn = (language: string) => {
  document.documentElement.lang = language;
};
