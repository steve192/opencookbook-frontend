import {escapeHtml, PrintHeading, toPrintDocument} from './htmlDocument';

/** One meal as it appears on the printed sheet. */
export interface PrintableMeal {
  title: string;
  /** Small print beside the title, such as which day's leftovers it is. */
  note?: string;
}

/** One day as it appears on the printed sheet. */
export interface PrintableWeekplanDay {
  weekday: string;
  date: string;
  meals: PrintableMeal[];
}

export interface PrintableWeekplan {
  heading: PrintHeading;
  days: PrintableWeekplanDay[];
}

/** Every day gets at least this many lines, so a meal can be written in by hand where none is planned. */
const MIN_LINES_PER_DAY = 3;

/** The height a day's lines share. Seven days then fit a US Letter page too, which is shorter than A4. */
const DAY_LINES_HEIGHT_MM = 30;

const renderMeal = (meal: PrintableMeal | undefined): string => {
  if (!meal) {
    return '<li></li>';
  }
  const note = meal.note ? ` <span class="note">${escapeHtml(meal.note)}</span>` : '';
  return `<li>${escapeHtml(meal.title)}${note}</li>`;
};

const renderDay = (day: PrintableWeekplanDay, lines: number): string => `<section class="day">
  <div class="day-label">
    <div class="weekday">${escapeHtml(day.weekday)}</div>
    <div class="date">${escapeHtml(day.date)}</div>
  </div>
  <ul>${Array.from({length: lines}, (_, index) => renderMeal(day.meals[index])).join('')}</ul>
</section>`;

/**
 * Builds a self contained A4 sheet for one week, on a single page.
 *
 * Kept free of any print API so the document can be asserted on directly, and
 * used unchanged on every platform so a printed week looks the same everywhere.
 * Black on white, to survive a home printer and stay readable pinned to a fridge.
 *
 * @param {PrintableWeekplan} weekplan what to put on the sheet
 * @return {string} a complete html document
 */
export const buildWeekplanPrintHtml = (weekplan: PrintableWeekplan): string => {
  // All days get as many lines as the fullest one, and the lines shrink to keep the week on one page.
  const lines = Math.max(MIN_LINES_PER_DAY, ...weekplan.days.map((day) => day.meals.length));
  const lineHeight = (DAY_LINES_HEIGHT_MM / lines).toFixed(2);
  return toPrintDocument(weekplan.heading, `
  .day {
    display: grid;
    grid-template-columns: 32mm 1fr;
    column-gap: 4mm;
    border-bottom: 0.75pt solid #888;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .day:last-child { border-bottom: none; }
  .day-label { padding-top: 1.3mm; }
  .weekday { font-size: 12pt; font-weight: bold; line-height: 1.3; }
  .date { font-size: 9.5pt; color: #555; }
  ul { list-style: none; margin: 0; padding: 0; }
  li {
    min-height: ${lineHeight}mm;
    padding: 1.3mm 0 0.9mm;
    border-bottom: 0.5pt dotted #aaa;
    font-size: 11pt;
    line-height: 1.3;
  }
  li:last-child { border-bottom: none; }
  .note { margin-left: 1.5mm; font-size: 9pt; color: #666; }`,
  weekplan.days.map((day) => renderDay(day, lines)).join('\n'));
};
