import {PRINT_BRAND_NAME, PRINT_LOGO} from './printBrand';

export interface HtmlDocumentColors {
  onBackground: string;
  background: string;
  primary: string;
}

/**
 * Wraps an HTML fragment into a complete, themed document.
 *
 * @param {string} fragment trusted HTML fragment, inserted as is
 * @param {HtmlDocumentColors} colors colours of the surrounding app
 * @return {string} the complete HTML document
 */
export const toHtmlDocument = (fragment: string, colors: HtmlDocumentColors): string => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_blank">
<style>
  html { background: ${colors.background}; color: ${colors.onBackground}; }
  body {
    margin: 0 auto;
    padding: 16px;
    max-width: 48rem;
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }
  a { color: ${colors.primary}; }
</style>
</head>
<body>
${fragment}
</body>
</html>`;

/** What heads a printed page, beside the brand. */
export interface PrintHeading {
  title: string;
  subtitle?: string;
}

/**
 * Wraps a fragment into a document for printing on A4, dark on white.
 *
 * @param {PrintHeading} heading heads the page and names the document, escaped here
 * @param {string} style the document's own rules, after the shared page setup
 * @param {string} body trusted HTML fragment, inserted as is
 * @return {string} the complete HTML document
 */
export const toPrintDocument = (heading: PrintHeading, style: string, body: string): string => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml([heading.title, heading.subtitle].filter(Boolean).join(' '))}</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: Helvetica, Arial, sans-serif;
    color: #111;
    /* Android takes the page size from its own print dialog rather than from @page,
       so the sheet fills whatever page it is given and only caps at the printable
       width of an A4 page, which is what the web build lays out in. */
    width: 100%;
    max-width: 182mm;
    margin: 0 auto;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 6mm;
    border-bottom: 1.5pt solid #111;
    padding-bottom: 3mm;
    margin-bottom: 4mm;
  }
  h1 { font-size: 20pt; line-height: 1.15; margin: 0; }
  .subtitle { font-size: 10.5pt; color: #555; margin: 1mm 0 0; }
  .brand { display: flex; align-items: center; gap: 2mm; flex-shrink: 0; font-size: 11pt; font-weight: 700; }
  .brand img { width: 7mm; height: 7mm; border-radius: 1.2mm; }
${style}
</style>
</head>
<body>
<header class="page-header">
  <div>
    <h1>${escapeHtml(heading.title)}</h1>${heading.subtitle ? `
    <p class="subtitle">${escapeHtml(heading.subtitle)}</p>` : ''}
  </div>
  <div class="brand"><img src="${PRINT_LOGO}" alt="" />${PRINT_BRAND_NAME}</div>
</header>
${body}
</body>
</html>`;

/**
 * User content and translated texts end up inside markup.
 *
 * @param {string} value text to put into a document
 * @return {string} the text with the markup characters escaped
 */
export const escapeHtml = (value: string): string =>
  value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll('\'', '&#39;');
