import {describe, expect, it} from 'vitest';
import {toHtmlDocument, toPrintDocument} from './htmlDocument';

describe('toHtmlDocument', () => {
  const html = toHtmlDocument('<p>Hello</p>', {onBackground: '#111', background: '#fafafa', primary: '#0a0'});

  it('keeps the fragment as is', () => {
    expect(html).toContain('<p>Hello</p>');
  });

  it('declares charset, viewport and link target', () => {
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain('name="viewport"');
    expect(html).toContain('<base target="_blank">');
  });

  it('applies the colours', () => {
    expect(html).toContain('color: #111');
    expect(html).toContain('background: #fafafa');
    expect(html).toContain('a { color: #0a0; }');
  });
});

describe('toPrintDocument', () => {
  const html = toPrintDocument({title: 'Weekplan', subtitle: 'Week 36'}, '.mine { color: red; }', '<p>Body</p>');

  it('produces a complete document', () => {
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html.trimEnd().endsWith('</html>')).toBe(true);
  });

  it('heads the page with the title, the subtitle and the CookPal logo and name', () => {
    expect(html).toContain('<h1>Weekplan</h1>');
    expect(html).toContain('<p class="subtitle">Week 36</p>');
    expect(html).toContain('<div class="brand"><img src="data:image/png;base64,');
    expect(html).toContain('/>CookPal</div>');
  });

  // The browser's "save as PDF" names the file after it.
  it('names the document after title and subtitle', () => {
    expect(html).toContain('<title>Weekplan Week 36</title>');
  });

  it('leaves the subtitle out when there is none', () => {
    const plain = toPrintDocument({title: 'Pizza dough'}, '', '');
    expect(plain).not.toContain('class="subtitle"');
    expect(plain).toContain('<title>Pizza dough</title>');
  });

  it('escapes markup in the heading', () => {
    const escaped = toPrintDocument({title: 'Week <b>1</b>', subtitle: '<i>'}, '', '');
    expect(escaped).not.toContain('<b>');
    expect(escaped).not.toContain('<i>');
    expect(escaped).toContain('Week &lt;b&gt;1&lt;/b&gt;');
  });

  it('keeps the style and body as they are', () => {
    expect(html).toContain('.mine { color: red; }');
    expect(html).toContain('<p>Body</p>');
  });

  // The sheet has to come out the same on every platform, so the document itself
  // carries the page setup rather than relying on a print dialog's defaults.
  it('asks for a portrait A4 page', () => {
    expect(html).toContain('size: A4 portrait');
  });

  it('caps the body at the printable width of that page', () => {
    // 210mm wide minus the 14mm margins on both sides
    expect(html).toContain('max-width: 182mm');
  });

  // Android sizes the page from its own print dialog, so the sheet has to fill
  // whatever it is handed rather than assume A4.
  it('lets the sheet fill a page of another size', () => {
    expect(html).toContain('width: 100%');
  });

  // Android WebView drops colours when printing unless asked otherwise, which would grey out the logo.
  it('keeps colours when printing', () => {
    expect(html).toContain('print-color-adjust: exact');
  });
});
