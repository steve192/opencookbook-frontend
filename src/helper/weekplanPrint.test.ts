import {describe, expect, it} from 'vitest';
import {buildWeekplanPrintHtml, PrintableWeekplan, PrintableWeekplanDay} from './weekplanPrint';

const day = (meals: string[]): PrintableWeekplanDay =>
  ({weekday: 'Monday', date: '31 August', meals: meals.map((title) => ({title}))});

const weekplan = (overrides: Partial<PrintableWeekplan> = {}): PrintableWeekplan => ({
  heading: {title: 'Weekplan', subtitle: 'Week 36 · 31 Aug - 6 Sep 2026'},
  days: [
    {weekday: 'Monday', date: '31 August', meals: [{title: 'Lasagne'}, {title: 'Salad'}]},
    {weekday: 'Tuesday', date: '1 September', meals: []},
  ],
  ...overrides,
});

const lineCount = (html: string) => html.match(/<li>/g)?.length ?? 0;

describe('buildWeekplanPrintHtml', () => {
  it('heads the page with the plan and its week', () => {
    const html = buildWeekplanPrintHtml(weekplan());
    expect(html).toContain('<h1>Weekplan</h1>');
    expect(html).toContain('<p class="subtitle">Week 36 · 31 Aug - 6 Sep 2026</p>');
  });

  it('lists every day with its date', () => {
    const html = buildWeekplanPrintHtml(weekplan());
    expect(html).toContain('<div class="weekday">Monday</div>');
    expect(html).toContain('<div class="date">31 August</div>');
    expect(html).toContain('<div class="weekday">Tuesday</div>');
    expect(html).toContain('<div class="date">1 September</div>');
  });

  it('lists the meals of a day in order', () => {
    expect(buildWeekplanPrintHtml(weekplan())).toContain('<li>Lasagne</li><li>Salad</li>');
  });

  it('puts a note beside its meal', () => {
    const html = buildWeekplanPrintHtml(weekplan({
      days: [{weekday: 'Tuesday', date: '1 September', meals: [{title: 'Lasagne', note: 'Leftovers from Mon 31'}]}],
    }));
    expect(html).toContain('<li>Lasagne <span class="note">Leftovers from Mon 31</span></li>');
  });

  // Room to write a meal in by hand, on a day with fewer planned.
  it('gives every day three lines at the least', () => {
    const html = buildWeekplanPrintHtml(weekplan());
    expect(lineCount(html)).toBe(6);
    expect(html).toContain('<li>Lasagne</li><li>Salad</li><li></li>');
  });

  it('gives every day as many lines as the fullest day', () => {
    const html = buildWeekplanPrintHtml(weekplan({days: [day(['A', 'B', 'C', 'D']), day([])]}));
    expect(lineCount(html)).toBe(8);
  });

  // Seven days of three meals share the height of a Letter page, the shorter of Letter and A4.
  it('makes the lines lower the more a day has to hold', () => {
    expect(buildWeekplanPrintHtml(weekplan())).toContain('min-height: 10.00mm');
    expect(buildWeekplanPrintHtml(weekplan({days: [day(['A', 'B', 'C', 'D'])]}))).toContain('min-height: 7.50mm');
  });

  // Recipe titles are user content, and they are pasted straight into markup.
  it('escapes markup in a recipe title and its note', () => {
    const html = buildWeekplanPrintHtml(weekplan({
      days: [{weekday: 'Monday', date: '31 August', meals: [{title: '<script>alert("x")</script>', note: '<b>'}]}],
    }));
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('keeps ampersands readable', () => {
    const html = buildWeekplanPrintHtml(weekplan({days: [day(['Fish & chips'])]}));
    expect(html).toContain('Fish &amp; chips');
  });

  it('avoids splitting a day across pages', () => {
    expect(buildWeekplanPrintHtml(weekplan())).toContain('page-break-inside: avoid');
  });

  it('handles a week with no days at all', () => {
    const html = buildWeekplanPrintHtml(weekplan({days: []}));
    expect(html).toContain('<body>');
    expect(html).not.toContain('class="day"');
  });
});
