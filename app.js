/*
 * =====================================================================
 *   BGHMC CENSUS DASHBOARD  -  USER MANUAL   (please read this first)
 * =====================================================================
 *
 * WHAT IS THIS FILE?
 *   app.js draws every page of the dashboard. It takes the numbers from the
 *   data files, does the math, and puts them on the screen as cards, charts
 *   and tables. Think of it as the cook: the data files are the ingredients,
 *   index.html is the empty plate, style.css is the decoration.
 *
 * THE FILES IN THE FOLDER
 *   index.html        the empty page. It only loads the other files (it picks the year's files).
 *   style.css         the looks: colors, sizes, spacing, fonts.
 *   data.js           the newest numbers straight from the update tool (tools/update_data.py).
 *                     Do not type in it. The dashboard reads the saved copy (data_2026.js...).
 *   er_services.js    ER numbers per department (urgency and sex) and how ER patients left.
 *                     Made by its own tool: tools/make_er_services.py (not by update_data.py).
 *                     Do not type in it.
 *   opd_services.js   OPD Services Rendered breakdown per service (patients, case, sex, disposition).
 *                     Made by tools/make_opd_services.py. Do not type in it.
 *   ip_discharge.js   an old record of the inpatient discharge table. The dashboard does not
 *                     read or load it any more, so it needs no year in its name. You can keep it.
 *   years.js          the list of years in the Year filter, newest first. Filled in
 *                     automatically by tools/save_year.py. Do not type in it.
 *   data_2026.js      the saved copy of one year's numbers (data_2027.js for 2027, and so
 *   er_services_2026.js   on). Each year has its own pair. They are never overwritten by
 *                     another year, so every year stays. Made by tools/save_year.py.
 *   app.js            THIS FILE: the words, the math and the page layouts.
 *   images/           the pictures and the small icons.
 *
 * WHAT YOU MAY CHANGE IN THIS FILE
 *   1. Words: titles, subtitles, labels, the sentences in the Highlights boxes.
 *   2. The hand-typed number block DISCHARGE_BY_YEAR (DAMA and Absconded, one entry per year).
 *   3. Colors, pictures, icons, and which services to hide.
 *   Anything else (the math, the charts), please ask first.
 *
 * HOW TO EDIT WITHOUT BREAKING IT
 *   - Save a copy of app.js before you start. If something goes wrong, put the copy back.
 *   - Change ONE thing, save, refresh the page, look. Then do the next one.
 *   - Words in quote marks ' '  or backticks ` `  are the words you see on screen.
 *   - Leave the quote marks, commas, brackets and  ${ ... }  exactly as they are.
 *     ${ ... } means "a live number goes here". Never type inside it.
 *   - Page went blank after your edit? Press F12, click "Console". The red
 *     message tells you the line number. It is almost always a missing quote,
 *     bracket or comma on that line.
 *   - Lines that start with two slashes, and big blocks like this one, are notes
 *     for people. The computer ignores them, so you can't hurt anything there.
 *
 * ---------------------------------------------------------------------
 * EVERY MONTH  (adding the new month, for example October, November, December)
 *   1. Fill in the new month in the Excel workbooks (inpatient, OPD and ER).
 *   2. Run the update tool (tools/update_data.py). It rewrites data.js with the new month.
 *      Then run  python tools/make_er_services.py "<the ER workbook>"  to rewrite
 *      er_services.js with the new ER month.
 *   3. SAVE THE YEAR:  python tools/save_year.py
 *      It copies the new files into that year's saved pair (data_2026.js and
 *      er_services_2026.js) and makes sure the year is in the Year filter.
 *      Other years are not touched.
 *   4. In THIS file, type the new month's DAMA and Absconded numbers in the hand-typed
 *      block DISCHARGE_BY_YEAR (steps are written above it). ER_DISPOSITION_FILE is only a
 *      backup now, you can ignore it as long as er_services.js has the new month.
 *   5. Read the Highlights sentences marked "typed by hand". They do not change
 *      by themselves, so make sure they are still true.
 *   6. Upload the changed files to GitHub (the data_20xx.js files, years.js and app.js).
 *      Wait 1 to 3 minutes for the site to update, then refresh with Ctrl+Shift+R.
 *   7. Check: compare a few totals on the dashboard with the yearly sheet in Excel.

 * EVERY NEW YEAR  (for example 2027)   -   the old year stays, nothing is deleted
 *   The Year filter at the top works like the Month and Department filters. Every year
 *   you have saved is in it, and choosing one shows that year.
 *   1. Run the tools with the NEW year's workbooks (same as every month, steps 1 and 2).
 *   2. Run  python tools/save_year.py . It sees the year inside the data, saves it as
 *      data_2027.js and er_services_2027.js, and adds 2027 to the Year filter.
 *      2026 stays exactly as it was.
 *   3. In THIS file, find DISCHARGE_BY_YEAR. Copy the whole 2026 entry, change 2026 to 2027,
 *      set every number to 0, and type each month in as it comes. (Until you do, the dashboard
 *      shows a yellow "Please update" note on the pages that use these numbers.)
 *   4. Upload everything, including the new data_2027.js and er_services_2027.js.
 *   Everything that says the year (like "All months, 2026") fills in by itself.
 * ---------------------------------------------------------------------
 */

/* 1. SETTINGS  -  colors, pictures, icons, and the hand-typed numbers */

// If the chosen year has no data files yet, show a clear message (and keep the Year filter
// working) instead of a blank page. This only happens when a year is in js/years.js but its
// data_20xx.js file is missing.
if (!window.BGHMC_DATA) {
  (function () {
    var years = window.BGHMC_YEARS || [];
    var wanted = Number(new URLSearchParams(location.search).get('year'));
    var year = years.indexOf(wanted) >= 0 ? wanted : years[0];
    var picker = document.getElementById('year');
    picker.innerHTML = years
      .map(function (y) { return '<option value="' + y + '"' + (y === year ? ' selected' : '') + '>' + y + '</option>'; })
      .join('');
    picker.addEventListener('change', function (event) {
      location.href = location.pathname + '?year=' + event.target.value + location.hash;
    });
    document.getElementById('content').innerHTML =
      '<div class="note"><b>No data for ' + year + ' yet</b></div>';
  })();
  throw new Error('No data files for the chosen year. This is expected: see the message on the page.');
}

const data = window.BGHMC_DATA;
const MONTHS = data.months; // ["January", "February", ...]
const SHORT_MONTHS = MONTHS.map((month) => month.slice(0, 3)); // ["Jan", "Feb", ...]
const HOSPITAL = 'ALL DEPARTMENTS'; // the hospital-wide total row
const TOTAL_BEDS = 600;

/*
 * COLORS used in the charts and cards.
 * To change one: replace the code in quotes, for example '#2fb36b', with another
 * color code (search "color picker" on Google to find the code you like).
 * The colors of the page itself (background, borders) are in style.css, at the top.
 */
const COLOR = {
  green: '#2fb36b',
  darkGreen: '#178a48',
  lightGreen: '#8fd96b',
  yellow: '#f2b705',
  red: '#e5484d',
  blue: '#2a78d6',
  grey: '#c9d6cd',
};

/*
 * PICTURES: the big picture on the right side at the top of each page.
 * To use a different picture:
 *   1. Put the new picture file inside the "images" folder.
 *   2. Come back here and change the file name on that page's line.
 *      Example: overview: 'images/hospital.png'  ->  overview: 'images/mynewpic.png'
 * .svg, .png and .jpg all work. Keep the name exactly the same, including capital letters.
 */
const PICTURES = {
  overview: 'images/hospital.png',
  census: 'images/ward.png',
  profile: 'images/ward.png',
  occupancy: 'images/ward.png',
  turnover: 'images/ward.png',
  mortality: 'images/monitor.jpg',
  infections: 'images/germs.jpeg',
  outcomes: 'images/ward.png',
  deliveries: 'images/nursery.jpg',
  inpatientCauses: 'images/research.jpg',
  inpatientOrigin: 'images/map.svg',
  opdCensus: 'images/clinic.jpg',
  opdPatients: 'images/clinic.jpg',
  opdOrigin: 'images/map.svg',
  erCensus: 'images/er.jpg',
  erFlow: 'images/er.jpg',
  erCauses: 'images/er.jpg',
  erOrigin: 'images/map.svg',
};

/*
 * ICONS: the small pictures on the cards and in the menu (bed, stethoscope...).
 * To use a different icon:
 *   1. Put the new icon file inside the folder images/icons.
 *   2. Change the file name after the icon's name below.
 * The words in the comments on the right just tell you where each icon is used.
 */
const ICONS = {
  bed: 'images/icons/bed.svg', // in-patients, wards, beds
  stethoscope: 'images/icons/stethoscope.svg', // OPD
  ambulance: 'images/icons/ambulance.svg', // ER
  heart: 'images/icons/heart.svg', // deaths
  germ: 'images/icons/germ.svg', // infections
  baby: 'images/icons/baby.svg', // deliveries, babies
  clock: 'images/icons/clock.svg', // length of stay, waiting time
  people: 'images/icons/people.svg', // patients
  male: 'images/icons/male.svg', // male patients
  female: 'images/icons/female.svg', // female patients
  pin: 'images/icons/pin.svg', // patient origin
  hospital: 'images/icons/hospital.svg', // discharges, "A typical day"
  book: 'images/icons/book.svg', // leading causes
  chart: 'images/icons/chart.svg', // visits per patient
  bulb: 'images/icons/bulb.svg', // "Highlights" boxes
};

// Makes the numbers in the tables sit in the center (the first column, the names,
// stays on the left). Also makes the Average Daily Census cards smaller so they fit in one row.
// You can ignore this part.
const extraStyle = document.createElement('style');
extraStyle.textContent = `
  .table-wrap th, .table-wrap td { text-align: center !important; }
  .table-wrap th:first-child, .table-wrap td:first-child { text-align: left !important; }

  /* Average Daily / Total Monthly Census: smaller cards so they stay on one line */
  .day-grid { grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 8px; }
  .day-grid .icon-bubble { width: 62px; height: 62px; margin-bottom: 6px; border-radius: 18px; }
  .day-grid .icon-bubble .icon { width: 40px; height: 40px; }
  .day-grid .number-card strong { font-size: 26px; }
  .day-grid .number-card span { font-size: 13px; }
`;
document.head.appendChild(extraStyle);

// HIDE A SERVICE: services listed here will not show up anywhere on the dashboard,
// even if they are in the data. To hide another one, add its name inside the
// brackets in quotes, with a comma. Capital letters don't matter, and part of
// the name is enough. Example: ['radiology', 'speech', 'dental']
const HIDDEN_SERVICES = ['radiology', 'speech', 'prosthetic', 'tb dots'];
const isShown = (name) => !HIDDEN_SERVICES.some((h) => name.toLowerCase().includes(h));

// ---------------------------------------------------------------------
// YEARS: the dashboard can hold several years (2026, 2027 ...) side by side.
// The list of years lives in js/years.js, newest first. The Year dropdown uses it.
const YEARS = window.BGHMC_YEARS && window.BGHMC_YEARS.length ? window.BGHMC_YEARS : [data.year];

// Yellow reminder when the DAMA / Absconded numbers for the year on screen are not typed yet.
function handTypedNote() {
  if (DISCHARGE_BY_YEAR[data.year]) return '';
  return `<div class="note"><b>Please update:</b> the DAMA and Absconded numbers for ${data.year} have not been typed yet (see DISCHARGE_BY_YEAR in app.js). Until then, Absconded shows a dash.</div>`;
}

// Red-ish reminder when the data files on screen are not the year the page asked for.
function yearCheckNote() {
  if (!window.BGHMC_YEARS || !window.BGHMC_YEARS.length) return '';
  const wanted = Number(new URLSearchParams(location.search).get('year'));
  const expected = window.BGHMC_YEARS.map(Number).includes(wanted) ? wanted : Number(window.BGHMC_YEARS[0]);
  if (Number(data.year) === expected) return '';
  return `<div class="note"><b>Check the data files:</b> this page expects ${expected}, but the data files that loaded are for ${data.year}. Copy the right files into the js folder (see the manual at the top of app.js).</div>`;
}

// ---------------------------------------------------------------------
// HAND-TYPED NUMBERS #1:  DAMA and ABSCONDED  (inpatient)
// These two are not in the data files, so we type them here.
// Where they come from: the inpatient workbook, in each month's sheet
// (JAN, FEB, MAR...), the table "Result of Treatment/Condition on Discharge".
//
// How to read it: one line per department. Each list holds 12 numbers,
// one for each month. The first number is January, the last is December.
//
//   dama: [ Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sep, Oct, Nov, Dec ]
//
// TO ADD A NEW MONTH (example: November, the 11th number):
//   1. Open that month's sheet in the inpatient workbook.
//   2. For each department, add up the three "Dama" columns
//      (under Recovered, Improved and Unimproved). That is the DAMA number.
//   3. For each department, add up the three "Abs" columns. That is the Absconded number.
//   4. In this block, replace the 0 in the November spot of that department's line.
//   5. Do the same for the 'ALL' line, using the row "Subtotal, with well baby".
//   6. Check: add up a line's 12 numbers. It should match the yearly sheet.
//
// Keep the department names spelled the way the dashboard shows them.
// These numbers were checked month by month against ip_discharge.js and match exactly.
// ---------------------------------------------------------------------
// One entry per year. To add a new year, copy the 2026 entry below, change 2026 to the new
// year, and set every number to 0. Then type each month in as it comes.
const DISCHARGE_BY_YEAR = {
  2026: {
  'Medicine': { dama: [42, 67, 60, 51, 69, 44, 50, 53, 65, 81, 0, 0], absconded: [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0] },
  'Neuroscience': { dama: [19, 11, 12, 12, 14, 17, 7, 11, 18, 11, 0, 0], absconded: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Obstetrics': { dama: [13, 15, 21, 18, 22, 11, 15, 17, 13, 17, 0, 0], absconded: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Gynecology': { dama: [4, 4, 2, 2, 4, 2, 0, 2, 4, 3, 0, 0], absconded: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Pediatrics/Nursery': { dama: [14, 13, 7, 8, 15, 7, 11, 11, 15, 8, 0, 0], absconded: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Well Babies': { dama: [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0], absconded: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Surgery': { dama: [6, 7, 13, 9, 16, 9, 17, 7, 11, 6, 0, 0], absconded: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0] },
  'Orthopedics': { dama: [1, 2, 1, 3, 7, 4, 5, 4, 2, 3, 0, 0], absconded: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'ENT': { dama: [0, 0, 0, 2, 1, 0, 0, 1, 0, 1, 0, 0], absconded: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Ophthalmology': { dama: [0, 0, 1, 0, 2, 0, 1, 0, 0, 1, 0, 0], absconded: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  'Psychiatry': { dama: [3, 4, 8, 2, 2, 6, 6, 2, 2, 4, 0, 0], absconded: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0] },
  'ALL': { dama: [102, 123, 127, 107, 152, 100, 112, 108, 130, 135, 0, 0], absconded: [1, 1, 3, 1, 2, 0, 0, 0, 0, 1, 0, 0] },
  },
};

// The numbers for the year on screen (empty when that year has not been typed yet).
const DISCHARGE_FILE = DISCHARGE_BY_YEAR[data.year] || {};

// ---------------------------------------------------------------------
// BACKUP NUMBERS:  ER DISPOSITION  (how ER patients left the ER)
// The dashboard now reads these from er_services.js (made by tools/make_er_services.py).
// This typed list is only used if er_services.js has no "disposition" part (an old copy).
// Where they come from: the ER workbook, in each month's sheet (JAN, FEB...),
// the GRAND TOTAL row of the "Disposition" columns.
//
// How to read it: one line per column of the workbook (ABSC, ADMIT, DAMA...).
// Each list holds 12 numbers: January first, December last.
//
//   Admit: [ Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sep, Oct, Nov, Dec ]
//
// TO ADD A NEW MONTH (example: October, the 10th number):
//   1. Open that month's sheet in the ER workbook and find the GRAND TOTAL row.
//   2. Copy each Disposition number into the October spot of the matching line below.
//   3. Check: the 12 lines for one month should add up to the month's total ER patients.
//
// The names (Absc, Admit, Died...) must stay exactly as they are.
// ---------------------------------------------------------------------
const ER_DISPOSITION_FILE = {
  Absc: [57, 47, 35, 55, 63, 60, 46, 31, 61, 0, 0, 0],
  Admit: [2431, 2261, 2314, 2130, 2299, 2268, 2346, 2196, 2279, 0, 0, 0],
  Dama: [20, 24, 29, 24, 15, 6, 13, 10, 18, 0, 0, 0],
  Died: [50, 47, 52, 32, 37, 45, 47, 35, 53, 0, 0, 0],
  OWC: [211, 243, 162, 162, 143, 152, 145, 90, 202, 0, 0, 0],
  RefAd: [326, 316, 354, 310, 305, 281, 297, 276, 304, 0, 0, 0],
  Refer: [1, 1, 1, 0, 4, 0, 0, 1, 0, 0, 0, 0],
  RTAM: [59, 78, 76, 52, 45, 55, 46, 27, 56, 0, 0, 0],
  Trans: [2, 0, 5, 5, 1, 4, 2, 3, 6, 0, 0, 0],
  Trash: [7532, 7101, 7223, 6989, 7512, 6866, 7630, 6301, 7362, 0, 0, 0],
  TTOF: [6, 9, 7, 13, 10, 7, 6, 13, 23, 0, 0, 0],
  Unknown: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

// What the dashboard really uses: the ER disposition numbers from er_services.js when they
// are there, otherwise the typed backup above.
const ER_DISPOSITION =
  (window.BGHMC_ER && window.BGHMC_ER.disposition) || (String(data.year) === '2026' ? ER_DISPOSITION_FILE : {});

// WHAT THE FILTERS ARE SET TO RIGHT NOW. The dashboard changes these by itself
// when someone picks a month or a department. Please don't change them.
// For date: 'ytd' (year to date) or a month number (0 = January)
let selectedPeriod = 'ytd'; // 'ytd' (all months) or a month number 0-11
let selectedDepartment = 'all'; // 'all' or a department / service name

/*
 * 2. SMALL HELPERS
 * Little tools the rest of the code uses again and again: showing numbers with
 * commas, showing percentages, adding up lists. Leave these alone, with one
 * exception: formatPercent decides how many decimals every percentage shows.
 */

// 1234.5 -> "1,235"   (decimals)
function formatNumber(value, decimals = 0) {
  if (value == null || !isFinite(value)) return '–';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

// PERCENTAGES: every rate and percentage on the dashboard goes through here.
// To show 1 decimal instead of 2, change the 2 in  formatNumber(value * 100, 2)  to a 1.
// All rates and percentages are shown to two decimal places: 0.0469 -> "4.69%".
// (Counts, averages and days stay whole numbers.) Very small values above 0 show as "<0.01%".
function formatPercent(value) {
  if (value == null || !isFinite(value)) return '–';
  if (value > 0 && value * 100 < 0.005) return '<0.01%';
  return formatNumber(value * 100, 2) + '%';
}

// ['A'] -> "A"; ['A', 'B'] -> "A and B"; ['A', 'B', 'C'] -> "A, B, and C"
function joinList(items) {
  if (items.length <= 2) return items.join(' and ');
  return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
}

// 5 -> "five" (up to ten); larger numbers stay as digits
function numberWord(n) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  return Number.isInteger(n) && n >= 0 && n <= 10 ? words[n] : formatNumber(n);
}

// Adds up a list, treating missing values as 0
function sum(list) {
  return list.reduce((total, value) => total + (value || 0), 0);
}

// Adds up one monthly series over the chosen months
function sumMonths(series, months) {
  return sum(months.map((month) => series[month]));
}

// Months (0-11) that have data for each part of the hospital
const MONTHS_WITH_DATA = {
  inpatient: monthsWhere((m) => data.ip[HOSPITAL].discharges[m] > 0),
  census: monthsWhere((m) => data.ip[HOSPITAL].avg_daily_census[m] > 0), // bed occupancy data
  OPD: monthsWhere((m) => data.sum.OPD.patients[m] > 0),
  ER: monthsWhere((m) => data.sum.ER.patients[m] > 0),
};

function monthsWhere(test) {
  return [...Array(12).keys()].filter(test);
}

// The months to show for one part of the hospital, given the selected period
function chosenMonths(part) {
  const available = MONTHS_WITH_DATA[part];
  if (selectedPeriod === 'ytd') return available;
  return available.includes(selectedPeriod) ? [selectedPeriod] : [];
}

// [0, 1, 2] -> "Jan–Mar 2026"
function periodLabel(months) {
  if (months.length === 0) return 'no data';
  if (months.length === 1) return MONTHS[months[0]] + ' ' + data.year;
  return SHORT_MONTHS[months[0]] + '–' + SHORT_MONTHS[months[months.length - 1]] + ' ' + data.year;
}

// In-patient departments, without the hospital total and without Well Babies (who have no beds)
const DEPARTMENTS = Object.keys(data.ip).filter((d) => d !== HOSPITAL && d !== 'Well Babies');

// Filter for Department
function focusDepartment() {
  return selectedDepartment === 'all' ? HOSPITAL : selectedDepartment;
}

// "All departments" or the chosen department (command for choosing which dept.)
function focusLabel() {
  return selectedDepartment === 'all' ? 'All departments' : selectedDepartment;
}

// Starts a sentence with "In Medicine, " when a department is chosen;
// otherwise just capitalises the sentence
function inFocus(text) {
  if (selectedDepartment !== 'all') return `In <b>${selectedDepartment}</b>, ` + text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Marks the chosen department in charts and tables
function mark(name) {
  return name === selectedDepartment ? `<b>▶ ${name}</b>` : name;
}

// Patient-level summaries from the raw sheets
const RAW = data.raw || null;

// The chosen months that have coded diagnosis in a raw sheet ('ip', 'opd' or 'er')
function codedMonths(part, months) {
  return months.filter((m) => RAW[part].coded[m] > 0);
}

// Months (0-11) that have patient-level (raw sheet) data: part is 'OPD' or 'ER'
function monthsWithRaw(part) {
  const series = part === 'OPD' ? RAW.opd.counted : RAW.er.records;
  return monthsWhere((m) => series[m] > 0);
}

// [0..8] -> "January to September" (separator ' to ' or '–')
function monthsRange(months, separator = ' to ') {
  if (!months.length) return 'no data';
  if (months.length === 1) return MONTHS[months[0]];
  return MONTHS[months[0]] + separator + MONTHS[months[months.length - 1]];
}

// The n largest items of a { name: [12 monthly counts] } list over some months
function topItems(byMonth, months, n = 10) {
  return Object.entries(byMonth || {})
    .map(([name, series]) => ({ name, count: sumMonths(series, months) }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

/*
 * 3. SUMMARIES
 * This is where the math is: occupancy, death rate, bed turnover, infection rate,
 * admissions, patient origin. The pages below use these results.
 * Please don't change this part unless you are sure of the formula.
 */

// Totals and rates for one in-patient department (or HOSPITAL) over some months
function inpatientSummary(department, months) {
  const d = data.ip[department];
  const discharges = sumMonths(d.discharges, months);
  const deaths = sumMonths(d.deaths, months);

  // Bed occupancy only uses months whose daily census has been encoded
  const censusMonths = months.filter((m) => d.avg_daily_census[m] > 0);
  const patientDays = sum(censusMonths.map((m) => d.avg_daily_census[m] * d.days_in_month[m]));
  const bedDays = sum(censusMonths.map((m) => d.allocated_beds[m] * d.days_in_month[m]));
  const days = sumMonths(d.days_in_month, censusMonths);

  // Average stay and infection rate are weighted by each month's discharges
  const stayDays = sum(months.map((m) => (d.alos_days[m] || 0) * d.discharges[m]));
  const infections = sum(months.map((m) => (d.hai_rate[m] || 0) * d.discharges[m]));
  const hasInfectionData = months.some((m) => d.hai_rate[m] != null);

  return {
    beds: d.allocated_beds[0],
    discharges,
    deaths,
    male: sumMonths(d.male, months),
    female: sumMonths(d.female, months),
    recovered: sumMonths(d.recovered, months),
    improved: sumMonths(d.improved, months),
    unimproved: sumMonths(d.unimproved, months),
    leftAgainstAdvice: sumMonths(d.dama, months),
    patientsPerDay: days ? patientDays / days : null,
    occupancy: bedDays ? patientDays / bedDays : null,
    averageStay: discharges ? stayDays / discharges : null,
    deathRate: discharges ? deaths / discharges : null,
    infections: hasInfectionData ? infections : null,
    infectionRate: hasInfectionData && discharges ? infections / discharges : null,
  };
}

// Bed turnover for one department (or HOSPITAL = all departments with beds) over some months.
//   perBedPerMonth: patients discharged per bed per month (bed turnover rate)
//   interval: days a bed stays empty between two patients (negative = the next patient
//             arrives before the bed is free, so patients share or wait)
function turnoverSummary(department, months) {
  const wards = department === HOSPITAL ? DEPARTMENTS : [department];
  const beds = sum(wards.map((d) => data.ip[d].allocated_beds[0]));
  const discharges = sum(wards.map((d) => sumMonths(data.ip[d].discharges, months)));
  const stayDays = sum(
    wards.map((d) =>
      sum(months.map((m) => (data.ip[d].alos_days[m] || 0) * (data.ip[d].discharges[m] || 0)))
    )
  );
  // The empty-bed interval needs the daily census, so it uses only months with census data
  const censusMonths = months.filter((m) => data.ip[HOSPITAL].avg_daily_census[m] > 0);
  const patientDays = sum(
    wards.map((d) =>
      sum(censusMonths.map((m) => data.ip[d].avg_daily_census[m] * data.ip[d].days_in_month[m]))
    )
  );
  const bedDays = beds * sumMonths(data.ip[HOSPITAL].days_in_month, censusMonths);
  const censusDischarges = sum(wards.map((d) => sumMonths(data.ip[d].discharges, censusMonths)));
  return {
    beds,
    discharges,
    perBedPerMonth: months.length ? discharges / beds / months.length : null,
    averageStay: discharges ? stayDays / discharges : null,
    interval: censusDischarges ? (bedDays - patientDays) / censusDischarges : null,
    occupancy: bedDays ? patientDays / bedDays : null,
  };
}

// OPD or ER totals over some months, with patients per service
function visitSummary(setting, months) {
  const s = data.sum[setting];
  const byService = Object.entries(data.svc[setting])
    .filter(([service]) => isShown(service))
    .map(([service, series]) => ({
      name: service,
      patients: sumMonths(series, months),
    })); // workbook order
  const patients = sumMonths(s.patients, months);
  const admissions = sumMonths(s.admissions, months);
  const days = sumMonths(s.days, months);
  return {
    patients,
    admissions,
    days,
    perDay: patients / days,
    admittedShare: admissions / patients,
    byService,
  };
}

// Patient Origin: by area (Baguio, Benguet, ...), by province and by region
function originSummary(setting, months) {
  const byArea = {
    'Baguio City': 0,
    Benguet: 0,
    'Rest of the Cordillera': 0,
    'Outside the Cordillera': 0,
  };
  const byRegion = {};
  const byProvince = [];
  for (const [province, series] of Object.entries(data.org[setting])) {
    const patients = sumMonths(series, months);
    if (patients === 0 || province === 'Unknown') continue;
    const area = data.area[province];
    const group =
      area === 'Baguio City'
        ? 'Baguio City'
        : area === 'Benguet'
          ? 'Benguet'
          : area === 'Other CAR'
            ? 'Rest of the Cordillera'
            : 'Outside the Cordillera';
    byArea[group] += patients;
    byRegion[data.region[province]] = (byRegion[data.region[province]] || 0) + patients;
    byProvince.push({ name: province, patients });
  }
  byProvince.sort((a, b) => b.patients - a.patients);
  return { byArea, byRegion, byProvince, total: sum(Object.values(byArea)) };
}

// Deliveries by type over some months
function deliverySummary(months) {
  const byType = Object.entries(data.ob).map(([type, series]) => ({
    name: type,
    count: sumMonths(series, months),
  }));
  const total = sum(byType.map((row) => row.count));
  const count = (name) => byType.find((row) => row.name.startsWith(name)).count;
  return { byType, total, normal: count('Normal'), caesarean: count('Caesarean') };
}

/*
 * 4. BUILDING BLOCKS
 * The reusable pieces the pages are made of: banner, Highlights box, number card,
 * tables, bar chart, line chart, picture grid. You don't need to edit these to
 * change words or numbers.
 * Two things people ask about:
 *   - Chart too tall or too short? Change  height = 185  in lineChart and columnChart.
 *   - Want a different label under a chart? It is set on the page that draws it (part 5).
 */

// If a picture is missing, tries the same file name as .png, then .jpg, then .jpeg.
// So a picture can be replaced by pasting a PNG or JPG just make sure it has the same name.
function tryOtherFormat(img) {
  const formats = ['.svg', '.png', '.jpg', '.jpeg'];
  const src = img.getAttribute('src');
  const dot = src.lastIndexOf('.');
  const next = formats[formats.indexOf(src.slice(dot).toLowerCase()) + 1];
  if (next) img.src = src.slice(0, dot) + next;
}

function icon(name) {
  return `<img class="icon" src="${ICONS[name]}" onerror="tryOtherFormat(this)" alt="">`;
}

// Illustrated banner at the top of a page. image = a page name from PICTURES
function banner(image, section, title, subtitle) {
  return `
    <div class="banner">
      <div class="banner-text">
        <span class="section-tag">${section}</span>
        <h2>${title}</h2>
        <p>${subtitle}</p>
      </div>
      <img class="banner-picture" src="${PICTURES[image]}" onerror="tryOtherFormat(this)" alt="">
    </div>`;
}

// Box with the page's highlights (empty points are left out)
function keyPoints(sentences) {
  const items = sentences.filter(Boolean);
  // A single highlight is shown centered, without a bullet
  if (items.length === 1) {
    return `
    <div class="card simple-words">
      <h3>${icon('bulb')} Highlights</h3>
      <p style="margin:12px 0 4px;text-align:center;font-size:16px">${items[0]}</p>
    </div>`;
  }
  return `
    <div class="card simple-words">
      <h3>${icon('bulb')} Highlights</h3>
      <ul>${items.map((s) => `<li>${s}</li>`).join('')}</ul>
    </div>`;
}

// One headline number with an icon. tone: 'green', 'yellow' or 'red'
function numberCard(iconName, value, label, tone = 'green') {
  return `
    <div class="number-card">
      <span class="icon-bubble ${tone}">${icon(iconName)}</span>
      <strong>${value}</strong>
      <span>${label}</span>
    </div>`;
}

function numberCards(cards) {
  return `<div class="number-cards">${cards.join('')}</div>`;
}

function card(iconName, title, subtitle, content, wide = false) {
  return `
    <div class="card ${wide ? 'wide' : ''}">
      <h3>${icon(iconName)} ${title}</h3>
      <p class="subtitle">${subtitle}</p>
      ${content}
    </div>`;
}

// Cards side by side
function row(...cards) {
  return `<div class="row">${cards.join('')}</div>`;
}

// Horizontal bar chart. rows: [{ name, value, color, label (optional text instead of the value) }]. line100 draws a dashed line at 100.
// wideLabels leaves more room for long names (diagnosis)
function barChart(rows, { suffix = '', decimals = 0, line100 = false, wideLabels = false } = {}) {
  const largest = Math.max(...rows.map((r) => r.value), line100 ? 108 : 0);
  const bars = rows
    .map((r) => {
      const width = (r.value / largest) * 100;
      const line = line100 ? `<b class="line-100" style="left:${(100 / largest) * 100}%"></b>` : '';
      return `
        <div class="bar-row">
          <span>${r.name}</span>
          <div class="bar-track">${line}<i style="width:${width}%;background:${r.color || COLOR.green}"></i></div>
          <span class="bar-value">${r.label || formatNumber(r.value, decimals) + suffix}</span>
        </div>`;
    })
    .join('');
  const note = line100 ? '<p class="subtitle">Dashed red line = 100% bed occupancy (all available beds occupied)</p>' : '';
  return `<div class="bar-chart ${wideLabels ? 'wide-labels' : ''}">${bars}</div>${note}`;
}

// Monthly line chart. values: one number per month in `months`.
// label = what the line shows (legend), unit = y-axis title
function lineChart(
  months,
  values,
  { color = COLOR.green, suffix = '', decimals = 0, line100 = false, label = '', unit = '' } = {}
) {
  const width = 480,
    height = 185, // chart height: lower = shorter chart (was 250)
    left = 58,
    right = 15,
    top = 15,
    bottom = 48;
  const largest = Math.max(...values.filter((v) => isFinite(v)), line100 ? 100 : 0) || 1; // 1 if all zero
  const step = roundStep((largest * 1.1) / 4); // gap between grid lines
  const highest = step * 4;
  const x = (i) => left + (i * (width - left - right)) / Math.max(1, months.length - 1);
  const y = (v) => top + (1 - v / highest) * (height - top - bottom);

  // Four horizontal grid lines with labels
  let svg = '';
  for (let i = 0; i <= 4; i++) {
    const value = step * i;
    svg += `<line x1="${left}" x2="${width - right}" y1="${y(value)}" y2="${y(value)}" class="grid"/>`;
    svg += `<text x="${left - 6}" y="${y(value) + 4}" text-anchor="end">${formatNumber(value, suffix && step % 1 ? 1 : 0)}${suffix}</text>`;
  }
  if (line100) {
    svg += `<line x1="${left}" x2="${width - right}" y1="${y(100)}" y2="${y(100)}" class="line-100"/>`;
  }
  // Month names along the bottom
  months.forEach((month, i) => {
    svg += `<text x="${x(i)}" y="${height - bottom + 16}" text-anchor="middle">${SHORT_MONTHS[month]}</text>`;
  });
  // Axis titles
  if (unit) {
    svg += `<text transform="rotate(-90)" x="${-(top + height - bottom) / 2}" y="13" text-anchor="middle" font-weight="700">${unit}</text>`;
  }
  svg += `<text x="${(left + width - right) / 2}" y="${height - 6}" text-anchor="middle" font-weight="700">Month, ${data.year}</text>`;
  // The line, a shaded area under it, and a dot per month (hover a dot to see its value)
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  svg += `<polygon points="${x(0)},${y(0)} ${points} ${x(values.length - 1)},${y(0)}" fill="${color}" opacity="0.12" style="pointer-events:none"/>`;
  svg += `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" style="pointer-events:none"/>`;
  // Dots are drawn last (on top). The wide transparent stroke makes them easier to hover.
  values.forEach((v, i) => {
    const tip = `${MONTHS[months[i]]}: ${formatNumber(v, decimals)}${suffix}`;
    svg += `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${color}" stroke="transparent" stroke-width="12"
      data-tip="${tip}" style="pointer-events:all;cursor:pointer"/>`;
  });
  // Legend under the chart
  const legend = `<div class="legend">
      <span><i style="background:${color}"></i>${label || 'Monthly figure'}</span>
      ${line100 ? `<span><i style="background:${COLOR.red}"></i>100% bed occupancy (all available beds occupied)</span>` : ''}
    </div>
    <p class="subtitle">Hover over a data point to view the exact value.</p>`;
  return `<svg class="line-chart" viewBox="0 0 ${width} ${height}">${svg}</svg>${legend}`;
}

// Vertical bar chart. labels and values: one per bar. every: label every nth bar
// xLabel / yLabel: axis titles. legend: text shown under the chart.
function columnChart(
  labels,
  values,
  { color = COLOR.green, every = 1, xLabel = '', yLabel = '', legend = '' } = {}
) {
  const width = 480,
    height = 185, // chart height: lower = shorter chart (was 230)
    left = 58,
    top = 10,
    bottom = 48;
  const step = roundStep(((Math.max(...values) || 1) * 1.1) / 4);
  const highest = step * 4;
  const slot = (width - left - 5) / values.length;
  const y = (v) => top + (1 - v / highest) * (height - top - bottom);
  let svg = '';
  for (let i = 0; i <= 4; i++) {
    svg += `<line x1="${left}" x2="${width - 5}" y1="${y(step * i)}" y2="${y(step * i)}" class="grid"/>`;
    svg += `<text x="${left - 6}" y="${y(step * i) + 4}" text-anchor="end">${formatNumber(step * i)}</text>`;
  }
  values.forEach((v, i) => {
    const x = left + i * slot;
    svg += `<rect x="${x + slot * 0.15}" y="${y(v)}" width="${slot * 0.7}" height="${y(0) - y(v)}" rx="2" fill="${color}"
      data-tip="${labels[i]}: ${formatNumber(v)}" style="pointer-events:all;cursor:pointer"/>`;
    if (i % every === 0) {
      svg += `<text x="${x + slot / 2}" y="${height - bottom + 16}" text-anchor="middle">${labels[i]}</text>`;
    }
  });
  if (yLabel) {
    svg += `<text transform="rotate(-90)" x="${-(top + height - bottom) / 2}" y="13" text-anchor="middle" font-weight="700">${yLabel}</text>`;
  }
  if (xLabel) {
    svg += `<text x="${(left + width - 5) / 2}" y="${height - 6}" text-anchor="middle" font-weight="700">${xLabel}</text>`;
  }
  const key = legend
    ? `<div class="legend"><span><i style="background:${color}"></i>${legend}</span></div>
       <p class="subtitle">Hover over a bar to view the exact value.</p>`
    : '';
  return `<svg class="line-chart" viewBox="0 0 ${width} ${height}">${svg}</svg>${key}`;
}

// Age and sex pyramid. ageSex: { '<1': { male: [12 months], female: [12 months] }, ... }
function pyramid(ageSex, months) {
  const rows = Object.keys(ageSex)
    .reverse() // oldest at the top
    .map((group) => ({
      group,
      male: sumMonths(ageSex[group].male, months),
      female: sumMonths(ageSex[group].female, months),
    }));
  const total = sum(rows.map((r) => r.male + r.female));
  const largest = Math.max(...rows.map((r) => Math.max(r.male, r.female)));
  const bars = rows
    .map(
      (r) => `
      <div class="pyramid-row">
        <span>${formatPercent(r.male / total)}</span>
        <div class="pyramid-track left"><i style="width:${(r.male / largest) * 100}%;background:${COLOR.green}"></i></div>
        <b>${r.group}</b>
        <div class="pyramid-track"><i style="width:${(r.female / largest) * 100}%;background:${COLOR.yellow}"></i></div>
        <span>${formatPercent(r.female / total)}</span>
      </div>`
    )
    .join('');
  return `
    <div class="pyramid">
      <div class="pyramid-row pyramid-head"><span></span><span>Male</span><b>Age</b><span>Female</span><span></span></div>
      ${bars}
    </div>`;
}

function noRawMessage() {
  return `<div class="note">This page needs the raw (patient-level) sheets. Run tools/update_data.py with the folder of raw workbooks.</div>`;
}

// Rounds a gap up to a tidy number: 1, 2, 2.5 or 5 times 10, 100, 1,000...
function roundStep(value) {
  const power = 10 ** Math.floor(Math.log10(value));
  const tidy = [1, 2, 2.5, 5, 10].find((n) => n * power >= value);
  return tidy * power;
}

// Simple table. headers: ['Name', 'Value', ...]; rows: [['Medicine', '1,234'], ...]
function table(headers, rows) {
  const head = headers.map((h) => `<th>${h}</th>`).join('');
  const body = rows
    .map((r) => {
      const bold = String(r[0]).includes('▶') ? ' style="font-weight:800"' : '';
      return `<tr>${r.map((cell) => `<td${bold}>${cell}</td>`).join('')}</tr>`;
    })
    .join('');
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// Table cell with a small bar and its value. share = value ÷ the largest value (0 to 1)
function barCell(share, text, color = COLOR.green) {
  const width = Math.max(0, Math.min(1, share || 0)) * 100;
  return `<div style="display:flex;align-items:center;gap:8px;min-width:150px">
      <div style="flex:1;height:10px;background:#eef5f0;border-radius:5px;overflow:hidden">
        <div style="width:${width}%;height:100%;background:${color};border-radius:5px"></div>
      </div>
      <span style="min-width:58px;text-align:center">${text}</span>
    </div>`;
}

// "Out of 100" picture grid. groups: [{ name, count, color }]. shape: 'person', 'bed' or 'baby'
// (the shapes are defined once at the bottom of index.html)
function pictureGrid(
  title,
  subtitle,
  groups,
  { shape = 'person', perRow = 20, scaleTo100 = true } = {}
) {
  const counts = scaleTo100
    ? scaleToHundred(groups.map((g) => g.count))
    : groups.map((g) => g.count);
  let pictures = '';
  groups.forEach((g, i) => {
    for (let n = 0; n < counts[i]; n++) {
      pictures += `<svg viewBox="${SHAPE_SIZE[shape]}" style="color:${g.color}"><use href="#shape-${shape}"/></svg>`;
    }
  });
  const legend = groups
    .map((g, i) =>
      counts[i]
        ? `<span><i style="background:${g.color}"></i><b>${counts[i]}</b> ${g.name}</span>`
        : ''
    )
    .join('');
  return `
    <div class="card">
      <h3>${icon(shape === 'person' ? 'people' : shape)} ${title}</h3>
      <p class="subtitle">${subtitle}</p>
      <div class="picture-grid" style="--per-row:${perRow}">${pictures}</div>
      <div class="legend">${legend}</div>
    </div>`;
}

// Size of each picture-grid shape
const SHAPE_SIZE = { person: '0 0 20 24', bed: '0 0 24 18', baby: '0 0 20 22' };

// Turns counts into whole numbers that add up to exactly 100
function scaleToHundred(counts) {
  const total = sum(counts) || 1;
  const exact = counts.map((c) => (c / total) * 100);
  const rounded = exact.map(Math.floor);
  let missing = 100 - sum(rounded);
  exact
    .map((value, i) => ({ i, remainder: value - rounded[i] }))
    .sort((a, b) => b.remainder - a.remainder)
    .forEach(({ i }) => {
      if (missing > 0) {
        rounded[i]++;
        missing--;
      }
    });
  return rounded;
}

// Colour for an occupancy value: red above 100%, yellow 85-100%, green below
function occupancyColor(occupancy) {
  if (occupancy > 1) return COLOR.red;
  if (occupancy > 0.85) return COLOR.yellow;
  return COLOR.green;
}

function noDataMessage(part) {
  return `<div class="note">${part} data for ${MONTHS[selectedPeriod]} have not been encoded yet. Please select another month or "All months".</div>`;
}

// Whole days, or whole hours when under one day: 6.7 -> "7 days", -0.54 -> "-13 hours", 1 -> "1 hour"
function daysOrHours(days) {
  if (days == null) return '–';
  if (Math.abs(days) >= 1) {
    const whole = Math.round(days);
    return formatNumber(whole) + (Math.abs(whole) === 1 ? ' day' : ' days');
  }
  const hrs = Math.round(days * 24);
  return formatNumber(hrs) + (Math.abs(hrs) === 1 ? ' hour' : ' hours');
}

// Hours as whole hours and minutes: 1.92 -> "1 h 55 min"
function hoursMinutes(hours) {
  if (hours == null) return '–';
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/*
 * 5. PAGES  -  this is where most of the WORDS are
 * Each page is one block that starts with the word "function" and ends with a
 * `;  and a }. To find a page, press Ctrl+F and search for its title.
 *
 * Inside a page:
 *   banner(...)        the big title at the top. Order: picture, tag, TITLE, SUBTITLE.
 *   keyPoints([...])   the Highlights box. Each line in backticks is one bullet.
 *                      Edit only the plain words. Keep the backticks and the comma
 *                      at the end of the line, and leave anything inside ${ } alone.
 *                      <b>word</b> makes a word bold.
 *   numberCard(...)    one big number. Order: icon, the number, the LABEL below it.
 *   card(...)          a box with a title and a subtitle.
 *   table([...])       the first list is the column headings. Change those words freely.
 *
 * About the Highlights sentences: most of them fill in their own numbers.
 * The ones marked "typed by hand" are written by a person and will NOT change
 * when the data changes. After every update, read them and fix any that are no longer true.
 */

function overviewPage() {
  const months = chosenMonths('inpatient');
  const censusMonths = chosenMonths('census');
  if (!censusMonths.length || !chosenMonths('OPD').length || !chosenMonths('ER').length) {
    return `<div class="note">Data for ${MONTHS[selectedPeriod]} are not yet complete, so the overview cannot be shown.
      Please select "All months" or another month.</div>`;
  }
  const hospital = inpatientSummary(HOSPITAL, months);
  const beds = inpatientSummary(HOSPITAL, censusMonths);
  const opd = visitSummary('OPD', chosenMonths('OPD'));
  const er = visitSummary('ER', chosenMonths('ER'));
  const wards = DEPARTMENTS.map((d) => ({ name: d, ...inpatientSummary(d, censusMonths) }))
    .filter((w) => w.occupancy != null)
    .sort((a, b) => b.occupancy - a.occupancy);
  const busiest = wards[0];
  const daysCovered = sumMonths(data.ip[HOSPITAL].days_in_month, months);
  const births = deliverySummary(months).total;
  const patientsPer100Beds = Math.round(beds.occupancy * 100);
  // Admissions come through the OPD and the ER; ER deaths come from the ER workbook
  const admissions = opd.admissions + er.admissions;
  const erDeaths = sumMonths(ER_DISPOSITION.Died || [], chosenMonths('ER'));
  // Department with the most inpatient deaths
  const deathLeader = DEPARTMENTS.map((d) => ({ name: d, deaths: inpatientSummary(d, months).deaths })).sort(
    (a, b) => b.deaths - a.deaths
  )[0];
  const deathShare = hospital.deaths ? deathLeader.deaths / hospital.deaths : 0;
  // Share of patients (inpatient, OPD and ER together) from Baguio City and Benguet
  const origins = [
    originSummary('Inpatient', months),
    originSummary('OPD', chosenMonths('OPD')),
    originSummary('ER', chosenMonths('ER')),
  ];
  const originTotal = sum(origins.map((o) => o.total));
  const nearbyShare = originTotal
    ? sum(origins.map((o) => o.byArea['Baguio City'] + o.byArea.Benguet)) / originTotal
    : null;
  const censusSubtitle = selectedPeriod === 'ytd' ? 'All months, ' + data.year : MONTHS[selectedPeriod];

  return `
    <div class="hero">
      <div class="banner-text">
        <h2>Baguio General Hospital and Medical Center</h2>
        <p>Hospital Patient Census and Statistics</p>
        <p class="chips">
          <span><i style="background:${COLOR.green}"></i>Inpatient</span>
          <span><i style="background:${COLOR.yellow}"></i>OPD</span>
          <span><i style="background:${COLOR.red}"></i>ER</span>
        </p>
      </div>
      <img class="hero-picture" src="${PICTURES.overview}" onerror="tryOtherFormat(this)" alt="Illustration of the hospital among Baguio pine trees">
    </div>

    ${handTypedNote()}

    ${card(
      'hospital',
      'Average Daily Census',
      censusSubtitle,
      `
      <div class="day-grid">
        ${numberCard('bed', formatNumber(beds.patientsPerDay), 'Inpatients')}
        ${numberCard('stethoscope', formatNumber(opd.perDay), 'OPD consultations', 'yellow')}
        ${numberCard('ambulance', formatNumber(er.perDay), 'ER patients', 'red')}
        ${numberCard('bed', formatNumber(admissions / daysCovered), 'Admissions', 'yellow')}
        ${numberCard('hospital', formatNumber(hospital.discharges / daysCovered), 'Discharges')}
        ${numberCard('baby', formatNumber(births / daysCovered), 'Deliveries', 'yellow')}
        ${numberCard('heart', formatNumber(hospital.deaths / daysCovered), 'Inpatient deaths', 'red')}
        ${numberCard('heart', formatNumber(erDeaths / er.days), 'ER deaths', 'red')}
      </div>`,
      true
    )}

    ${row(
      pictureGrid(
        `${patientsPer100Beds} patients per 100 beds`,
        `${periodLabel(censusMonths)} · Red = patients beyond the bed capacity`,
        [
          { name: 'patients in a bed', count: Math.min(100, patientsPer100Beds), color: COLOR.green },
          { name: 'patients beyond capacity', count: Math.max(0, patientsPer100Beds - 100), color: COLOR.red },
        ],
        { shape: 'bed', perRow: 20, scaleTo100: false }
      ),
      pictureGrid('Out of 100 ER patients', 'How many were admitted', [
        { name: 'treated and sent home', count: er.patients - er.admissions, color: COLOR.green },
        { name: 'admitted to a ward', count: er.admissions, color: COLOR.red },
      ])
    )}

    ${card(
      'hospital',
      'Total Monthly Census',
      censusSubtitle,
      `
      <div class="day-grid">
        ${numberCard('bed', formatNumber(admissions), 'Admissions', 'yellow')}
        ${numberCard('hospital', formatNumber(hospital.discharges), 'Discharges')}
        ${numberCard('stethoscope', formatNumber(opd.patients), 'OPD consultations', 'yellow')}
        ${numberCard('ambulance', formatNumber(er.patients), 'ER patients', 'red')}
        ${numberCard('bed', formatPercent(beds.occupancy), 'Bed occupancy', 'red')}
        ${numberCard('heart', formatPercent(hospital.deathRate), 'Death rate', 'red')}
        ${numberCard('ambulance', formatPercent(er.admittedShare), 'ER patients admitted', 'red')}
      </div>`,
      true
    )}

    ${row(
      card(
        'bed',
        'Bed occupancy by department',
        periodLabel(censusMonths),
        barChart(
          wards.map((w) => ({
            name: w.name,
            value: w.occupancy * 100,
            color: occupancyColor(w.occupancy),
          })),
          { suffix: '%', decimals: 2, line100: true }
        )
      ),
      keyPoints([
        `The hospital's patient census ${beds.occupancy > 1 ? 'exceeded' : 'was within'} its available bed capacity, with approximately <b>${formatNumber(patientsPer100Beds)} patients for every 100 beds</b>.`,
        `The <b>Department of ${busiest.name}</b> recorded the highest bed occupancy rate at <b>${formatPercent(busiest.occupancy)}</b>.`,
        `Approximately <b>1 in every ${formatNumber(1 / hospital.deathRate)} inpatients died</b>, with ${deathShare > 0.5 ? 'the majority' : 'the highest number'} of inpatient deaths recorded in the <b>Department of ${deathLeader.name}</b>.`,
        nearbyShare != null
          ? `${nearbyShare > 0.5 ? 'The majority of patients' : 'A large share of patients'} (<b>${formatPercent(nearbyShare)}</b>) came from <b>Baguio City and Benguet</b>.`
          : '',
      ])
    )}

    ${row(
      card(
        'bed',
        'Inpatient discharges per month',
        'All departments',
        lineChart(
          MONTHS_WITH_DATA.inpatient,
          MONTHS_WITH_DATA.inpatient.map((m) => data.ip[HOSPITAL].discharges[m]),
          { label: 'Inpatient discharges', unit: 'Number of discharges' }
        )
      ),
      card(
        'stethoscope',
        'OPD consultations per month',
        'All services',
        lineChart(
          MONTHS_WITH_DATA.OPD,
          MONTHS_WITH_DATA.OPD.map((m) => data.sum.OPD.patients[m]),
          { color: COLOR.darkGreen, label: 'OPD consultations', unit: 'Number of consultations' }
        )
      ),
      card(
        'ambulance',
        'ER patients per month',
        'All departments',
        lineChart(
          MONTHS_WITH_DATA.ER,
          MONTHS_WITH_DATA.ER.map((m) => data.sum.ER.patients[m]),
          { color: COLOR.red, label: 'ER patients', unit: 'Number of patients' }
        )
      )
    )}`;
}

function censusPage() {
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const allDepartments = inpatientSummary(HOSPITAL, months);
  const hospital = inpatientSummary(focusDepartment(), months);
  const departments = [...DEPARTMENTS, 'Well Babies']
    .map((d) => ({ name: d, ...inpatientSummary(d, months) }))
    .sort((a, b) => b.discharges - a.discharges);

  return `
    ${banner('census', 'Inpatient', 'Census by Department', 'Patients discharged from each department')}
    ${row(
      keyPoints([
        inFocus(`<b>${formatNumber(hospital.discharges)}</b> inpatient discharges, including deaths.`),
        selectedDepartment === 'all'
          ? `<b>${departments[0].name} Department</b> recorded the highest share of inpatient discharges (<b>${formatPercent(departments[0].discharges / allDepartments.discharges)}</b>).`
          : `This is <b>${formatPercent(hospital.discharges / allDepartments.discharges)}</b> of all inpatient discharges.`,
      ]),
      card(
        'bed',
        'Discharges per month',
        focusLabel(),
        lineChart(
          MONTHS_WITH_DATA.inpatient,
          MONTHS_WITH_DATA.inpatient.map((m) => data.ip[focusDepartment()].discharges[m]),
          { label: focusLabel() + ': inpatient discharges', unit: 'Number of discharges' }
        )
      )
    )}
    ${numberCards([
      numberCard('bed', formatNumber(hospital.discharges), 'Patients discharged'),
      numberCard('male', formatNumber(hospital.male), 'Male'),
      numberCard('female', formatNumber(hospital.female), 'Female', 'yellow'),
    ])}
    ${card(
      'bed',
      'Discharges by department',
      periodLabel(months),
      table(
        ['Department', 'Discharges', 'Share', 'Male', 'Female', 'Average length of stay'],
        departments.map((d) => [
          mark(d.name),
          formatNumber(d.discharges),
          formatPercent(d.discharges / allDepartments.discharges),
          formatNumber(d.male),
          formatNumber(d.female),
          daysOrHours(d.averageStay),
        ])
      ),
      true
    )}`;
}

function occupancyPage() {
  const months = chosenMonths('census');
  if (!months.length) return noDataMessage('Bed occupancy');
  const hospital = inpatientSummary(focusDepartment(), months);
  const extraPatients = hospital.patientsPerDay - hospital.beds;
  const wards = DEPARTMENTS.map((d) => ({ name: d, ...inpatientSummary(d, months) })).sort(
    (a, b) => b.occupancy - a.occupancy
  );
  const overCapacity = wards.filter((w) => w.occupancy > 1);
  const patientsPer100Beds = Math.round(hospital.occupancy * 100);
  const highest = wards[0].occupancy;
  const bedsNeeded = (w) => Math.ceil(w.patientsPerDay / 0.85);

  return `
    ${banner('occupancy', 'Inpatient', 'Bed Occupancy Rate', 'Utilization of allotted beds based on the actual number of patients.')}
    ${row(
      keyPoints([
        `Bed occupancy rate measures the utilization of available bed capacity.`,
        `<b>85% bed occupancy</b> is generally considered a recommended level. Above 100% means patient numbers exceeded available beds.`,
        overCapacity.length
          ? `<b>${overCapacity.length} of ${wards.length} departments</b> exceeded bed capacity: ${joinList(overCapacity.map((w) => w.name))}.`
          : `No department exceeded bed capacity.`,
      ]),
      pictureGrid(
        `${formatPercent(hospital.occupancy)} occupancy: ${patientsPer100Beds} patients for every 100 beds`,
        focusLabel() + ' · red = patients beyond the bed capacity',
        [
          { name: 'patients in a bed', count: Math.min(100, patientsPer100Beds), color: COLOR.green },
          { name: 'patients beyond capacity', count: Math.max(0, patientsPer100Beds - 100), color: COLOR.red },
          { name: 'vacant beds', count: Math.max(0, 100 - patientsPer100Beds), color: COLOR.grey },
        ],
        { shape: 'bed', perRow: 20, scaleTo100: false }
      )
    )}
    ${numberCards([
      numberCard('bed', formatNumber(hospital.beds), 'Allocated beds'),
      numberCard('people', formatNumber(hospital.patientsPerDay), 'Average patients per day'),
      extraPatients > 0
        ? numberCard('people', formatNumber(extraPatients), 'Patients beyond capacity per day', 'red')
        : numberCard('bed', formatNumber(-extraPatients), 'Vacant beds per day'),
      numberCard('bed', formatNumber(bedsNeeded(hospital)), 'Beds needed for 85% occupancy', 'yellow'),
    ])}
    ${row(
      card(
        'bed',
        'Bed occupancy by department',
        periodLabel(months) + ' · red = above 100%, yellow = 85–100%, green = below 85%',
        table(
          ['Department', 'Beds', 'Patients per day', 'Beds needed for 85%', 'Occupancy'],
          wards.map((w) => [
            mark(w.name),
            formatNumber(w.beds),
            formatNumber(w.patientsPerDay),
            formatNumber(bedsNeeded(w)),
            barCell(w.occupancy / highest, formatPercent(w.occupancy), occupancyColor(w.occupancy)),
          ])
        )
      ),
      card(
        'bed',
        'Bed occupancy per month',
        focusLabel(),
        lineChart(
          MONTHS_WITH_DATA.census,
          MONTHS_WITH_DATA.census.map(
            (m) => inpatientSummary(focusDepartment(), [m]).occupancy * 100
          ),
          { suffix: '%', decimals: 2, line100: true, label: focusLabel() + ': bed occupancy rate', unit: 'Bed occupancy rate (%)' }
        )
      )
    )}`;
}

function turnoverPage() {
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const hospital = turnoverSummary(focusDepartment(), months);
  const wards = DEPARTMENTS.map((d) => ({ name: d, ...turnoverSummary(d, months) })).sort(
    (a, b) => b.perBedPerMonth - a.perBedPerMonth
  );
  const fastest = wards[0].perBedPerMonth;
  const intervalSentence =
    hospital.interval == null
      ? 'The daily census for this month has not been encoded, so the turnover interval cannot be computed.'
      : hospital.interval < 0
        ? `Beds had <b>no vacant time</b> between patients (interval of ${daysOrHours(hospital.interval)}), indicating that incoming patients had to wait for or share beds.`
        : `A bed stayed vacant for about <b>${daysOrHours(hospital.interval)}</b> between two patients.`;

  return `
    ${banner('turnover', 'Inpatient', 'Bed Turnover Interval', 'Measures the average number of days a bed remains vacant between the discharge of one inpatient and the admission of the next.')}
    ${row(
      keyPoints([
        `<b>Bed turnover rate</b> measures how frequently beds are occupied, while <b>turnover interval</b> measures the average vacant time between patients.`,
        inFocus(`each bed served approximately <b>${numberWord(Math.round(hospital.perBedPerMonth))} patients per month</b>.`),
        intervalSentence,
        `<b>${wards[0].name}</b> had the fastest turnover, while <b>${wards[wards.length - 1].name}</b> had the slowest due to longer patient stays.`,
      ]),
      card(
        'bed',
        'Patients per bed per month',
        focusLabel(),
        lineChart(
          MONTHS_WITH_DATA.inpatient,
          MONTHS_WITH_DATA.inpatient.map(
            (m) => turnoverSummary(focusDepartment(), [m]).discharges / hospital.beds
          ),
          { label: focusLabel() + ': bed turnover rate', unit: 'Patients per bed per month' }
        )
      )
    )}
    ${numberCards([
      numberCard('bed', formatNumber(hospital.beds), 'Beds'),
      numberCard('hospital', formatNumber(hospital.discharges), 'Patients discharged'),
      numberCard('bed', formatNumber(hospital.perBedPerMonth), 'Patients per bed per month'),
      numberCard('clock', daysOrHours(hospital.averageStay), 'Average length of stay'),
      numberCard(
        'clock',
        daysOrHours(hospital.interval),
        'Turnover interval',
        hospital.interval != null && hospital.interval < 0 ? 'red' : 'green'
      ),
    ])}
    ${card(
      'bed',
      'Bed turnover by department',
      periodLabel(months) + ' · a negative interval means there was no vacant time between patients',
      table(
        ['Department', 'Beds', 'Patients discharged', 'Patients per bed per month', 'Average length of stay', 'Turnover interval', 'Occupancy'],
        wards.map((w) => [
          mark(w.name),
          formatNumber(w.beds),
          formatNumber(w.discharges),
          barCell(w.perBedPerMonth / fastest, formatNumber(w.perBedPerMonth), occupancyColor(w.occupancy)),
          daysOrHours(w.averageStay),
          w.interval != null && w.interval < 0 ? `<b style="color:${COLOR.red}">${daysOrHours(w.interval)}</b>` : daysOrHours(w.interval),
          formatPercent(w.occupancy),
        ])
      ),
      true
    )}`;
}

function mortalityPage() {
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const allDepartments = inpatientSummary(HOSPITAL, months);
  const hospital = inpatientSummary(focusDepartment(), months);
  const named = selectedDepartment === 'all' ? 'Medicine' : selectedDepartment;
  const wards = DEPARTMENTS.map((d) => ({ name: d, ...inpatientSummary(d, months) })).sort(
    (a, b) => b.deathRate - a.deathRate
  );
  const highest = wards[0].deathRate;
  // Deaths within 48 hours of admission, from the raw sheet
  const earlyFor = (department) => {
    if (!RAW) return null;
    const series = department === 'all' ? RAW.ip.deathsWithin48h : RAW.ip.byDept[department] && RAW.ip.byDept[department].deathsWithin48h;
    return series ? sumMonths(series, months) : null;
  };
  const netRate = (deaths, discharges, early) => (early != null ? (deaths - early) / (discharges - early) : null);
  const early = earlyFor(selectedDepartment);

  return `
    ${banner('mortality', 'Inpatient', 'Mortality Rate', '')}
    ${row(
      keyPoints([
        `The <b>gross death rate</b> counts all deaths. The <b>net death rate</b> leaves out deaths within 48 hours of admission, which usually reflect the patient's condition on arrival.`,
        `<b>${named}</b> accounted for <b>${formatPercent(inpatientSummary(named, months).deaths / allDepartments.deaths)}</b> of all inpatient deaths.`,
        `Medicine and Neuroscience care for the most critically ill patients, so higher rates are expected there.`, // typed by hand: check after each update
      ]),
      card(
        'heart',
        'Death rate per month',
        focusLabel(),
        lineChart(
          MONTHS_WITH_DATA.inpatient,
          MONTHS_WITH_DATA.inpatient.map(
            (m) => inpatientSummary(focusDepartment(), [m]).deathRate * 100
          ),
          { color: COLOR.red, suffix: '%', decimals: 2, label: focusLabel() + ': gross death rate', unit: 'Gross death rate (%)' }
        )
      )
    )}
    ${numberCards([
      numberCard('hospital', formatNumber(hospital.discharges), 'Patients discharged'),
      numberCard('heart', formatNumber(hospital.deaths), 'Deaths', 'red'),
      numberCard('heart', formatPercent(hospital.deathRate), 'Gross death rate', 'red'),
      ...(early != null
        ? [
            numberCard('clock', formatNumber(early), 'Deaths within 48 hours', 'red'),
            numberCard('heart', formatPercent(netRate(hospital.deaths, hospital.discharges, early)), 'Net death rate', 'red'),
          ]
        : []),
    ])}
    ${card(
      'heart',
      'Mortality by department',
      periodLabel(months),
      table(
        ['Department', 'Patients discharged', 'Deaths', 'Gross death rate', 'Net death rate'],
        wards.map((w) => [
          mark(w.name),
          formatNumber(w.discharges),
          formatNumber(w.deaths),
          barCell(w.deathRate / highest, formatPercent(w.deathRate), COLOR.red),
          formatPercent(netRate(w.deaths, w.discharges, earlyFor(w.name))),
        ])
      ),
      true
    )}`;
}

function infectionPage() {
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const hospital = inpatientSummary(focusDepartment(), months);
  const wards = DEPARTMENTS.map((d) => ({ name: d, ...inpatientSummary(d, months) }))
    .filter((w) => w.infectionRate != null)
    .sort((a, b) => b.infectionRate - a.infectionRate);
  const topRate = wards[0].infectionRate;

  // Monthly rate of the chosen department (or the hospital), and its highest month
  const monthly = MONTHS_WITH_DATA.inpatient.map((m) => ({
    month: m,
    rate: inpatientSummary(focusDepartment(), [m]).infectionRate,
  }));
  const peak = monthly.reduce((a, b) => (b.rate > a.rate ? b : a));

  // Shaded cell for the department-by-month table: darker = higher rate
  const highest = Math.max(
    ...wards.flatMap((w) => months.map((m) => data.ip[w.name].hai_rate[m] || 0))
  );
  const heatCell = (rate) =>
    rate == null
      ? '–'
      : `<span style="display:block;padding:2px 6px;border-radius:4px;text-align:center;background:rgba(242,183,5,${(0.08 + 0.72 * (rate / highest)).toFixed(2)})">${formatPercent(rate)}</span>`;

  // The formula, written as a fraction
  const fraction = (top, bottom) =>
    `<span style="display:inline-block;text-align:center;vertical-align:middle">
       <span style="display:block;border-bottom:1px solid currentColor;padding:0 6px">${top}</span>
       <span style="display:block;padding:0 6px">${bottom}</span>
     </span>`;

  return `
    ${banner('infections', 'Inpatient', 'Hospital-Acquired Infections', 'Infections acquired during the hospital stay')}
    ${row(
      `<div class="card simple-words">
         <h3>${icon('bulb')} Highlights</h3>
         <div style="text-align:center">
           <b>Infection rate</b> =
           <div style="margin-top:8px">
             ${fraction(
               'Total no. of inpatients who had HAI (institutional, device-related and SSI only) after 48 hrs upon admission for the year',
               'Total no. of discharges and deaths occurring after 48 hrs upon admission during the same year'
             )}
           </div>
         </div>
       </div>`,
      card(
        'germ',
        'Infection rate per month',
        focusLabel(),
        lineChart(
          monthly.map((x) => x.month),
          monthly.map((x) => x.rate * 100),
          { color: COLOR.yellow, suffix: '%', decimals: 2, label: focusLabel() + ': hospital-acquired infection rate', unit: 'Infection rate (%)' }
        )
      )
    )}
    ${numberCards([
      numberCard('germ', formatPercent(hospital.infectionRate), 'Infection rate', 'yellow'),
      numberCard('germ', formatNumber(hospital.infections), 'Total no. of infections', 'yellow'),
      numberCard('germ', peak.rate > 0 ? MONTHS[peak.month] : 'None', 'Month with the highest rate', 'red'),
    ])}
    ${card(
      'germ',
      'Infections by department',
      periodLabel(months),
      table(
        ['Department', 'Patients discharged', 'Total no. of infections', 'Infection rate'],
        wards.map((w) => [
          mark(w.name),
          formatNumber(w.discharges),
          formatNumber(w.infections),
          barCell(topRate ? w.infectionRate / topRate : 0, formatPercent(w.infectionRate), COLOR.yellow),
        ])
      ),
      true
    )}
    ${card(
      'germ',
      'Infection rate by department and month',
      'Darker cells = higher rate; this shows where and when infections clustered',
      table(
        ['Department', ...months.map((m) => SHORT_MONTHS[m])],
        wards.map((w) => [mark(w.name), ...months.map((m) => heatCell(data.ip[w.name].hai_rate[m]))])
      ),
      true
    )}`;
}

function outcomesPage() {
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const hospital = inpatientSummary(focusDepartment(), months);
  const wards = [...DEPARTMENTS, 'Well Babies']
    .map((d) => ({ name: d, ...inpatientSummary(d, months) }))
    .sort((a, b) => b.averageStay - a.averageStay);
  const longest = wards[0].averageStay;
  const shortest = wards[wards.length - 1];
  // DAMA and Absconded come from DISCHARGE_FILE (inpatient workbook)
  const fileFor = (department, field) => {
    const clean = (name) => name.toLowerCase().replace(/[^a-z]/g, '');
    const target = clean(department);
    const key =
      department === 'all'
        ? 'ALL'
        : Object.keys(DISCHARGE_FILE).find(
            (k) => k !== 'ALL' && (clean(k) === target || clean(k).startsWith(target) || target.startsWith(clean(k)))
          );
    return key && DISCHARGE_FILE[key] ? sumMonths(DISCHARGE_FILE[key][field], months) : null;
  };
  const damaFor = (department) => {
    const fromFile = fileFor(department, 'dama');
    if (fromFile != null) return fromFile;
    if (!RAW) return null;
    const series = department === 'all' ? RAW.ip.dama : RAW.ip.byDept[department] && RAW.ip.byDept[department].dama;
    return series ? sumMonths(series, months) : null;
  };
  const leftAgainstAdvice = damaFor(selectedDepartment) ?? hospital.leftAgainstAdvice;
  // Absconded patients (from DISCHARGE_FILE; falls back to the raw sheet if a department is missing)
  const abscondedFor = (department) => {
    const fromFile = fileFor(department, 'absconded');
    if (fromFile != null) return fromFile;
    const series =
      department === 'all'
        ? RAW && RAW.ip.absconded
        : (RAW && RAW.ip.byDept[department] && RAW.ip.byDept[department].absconded) ||
          (data.ip[department] && data.ip[department].absconded);
    return series ? sumMonths(series, months) : null;
  };
  // Rows of the disposition table, and the total of each column
  const dispositionRows = wards.map((w) => ({
    name: w.name,
    discharges: w.discharges,
    dama: damaFor(w.name) ?? w.leftAgainstAdvice,
    absconded: abscondedFor(w.name),
    died: w.deaths,
  }));
  const hasAbsconded = dispositionRows.some((r) => r.absconded != null);
  const totalRow = [
    '<b>Total</b>',
    `<b>${formatNumber(sum(dispositionRows.map((r) => r.discharges)))}</b>`,
    `<b>${formatNumber(sum(dispositionRows.map((r) => r.dama)))}</b>`,
    `<b>${hasAbsconded ? formatNumber(sum(dispositionRows.map((r) => r.absconded))) : '–'}</b>`,
    `<b>${formatNumber(sum(dispositionRows.map((r) => r.died)))}</b>`,
  ];
  const transferred = RAW && selectedDepartment === 'all' ? sumMonths(RAW.ip.transferred, months) : null;
  const medianStay =
    RAW && selectedDepartment === 'all' && months.length === 1 ? RAW.ip.losMedian[months[0]] : null;

  return `
    ${banner('outcomes', 'Inpatient', 'Patient Disposition and Length of Stay', "Patients' condition and disposition upon discharge, and the duration of their hospital stay")}
    ${handTypedNote()}
    ${row(
      keyPoints([
        `<b>${wards[0].name}</b> had the longest average length of stay at <b>${daysOrHours(wards[0].averageStay)}</b>, while <b>${shortest.name}</b> had the shortest at <b>${daysOrHours(shortest.averageStay)}</b>.`,
      ]),
      pictureGrid('Outcome of every 100 patients', focusLabel() + ', ' + periodLabel(months), [
        { name: 'recovered', count: hospital.recovered, color: COLOR.green },
        { name: 'improved', count: hospital.improved, color: COLOR.lightGreen },
        { name: 'unimproved', count: hospital.unimproved, color: COLOR.yellow },
        { name: 'died', count: hospital.deaths, color: COLOR.red },
      ])
    )}
    ${numberCards([
      numberCard('hospital', formatNumber(hospital.discharges), 'Patients discharged'),
      numberCard('clock', daysOrHours(hospital.averageStay), 'Average length of stay'),
      ...(medianStay != null ? [numberCard('clock', daysOrHours(medianStay), 'Median length of stay')] : []),
      numberCard('people', formatNumber(leftAgainstAdvice), 'Discharged against medical advice', 'yellow'),
      ...(transferred != null ? [numberCard('ambulance', formatNumber(transferred), 'Transferred to another hospital', 'yellow')] : []),
    ])}
    ${card(
      'hospital',
      'Discharge outcome by department',
      'Number of patients, ' + periodLabel(months),
      table(
        ['Department', 'Improved/Recovered', 'Unimproved', 'Died', 'Average length of stay'],
        wards.map((w) => [
          mark(w.name),
          formatNumber(w.recovered + w.improved),
          formatNumber(w.unimproved),
          formatNumber(w.deaths),
          barCell(w.averageStay / longest, daysOrHours(w.averageStay)),
        ])
      ),
      true
    )}
    ${card(
      'hospital',
      'Discharge disposition by department',
      'Number of patients, ' + periodLabel(months),
      table(
        ['Department', 'Discharge', 'DAMA', 'Absconded', 'Died'],
        [
          ...dispositionRows.map((r) => [
            mark(r.name),
            formatNumber(r.discharges),
            formatNumber(r.dama),
            formatNumber(r.absconded),
            formatNumber(r.died),
          ]),
          totalRow,
        ]
      ),
      true
    )}`;
}

function deliveriesPage() {
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const deliveries = deliverySummary(months);
  const daysCovered = sumMonths(data.ip[HOSPITAL].days_in_month, months);
  // Main reason recorded for each caesarean section (ICD-10 code in the raw sheet)
  const CS_REASONS = {
    O65: 'Obstructed labour due to pelvic abnormality',
    O64: 'Abnormal position of the baby',
    O62: 'Abnormal labour contractions',
    O68: 'Fetal distress',
    O14: 'Pre-eclampsia',
    O61: 'Failed induction of labour',
    O11: 'Pre-existing hypertension with pre-eclampsia',
    O63: 'Prolonged labour',
    O44: 'Placenta praevia',
    O13: 'Gestational hypertension',
  };
  const csReasons = RAW && RAW.ip.csIndications ? topItems(RAW.ip.csIndications, months) : [];

  return `
    ${banner('deliveries', 'Inpatient', 'Obstetric Deliveries', 'Deliveries by type, including caesarean sections')}
    ${row(
      keyPoints([
        `Approximately <b>${formatNumber((deliveries.caesarean / deliveries.total) * 10)} in 10</b> deliveries were by caesarean section.`,
        `The high caesarean section rate reflects BGHMC's role as a referral hospital for high-risk pregnancies.`, // typed by hand: check after each update
        csReasons.length ? `The most common indication for caesarean section was <b>${(CS_REASONS[csReasons[0].name] || csReasons[0].name).toLowerCase()}</b>.` : '',
        `Deliveries were relatively consistent across the months, with no clear seasonal pattern.`, // typed by hand: check after each update
      ]),
      card(
        'baby',
        'Deliveries by type',
        periodLabel(months),
        barChart(deliveries.byType.map((t) => ({ name: t.name, value: t.count })))
      )
    )}
    ${numberCards([
      numberCard('baby', formatNumber(deliveries.total), 'Total deliveries', 'yellow'),
      numberCard('baby', formatNumber(deliveries.total / daysCovered), 'Deliveries per day', 'yellow'),
      numberCard('baby', formatNumber(deliveries.normal), 'Normal deliveries', 'yellow'),
      numberCard('baby', formatNumber(deliveries.caesarean), 'Caesarean sections', 'yellow'),
      numberCard('baby', formatPercent(deliveries.caesarean / deliveries.total), 'Caesarean section rate', 'yellow'),
    ])}
    ${row(
      card(
        'baby',
        'Deliveries and caesarean rate per month',
        'All delivery types',
        table(
          ['Month', 'Deliveries', 'Per day', 'Caesarean sections', 'Caesarean rate'],
          MONTHS_WITH_DATA.inpatient.map((m) => {
            const d = deliverySummary([m]);
            return [
              MONTHS[m],
              formatNumber(d.total),
              formatNumber(d.total / data.ip[HOSPITAL].days_in_month[m]),
              formatNumber(d.caesarean),
              formatPercent(d.caesarean / d.total),
            ];
          })
        )
      ),
      card(
        'baby',
        'Leading reasons for caesarean section',
        'Number of caesarean sections, ' + periodLabel(months),
        csReasons.length
          ? barChart(
              csReasons.map((r) => ({ name: CS_REASONS[r.name] || r.name, value: r.count, color: COLOR.yellow })),
              { wideLabels: true }
            )
          : '<p>No reasons recorded for this period.</p>'
      )
    )}`;
}

// Patient origin page, from each workbook's demographic section
function demographicsPage(setting, part, section, people) {
  const originPicture = { Inpatient: 'inpatientOrigin', OPD: 'opdOrigin', ER: 'erOrigin' };
  const months = chosenMonths(part);
  if (!months.length) return noDataMessage(section);
  const origin = originSummary(setting, months);
  const unknown = sumMonths(data.org[setting].Unknown || [], months);
  const allPatients = origin.total + unknown;
  const largest = origin.byProvince.length ? origin.byProvince[0].patients : 1;
  const share = (area) => origin.byArea[area] / origin.total;
  const benguetAndRest = share('Benguet') + share('Rest of the Cordillera');

  return `
    ${banner(originPicture[setting], section, 'Patient Origin', 'Where our ' + people + ' come from')}
    ${row(
      keyPoints([
        `<b>${formatPercent(share('Baguio City'))}</b> of ${people} came from Baguio City, while <b>${formatPercent(benguetAndRest)}</b> came from Benguet and the rest of the Cordillera.`,
        `<b>${formatPercent(share('Outside the Cordillera'))}</b> came from outside the Cordillera, mainly La Union and Pangasinan, reflecting BGHMC's role as a referral hospital for Northern Luzon.`,
        `${people.charAt(0).toUpperCase() + people.slice(1)} came from <b>${formatNumber(origin.byProvince.length)}</b> provinces and cities.`,
      ]),
      pictureGrid('Origin of every 100 ' + people, periodLabel(months), [
        { name: 'Baguio City', count: origin.byArea['Baguio City'], color: COLOR.green },
        { name: 'Benguet', count: origin.byArea['Benguet'], color: COLOR.lightGreen },
        { name: 'rest of the Cordillera', count: origin.byArea['Rest of the Cordillera'], color: COLOR.yellow },
        { name: 'outside the Cordillera', count: origin.byArea['Outside the Cordillera'], color: COLOR.red },
      ])
    )}
    ${card(
      'pin',
      'Patients by province and city',
      'All places of residence, largest first, ' + periodLabel(months),
      table(
        ['Province / city', 'Patients', 'Share'],
        [
          ...origin.byProvince.map((p) => [
            p.name,
            barCell(p.patients / largest, formatNumber(p.patients)),
            formatPercent(p.patients / allPatients),
          ]),
          ['Unknown', formatNumber(unknown), formatPercent(unknown / allPatients)],
          ['<b>Grand total</b>', `<b>${formatNumber(allPatients)}</b>`, '<b>100.00%</b>'],
        ]
      ),
      true
    )}`;
}

// "Services Rendered"
// patients, case, sex or disposition
const SERVICE_COLUMNS = {
  OPD: [
    ['patients', 'Total - Number of Patients Attended/Treated'],
    ['case', 'Total - Type of Case'],
    ['sex', 'Total - Sex'],
    ['disposition', 'Total - Disposition'],
  ],
  ER: [
    ['case', 'Classification of Urgency (Total)'],
    ['sex', 'Sex (Total)'],
    ['disposition', 'Disposition (Total)'],
  ],
};

// One service's series for a column ('patients', 'case', 'sex' or 'disposition')
function serviceSeries(setting, name, key) {
  return key === 'patients' ? data.svc[setting][name] : data.svcCols[setting][name][key];
}

// Month-by-month table with the admission rate
function monthlyTable(setting, months, labels) {
  const s = data.sum[setting];
  const showDays = setting === 'OPD'; // ER: days removed
  const [patientsLabel, averageLabel, admissionsLabel, daysLabel] = labels;
  const rows = months.map((m) => [
    MONTHS[m],
    formatNumber(s.patients[m]),
    formatNumber(s.avg_daily[m]),
    formatNumber(s.admissions[m]),
    formatPercent(s.admissions[m] / s.patients[m]),
    ...(showDays ? [formatNumber(s.days[m])] : []),
  ]);
  const days = sumMonths(s.days, months);
  const patients = sumMonths(s.patients, months);
  const admissions = sumMonths(s.admissions, months);
  rows.push([
    '<b>Total</b>',
    `<b>${formatNumber(patients)}</b>`,
    `<b>${formatNumber(patients / days)}</b>`,
    `<b>${formatNumber(admissions)}</b>`,
    `<b>${formatPercent(admissions / patients)}</b>`,
    ...(showDays ? [`<b>${formatNumber(days)}</b>`] : []),
  ]);
  return table(
    ['Month', patientsLabel, averageLabel, admissionsLabel, 'Admission rate', ...(showDays ? [daysLabel] : [])],
    rows
  );
}

// "Services Rendered" table with all its Total columns.
// Hidden services are left out, and the GRAND TOTAL is added up from the rows that are shown.
function servicesTable(setting, months, firstColumn) {
  const columns = SERVICE_COLUMNS[setting];
  const shown = Object.keys(data.svc[setting])
    .filter(isShown)
    .map((name) => ({
      name,
      patients: sumMonths(data.svc[setting][name], months),
      values: columns.map(([key]) => sumMonths(serviceSeries(setting, name, key), months)),
    }))
    .sort((a, b) => b.patients - a.patients); // highest share first
  const grandTotal = sum(shown.map((r) => r.patients));
  const largest = shown.length ? shown[0].patients : 1;
  const rows = shown.map((r) => [
    mark(r.name),
    ...r.values.map((v) => formatNumber(v)),
    barCell(r.patients / largest, formatPercent(r.patients / grandTotal), setting === 'ER' ? COLOR.red : COLOR.green),
  ]);
  rows.push([
    '<b>GRAND TOTAL</b>',
    ...columns.map((c, i) => `<b>${formatNumber(sum(shown.map((r) => r.values[i])))}</b>`),
    '<b>100.00%</b>',
  ]);
  return table([firstColumn, ...columns.map(([, label]) => label), 'Share'], rows);
}

// Table with grouped column headings.
// groups: [{ title, columns: ['A', 'B', ...] }]; rows: arrays with one cell per column
function groupedTable(firstLabel, groups, lastLabel, rows) {
  const edge = 'border-left:2px solid var(--border)';
  const starts = new Set(); // column positions where a new group begins
  let position = 1;
  groups.forEach((g) => {
    starts.add(position);
    position += g.columns.length;
  });
  starts.add(position); // the last column
  const top =
    `<tr><th rowspan="2">${firstLabel}</th>` +
    groups.map((g) => `<th colspan="${g.columns.length}" style="${edge};text-align:center">${g.title}</th>`).join('') +
    `<th rowspan="2" style="${edge}">${lastLabel}</th></tr>`;
  const second =
    '<tr>' +
    groups
      .map((g) => g.columns.map((c, i) => `<th${i === 0 ? ` style="${edge}"` : ''}>${c}</th>`).join(''))
      .join('') +
    '</tr>';
  const body = rows
    .map((r) => {
      const bold = String(r[0]).includes('▶') ? 'font-weight:800;' : '';
      return `<tr>${r.map((cell, i) => `<td style="${bold}${starts.has(i) ? edge : ''}">${cell}</td>`).join('')}</tr>`;
    })
    .join('');
  return `<div class="table-wrap"><table><thead>${top}${second}</thead><tbody>${body}</tbody></table></div>`;
}

// ER "Services Rendered": Classification of Urgency and Sex
function erServicesTable(months) {
  const ER = window.BGHMC_ER;
  if (!ER) {
    return '<div class="note">er_services.js did not load.</div>';
  }
  const get = (field, name) => sumMonths((ER[field] && ER[field][name]) || [], months);

  const shown = Object.keys(ER.total)
    .filter(isShown)
    .map((name) => {
      const urgent = get('urgentEmergent', name);
      const less = get('lessUrgent', name);
      const resus = get('resuscitation', name);
      const male = get('male', name);
      const female = get('female', name);
      return {
        name,
        patients: get('total', name),
        values: [urgent, less, resus, urgent + less + resus, male, female, male + female],
      };
    })
    .filter((r) => r.patients > 0)
    .sort((a, b) => b.patients - a.patients);

  const grandTotal = sum(shown.map((r) => r.patients));
  const largest = shown.length ? shown[0].patients : 1;

  const rows = shown.map((r) => [
    mark(r.name),
    ...r.values.map((v) => formatNumber(v)),
    barCell(r.patients / largest, formatPercent(r.patients / grandTotal), COLOR.red),
  ]);
  rows.push([
    '<b>GRAND TOTAL</b>',
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => '<b>' + formatNumber(sum(shown.map((r) => r.values[i]))) + '</b>'),
    '<b>100.00%</b>',
  ]);

  return groupedTable(
    'Department',
    [
      { title: 'Classification of Urgency', columns: ['Urgent/Emergent', 'Less Urgent/Non-Urgent', 'Resuscitation', 'Total'] },
      { title: 'Sex', columns: ['Male', 'Female', 'Total'] },
    ],
    'Share',
    rows
  );
}

// OPD "Services Rendered": every Total column is broken down into its parts
// (New/Revisit/Unknown, Type of Case, Male/Female and each Disposition).
// Numbers come from opd_services.js (made by tools/make_opd_services.py).
// If that file is missing, the old table with the Total columns is shown instead.
function opdServicesTable(months) {
  const OPD = window.BGHMC_OPD;
  if (!OPD) {
    return servicesTable('OPD', months, 'Type of Service');
  }
  const get = (field, name) => sumMonths((OPD[field] && OPD[field][name]) || [], months);

  // [field name in opd_services.js, heading shown on screen]
  const groups = [
    {
      title: 'Number of Patients Attended/Treated',
      columns: [['patientsNew', 'New'], ['patientsRevisit', 'Revisit'], ['patientsUnknown', 'Unknown']],
    },
    {
      title: 'Type of Case',
      columns: [['caseNew', 'New'], ['caseSame', 'Same'], ['caseUnknown', 'Unknown']],
    },
    {
      title: 'Sex',
      columns: [['male', 'Male'], ['female', 'Female']],
    },
    {
      title: 'Disposition',
      columns: [
        ['dispAbsc', 'Absc'],
        ['dispAdmit', 'Admit'],
        ['dispDama', 'Dama'],
        ['dispDied', 'Died'],
        ['dispOwc', 'OWC'],
        ['dispRefAd', 'RefAd'],
        ['dispReferredInternal', 'Referred Internal'],
        ['dispRtam', 'RTAM'],
        ['dispTrans', 'Trans'],
        ['dispTrash', 'Trash'],
        ['dispTtof', 'TTOF'],
        ['dispUnknown', 'Unknown'],
      ],
    },
  ];
  const fields = groups.flatMap((g) => g.columns.map(([field]) => field));

  // Hidden services are left out, and the GRAND TOTAL is added up from the rows that are shown.
  const shown = Object.keys(data.svc.OPD)
    .filter(isShown)
    .map((name) => ({
      name,
      patients: sumMonths(data.svc.OPD[name], months),
      values: fields.map((field) => get(field, name)),
    }))
    .sort((a, b) => b.patients - a.patients); // highest share first

  const grandTotal = sum(shown.map((r) => r.patients));
  const largest = shown.length ? shown[0].patients : 1;
  const rows = shown.map((r) => [
    mark(r.name),
    ...r.values.map((v) => formatNumber(v)),
    barCell(r.patients / largest, formatPercent(r.patients / grandTotal), COLOR.green),
  ]);
  rows.push([
    '<b>GRAND TOTAL</b>',
    ...fields.map((f, i) => `<b>${formatNumber(sum(shown.map((r) => r.values[i])))}</b>`),
    '<b>100.00%</b>',
  ]);

  return `<div class="wide-table">${groupedTable(
    'Type of Service',
    groups.map((g) => ({ title: g.title, columns: g.columns.map(([, label]) => label) })),
    'Share',
    rows
  )}</div>`;
}

// OPD page, "Hospital Outpatient Statistics Summary"
function opdPage() {
  const months = chosenMonths('OPD');
  if (!months.length) return noDataMessage('OPD');
  const s = data.sum.OPD;
  const visits = visitSummary('OPD', months);
  const ranked = [...visits.byService].sort((a, b) => b.patients - a.patients);
  const picked = visits.byService.find((x) => x.name === selectedDepartment) || null;
  const servicesTotal = sum(visits.byService.map((x) => x.patients));
  const averageDaily = months.length === 1 ? s.avg_daily[months[0]] : visits.perDay;

  return `
    ${banner('opdCensus', 'Outpatient (OPD)', 'OPD Census and Admissions', 'Hospital Outpatient Statistics Summary')}
    ${row(
      keyPoints([
        `The Outpatient Department provides consultations to patients who do not require hospital admission.`,
        picked
          ? `<b>${picked.name}</b> attended to ${formatNumber(picked.patients)} patients (<b>${formatPercent(picked.patients / servicesTotal)}</b> of all OPD services).`
          : `The busiest services were ${joinList(ranked.slice(0, 3).map((x) => `<b>${x.name}</b>`))}.`,
        `Only <b>${formatPercent(visits.admittedShare)}</b> of OPD consultations resulted in hospital admission.`,
      ]),
      card(
        'stethoscope',
        picked ? `${picked.name}: patients per month` : 'OPD consultations per month',
        periodLabel(MONTHS_WITH_DATA.OPD),
        lineChart(
          MONTHS_WITH_DATA.OPD,
          MONTHS_WITH_DATA.OPD.map((m) => (picked ? data.svc.OPD[picked.name][m] : s.patients[m])),
          { color: COLOR.darkGreen, label: picked ? picked.name : 'OPD consultations', unit: 'Number of consultations' }
        )
      )
    )}
    ${numberCards([
      numberCard('stethoscope', formatNumber(visits.patients), 'Total OPD consultations', 'yellow'),
      numberCard('stethoscope', formatNumber(averageDaily), 'Average daily consultations', 'yellow'),
      numberCard('bed', formatNumber(visits.admissions), 'Total OPD admissions', 'yellow'),
      numberCard('clock', formatNumber(visits.days), 'OPD days', 'yellow'),
    ])}
    ${card(
      'stethoscope',
      'OPD summary by month',
      'As reported at the top of each month',
      monthlyTable('OPD', months, ['Total OPD consultations', 'Average daily consultations', 'Total OPD admissions', 'OPD days']),
      true
    )}
    ${card(
      'stethoscope',
      'Services Rendered',
      'All services, ' + periodLabel(months),
      opdServicesTable(months),
      true
    )}`;
}

// ER page, "Hospital ER Statistics Summary"
function erPage() {
  const months = chosenMonths('ER');
  if (!months.length) return noDataMessage('ER');
  const s = data.sum.ER;
  const visits = visitSummary('ER', months);
  const ranked = [...visits.byService].sort((a, b) => b.patients - a.patients);
  const picked = visits.byService.find((x) => x.name === selectedDepartment) || null;
  const averageDaily = months.length === 1 ? s.avg_daily[months[0]] : visits.perDay;

  return `
    ${banner('erCensus', 'Emergency Room', 'ER Census and Admissions', 'Hospital ER Statistics Summary')}
    ${row(
      keyPoints([
        `Approximately <b>${formatNumber(averageDaily)}</b> patients were seen in the ER each day.`,
        `<b>${formatPercent(visits.admittedShare)}</b> were admitted, while the rest were treated and sent home, left without being seen, died, or were transferred/referred elsewhere.`,
        picked
          ? `<b>${picked.name}</b> handled ${formatNumber(picked.patients)} ER patients (<b>${formatPercent(picked.patients / visits.patients)}</b> of all).`
          : `${joinList(ranked.slice(0, 3).map((x) => `<b>${x.name}</b>`))} handled the highest number of ER patients.`,
      ]),
      card(
        'ambulance',
        picked ? `${picked.name}: ER patients per month` : 'ER patients per month',
        periodLabel(MONTHS_WITH_DATA.ER),
        lineChart(
          MONTHS_WITH_DATA.ER,
          MONTHS_WITH_DATA.ER.map((m) => (picked ? data.svc.ER[picked.name][m] : s.patients[m])),
          { color: COLOR.red, label: picked ? picked.name : 'ER patients', unit: 'Number of patients' }
        )
      )
    )}
    ${numberCards([
      numberCard('ambulance', formatNumber(visits.patients), 'Total ER patients', 'red'),
      numberCard('ambulance', formatNumber(averageDaily), 'Average daily ER patients', 'red'),
      numberCard('bed', formatNumber(visits.admissions), 'Total ER admissions', 'red'),
    ])}
    ${card(
      'ambulance',
      'ER summary by month',
      'As reported at the top of each month',
      monthlyTable('ER', months, ['Total ER patients', 'Average daily ER patients', 'Total ER admissions']),
      true
    )}
    ${card(
      'ambulance',
      'Services Rendered by Department',
      'All departments, ' + periodLabel(months),
      erServicesTable(months),
      true
    )}`;
}

// In-patient leading causes
function ipCausesPage() {
  if (!RAW) return noRawMessage();
  const months = codedMonths('ip', chosenMonths('inpatient'));
  if (!months.length) {
    return `<div class="note">Diagnosis for ${MONTHS[selectedPeriod]} have not been coded yet. Please select another month or "All months".</div>`;
  }
  const key = selectedDepartment === 'all' ? 'All departments' : selectedDepartment;
  const admissions = topItems(RAW.ip.causes[key], months);
  const deaths = topItems(RAW.ip.deaths[key], months);
  const deathsOf = (name) => sumMonths((RAW.ip.causeDeaths[key] || {})[name] || [], months);

  return `
    ${banner('inpatientCauses', 'Inpatient', 'Leading Causes of Admission and Death', 'Principal diagnosis (ICD-10) of discharged patients')}
    ${row(
      keyPoints([
        admissions.length
          ? inFocus(`the leading cause of admission was <b>${admissions[0].name}</b>.`)
          : inFocus(`no diagnosis were coded for this period.`),
        deaths.length
          ? `The leading cause of death was <b>${deaths[0].name}</b>.`
          : `There were no deaths in this period.`,
        `Normal deliveries and healthy newborns are excluded, so the list shows illnesses and injuries only.`,
      ]),
      card(
        'heart',
        'Top 10 causes of death',
        focusLabel() + ', ' + periodLabel(months),
        deaths.length
          ? barChart(
              deaths.map((d) => ({ name: d.name, value: d.count, color: COLOR.red })),
              { wideLabels: true }
            )
          : '<p>There were no deaths in this period.</p>'
      )
    )}
    ${card(
      'book',
      'Top 10 causes of admission',
      'Case fatality rate = deaths from the diagnosis ÷ patients with the diagnosis',
      table(
        ['Diagnosis', 'Patients', 'Deaths', 'Case fatality rate'],
        admissions.map((a, i) => [
          `${i + 1}. ${a.name}`,
          formatNumber(a.count),
          formatNumber(deathsOf(a.name)),
          formatPercent(deathsOf(a.name) / a.count),
        ])
      ),
      true
    )}`;
}

// In-patient profile: age, sex, payment, length of stay and operations
function ipProfilePage() {
  if (!RAW) return noRawMessage();
  const months = chosenMonths('inpatient');
  if (!months.length) return noDataMessage('Inpatient');
  const p = RAW.ip;
  const patients = sumMonths(p.records, months);
  const share = (series) => sumMonths(series, months) / patients;
  const ageCount = (group) =>
    sumMonths(p.ageSex[group].male, months) + sumMonths(p.ageSex[group].female, months);
  const operations = sumMonths(p.surgery.Major, months) + sumMonths(p.surgery.Minor, months);
  const losBands = Object.entries(p.losBands).map(([band, series]) => ({
    name: band,
    value: sumMonths(series, months),
  }));
  const payment = Object.entries(p.payment).map(([name, series]) => ({
    name,
    value: sumMonths(series, months),
  }));

  return `
    ${banner('profile', 'Inpatient', 'Patient Profile and Procedures', 'Age, sex, payment class, length of stay and operations')}
    ${row(
      keyPoints([
        `Most inpatients were infants, women aged 20–44 (mostly for obstetric deliveries), and older adults.`, // typed by hand: check after each update
        `<b>${formatPercent(operations / patients)}</b> of inpatients underwent an operation.`,
        `Most patients belonged to the service (charity) classification, and nearly all had a PhilHealth record.`, // typed by hand: check after each update
      ]),
      card('people', 'Age and sex', 'Share of discharged patients, ' + periodLabel(months), pyramid(p.ageSex, months))
    )}
    ${numberCards([
      numberCard('people', formatPercent(ageCount('65+') / patients), 'Aged 65 and older'),
      numberCard('baby', formatPercent(ageCount('<1') / patients), 'Infants under 1 year', 'yellow'),
      numberCard('people', formatPercent(share(p.seniors)), 'With senior citizen discount'),
      numberCard('people', formatPercent(share(p.pwd)), 'With PWD discount'),
      numberCard('hospital', formatPercent(share(p.phic)), 'With a PhilHealth record'),
    ])}
    ${row(
      card('hospital', 'Payment class', 'Number of patients, ' + periodLabel(months), barChart(payment)),
      card('clock', 'Length of stay', 'Number of patients, ' + periodLabel(months), barChart(losBands))
    )}
    ${card(
      'hospital',
      'Operations',
      formatNumber(operations) + ' patients with an operation, ' + periodLabel(months),
      barChart([
        { name: 'Major', value: sumMonths(p.surgery.Major, months), color: COLOR.red },
        { name: 'Minor', value: sumMonths(p.surgery.Minor, months), color: COLOR.yellow },
        { name: 'Emergency', value: sumMonths(p.surgery.Emergency, months), color: COLOR.red },
        { name: 'Elective (planned)', value: sumMonths(p.surgery.Elective, months), color: COLOR.green },
      ]),
      true
    )}`;
}

// OPD patients: unique patients, repeat visits, age and sex, and leading causes
function opdPatientsPage() {
  if (!RAW) return noRawMessage();
  const months = chosenMonths('OPD');
  if (!months.length) return noDataMessage('OPD');
  const o = RAW.opd;
  const allMonths = months.length === MONTHS_WITH_DATA.OPD.length;
  const visits = sumMonths(o.counted, months);
  const patients = allMonths ? o.uniquePatients : sumMonths(o.uniqueByMonth, months);
  const diagnosis = topItems(o.causes, codedMonths('opd', months));
  const contacts = topItems(o.contacts, codedMonths('opd', months), 6);
  const perPatient = Object.entries(o.visitsPerPatient);
  const once = o.visitsPerPatient['1'] / o.uniquePatients;

  return `
    ${banner('opdPatients', 'Outpatient (OPD)', 'Patients and Leading Causes', 'Number of individual patients, return visits and diagnosis')}
    ${row(
      keyPoints([
        `From ${monthsRange(monthsWithRaw('OPD'))}, <b>${formatPercent(once)}</b> of patients visited only once.`,
        `Patients with 12 or more visits were mostly undergoing dialysis or cancer treatment.`, // typed by hand: check after each update
        diagnosis.length > 1
          ? `The leading diagnoses were <b>${diagnosis[0].name}</b> and <b>${diagnosis[1].name}</b>.`
          : ``,
      ]),
      card('people', 'Age and sex', 'Share of OPD visits, ' + periodLabel(months), pyramid(o.ageSex, months))
    )}
    ${numberCards([
      numberCard('people', formatNumber(patients), 'Individual patients', 'yellow'),
      numberCard('stethoscope', formatNumber(visits), 'Visits', 'yellow'),
      numberCard('chart', formatNumber(visits / patients), 'Visits per patient', 'yellow'),
      numberCard('stethoscope', formatNumber(sumMonths(o.referredWithin, months)), 'Referred to another clinic', 'yellow'),
    ])}
    ${row(
      card(
        'book',
        'Top 10 diagnosis',
        'Illnesses and injuries, ' + periodLabel(months),
        barChart(
          diagnosis.map((d) => ({ name: d.name, value: d.count, color: COLOR.darkGreen })),
          { wideLabels: true }
        )
      ),
      card(
        'chart',
        'Number of visits per patient',
        'Patients, ' + monthsRange(monthsWithRaw('OPD'), '–') + ' (12 = 12 or more visits)',
        columnChart(
          perPatient.map(([k]) => (k === '12' ? '12+' : k)),
          perPatient.map(([, v]) => v),
          {
            color: COLOR.yellow,
            xLabel: 'Number of visits per patient',
            yLabel: 'Number of patients',
            legend: 'Number of patients',
          }
        )
      )
    )}
    ${card(
      'clock',
      'Leading reasons for follow-up visits',
      'Follow-ups, dialysis, rehabilitation and check-ups (ICD-10 Z codes), ' + periodLabel(months),
      barChart(
        contacts.map((c) => ({ name: c.name, value: c.count, color: COLOR.grey })),
        { wideLabels: true }
      ),
      true
    )}`;
}

// ER triage, waiting time, length of stay and disposition
function erFlowPage() {
  if (!RAW) return noRawMessage();
  const months = chosenMonths('ER');
  if (!months.length) return noDataMessage('ER');
  const e = RAW.er;
  const patients = sumMonths(e.records, months);
  const single = months.length === 1;
  const waitMedian = single ? e.waitMedian[months[0]] : e.waitMedianAll;
  const stayMedian = single ? e.stayMedian[months[0]] : e.stayMedianAll;
  const seenIn30 = sumMonths(e.waitWithin30, months) / sumMonths(e.waitRecorded, months);
  const over4h = sumMonths(e.stayOver4h, months) / patients;
  const over6h = sumMonths(e.stayOver6h, months) / patients;
  const triage = Object.entries(e.triage)
    .map(([level, t]) => ({
      level,
      patients: sumMonths(t.patients, months),
      admitted: sumMonths(t.admitted, months),
      died: sumMonths(t.died, months),
    }))
    .sort((a, b) => b.patients - a.patients);
  const largestLevel = Math.max(...triage.map((t) => t.patients));

  // Disposition: same categories and wording as the ER workbook
  const DISPOSITIONS = [
    ['ABSC', 'ABSC'],
    ['ADMIT', 'ADMIT'],
    ['DAMA', 'DAMA'],
    ['DIED', 'DIED'],
    ['OWC', 'OWC'],
    ['REFAD', 'REFAD'],
    ['REFER', 'REFER'],
    ['RTAM', 'RTAM'],
    ['TRANS', 'TRANS'],
    ['TRASH', 'TRASH'],
    ['TTOF', 'TTOF'],
    ['UNKNOWN', 'UNKNOWN'],
  ];

  // Disposition numbers come from the ER workbook's monthly sheets (via er_services.js)
  const count = (code) => {
    const key = Object.keys(ER_DISPOSITION).find((k) => k.toUpperCase() === code);
    return key ? sumMonths(ER_DISPOSITION[key] || [], months) : 0;
  };
  const disposition = DISPOSITIONS.map(([label, code]) => ({ name: label, count: count(code) }));
  disposition.sort((a, b) => b.count - a.count);
  const hours = [...Array(24).keys()].map((h) => String(h).padStart(2, '0'));

  return `
    ${banner('erFlow', 'Emergency Room', 'Triage and Patient Flow', 'Urgency on arrival, waiting time, length of ER stay and disposition')}
    ${handTypedNote()}
    ${row(
      keyPoints([
        `Half of ER patients were seen by a doctor within <b>${formatNumber(waitMedian)} minutes</b>.`,
        `Patients with higher triage urgency had higher admission rates.`, // typed by hand: check after each update
        `A total of <b>${formatNumber(count('REFAD'))}</b> patients refused the recommended hospital admission.`,
        `ER arrivals were highest in the late afternoon and on Sundays.`, // typed by hand: check after each update
      ]),
      card('people', 'Age and sex', 'Share of ER patients, ' + periodLabel(months), pyramid(e.ageSex, months))
    )}
    ${numberCards([
      numberCard('clock', formatNumber(waitMedian) + ' min', 'Median waiting time', 'red'),
      numberCard('clock', formatPercent(seenIn30), 'Seen within 30 minutes', 'red'),
      numberCard('ambulance', hoursMinutes(stayMedian), 'Median length of ER stay', 'red'),
      numberCard('ambulance', formatPercent(over4h), 'Stayed longer than 4 hours', 'red'),
      numberCard('ambulance', formatPercent(over6h), 'Stayed longer than 6 hours', 'red'),
    ])}
    ${card(
      'ambulance',
      'Triage level, admission and death',
      periodLabel(months),
      table(
        ['Triage level', 'Patients', 'Share', 'Admitted', 'Admission rate', 'Died in the ER', 'Death rate'],
        triage.map((t) => [
          t.level,
          barCell(t.patients / largestLevel, formatNumber(t.patients), COLOR.red),
          formatPercent(t.patients / patients),
          formatNumber(t.admitted),
          formatPercent(t.admitted / t.patients),
          formatNumber(t.died),
          formatPercent(t.died / t.patients),
        ])
      ),
      true
    )}
    ${card(
      'ambulance',
      'Disposition',
      'How patients left the ER, ' + periodLabel(months) + ' · total ' + formatNumber(sum(disposition.map((d) => d.count))),
      barChart(disposition.map((d) => ({ name: d.name, value: d.count, color: COLOR.red }))),
      true
    )}
    ${row(
      card(
        'clock',
        'Arrivals by hour of the day',
        'All ER patients, ' + monthsRange(monthsWithRaw('ER'), '–'),
        columnChart(hours, e.byHour, {
          color: COLOR.red,
          every: 3,
          xLabel: 'Hour of arrival',
          yLabel: 'Number of ER patients',
          legend: 'ER patients',
        })
      ),
      card(
        'clock',
        'Arrivals by day of the week',
        'All ER patients, ' + monthsRange(monthsWithRaw('ER'), '–'),
        columnChart(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], e.byWeekday, {
          color: COLOR.red,
          xLabel: 'Day of the week',
          yLabel: 'Number of ER patients',
          legend: 'ER patients',
        })
      )
    )}`;
}

// ER leading causes
function erCausesPage() {
  if (!RAW) return noRawMessage();
  const months = codedMonths('er', chosenMonths('ER'));
  if (!months.length) return noDataMessage('ER');
  const causes = topItems(RAW.er.causes, months);
  const deaths = topItems(RAW.er.deaths, months);

  return `
    ${banner('erCauses', 'Emergency Room', 'Leading Causes of ER Visits', 'Diagnosis (ICD-10) of ER patients')}
    ${row(
      keyPoints([
        `The leading cause of ER visits was <b>${causes[0].name}</b>.`,
        `Injuries, infections, and gastrointestinal disorders accounted for most of the top 10 causes.`, // typed by hand: check after each update
        `Heart disease was the leading diagnosis among patients who died in the ER.`, // typed by hand: check after each update
      ]),
      card(
        'book',
        'Top 10 causes of ER visits',
        'Illnesses and injuries, ' + periodLabel(months),
        barChart(
          causes.map((c) => ({ name: c.name, value: c.count, color: COLOR.red })),
          { wideLabels: true }
        )
      )
    )}
    ${card(
      'heart',
      'Top 10 diagnosis of patients who died in the ER',
      periodLabel(months),
      barChart(
        deaths.map((d) => ({ name: d.name, value: d.count, color: COLOR.red })),
        { wideLabels: true }
      ),
      true
    )}`;
}

/*
 * 6. MENU AND START-UP
 * The list of pages (the menu on the left), the Year / Month / Department
 * dropdowns, and the code that starts everything. To rename a menu item, change
 * the second word in its line in the PAGES list below. Please don't change the
 * rest of this part.
 */

// THE MENU. One line per page: ['web address', 'MENU NAME', 'group', page]
// Rename a menu item: change only the MENU NAME in quotes (the second one).
// Don't change the web address or the last word, or the page will stop opening.
const PAGES = [
  ['overview', 'Overview', '', overviewPage],
  ['ip-census', 'Census by Department', 'Inpatient', censusPage],
  ['ip-occupancy', 'Bed Occupancy Rate', 'Inpatient', occupancyPage],
  ['ip-turnover', 'Bed Turnover Interval', 'Inpatient', turnoverPage],
  ['ip-mortality', 'Mortality Rate', 'Inpatient', mortalityPage],
  ['ip-infection', 'Hospital-Acquired Infections', 'Inpatient', infectionPage],
  ['ip-causes', 'Leading Causes of Admission and Death', 'Inpatient', ipCausesPage],
  ['ip-outcomes', 'Patient Disposition and Length of Stay', 'Inpatient', outcomesPage],
  ['ip-deliveries', 'Obstetric Deliveries', 'Inpatient', deliveriesPage],
  ['ip-profile', 'Patient Profile and Procedures', 'Inpatient', ipProfilePage],
  [
    'ip-origin',
    'Patient Origin',
    'Inpatient',
    () =>
      demographicsPage('Inpatient', 'inpatient', 'Inpatient', 'inpatients'),
  ],
  ['opd-census', 'OPD Census and Admissions', 'Outpatient (OPD)', opdPage],
  ['opd-patients', 'Patients and Leading Causes', 'Outpatient (OPD)', opdPatientsPage],
  [
    'opd-origin',
    'Patient Origin',
    'Outpatient (OPD)',
    () =>
      demographicsPage('OPD', 'OPD', 'Outpatient (OPD)', 'OPD patients'),
  ],
  ['er-census', 'ER Census and Admissions', 'Emergency Room', erPage],
  ['er-flow', 'Triage and Patient Flow', 'Emergency Room', erFlowPage],
  ['er-causes', 'Leading Causes of ER Visits', 'Emergency Room', erCausesPage],
  [
    'er-origin',
    'Patient Origin',
    'Emergency Room',
    () =>
      demographicsPage('ER', 'ER', 'Emergency Room', 'ER patients'),
  ],
];

const GROUP_ICONS = {
  Inpatient: 'bed',
  'Outpatient (OPD)': 'stethoscope',
  'Emergency Room': 'ambulance',
  Reference: 'book',
};

function drawMenu(currentPage) {
  let html = '';
  let lastGroup = '';
  for (const [address, label, group] of PAGES) {
    if (group && group !== lastGroup) {
      html += `<div class="menu-group">${icon(GROUP_ICONS[group])} ${group}</div>`;
      lastGroup = group;
    }
    html += `<a class="menu-link ${address === currentPage ? 'active' : ''}" href="#${address}">${label}</a>`;
  }
  document.getElementById('menu-links').innerHTML = html;
}

// Which departments appear in the Department dropdown on each page.
// You normally don't need to touch this.
const DEPARTMENT_FILTER = {
  'ip-census': () => [...DEPARTMENTS, 'Well Babies'],
  'ip-occupancy': () => DEPARTMENTS,
  'ip-turnover': () => DEPARTMENTS,
  'ip-mortality': () => DEPARTMENTS,
  'ip-infection': () => DEPARTMENTS.filter((d) => d !== 'Gynecology'), // no infection data
  'ip-outcomes': () => [...DEPARTMENTS, 'Well Babies'],
  'opd-census': () => Object.keys(data.svc.OPD).filter((s) => isShown(s) && sum(data.svc.OPD[s]) > 0),
  'er-census': () => Object.keys(data.svc.ER).filter((s) => isShown(s) && sum(data.svc.ER[s]) > 0),
  'ip-causes': () => (RAW ? Object.keys(RAW.ip.causes).filter((d) => d !== 'All departments') : []),
};

// Fills the Year and Month filters
function drawPeriodPicker() {
  // The Year dropdown lists every year in js/years.js. Choosing one reloads the page for that year.
  const years = YEARS.map(String).includes(String(data.year)) ? YEARS : [data.year, ...YEARS];
  const yearPicker = document.getElementById('year');
  yearPicker.innerHTML = years.map((y) => `<option value="${y}">${y}</option>`).join('');
  yearPicker.value = String(data.year);
  const options = ['<option value="ytd">All months</option>'];
  MONTHS.forEach((month, i) => {
    const hasData = MONTHS_WITH_DATA.inpatient.includes(i) || MONTHS_WITH_DATA.OPD.includes(i);
    if (hasData) options.push(`<option value="${i}">${month}</option>`);
  });
  const picker = document.getElementById('period');
  picker.innerHTML = options.join('');
  picker.value = String(selectedPeriod);
}

// Fills the Department filter for the page, or hides it when the page has none
function drawDepartmentPicker(address) {
  const list = DEPARTMENT_FILTER[address] ? DEPARTMENT_FILTER[address]() : [];
  if (!list.includes(selectedDepartment)) selectedDepartment = 'all';
  const allLabel = address.startsWith('opd') ? 'All services' : 'All departments';
  document.getElementById('department-picker').style.display = list.length ? '' : 'none';
  const picker = document.getElementById('department');
  picker.innerHTML = [`<option value="all">${allLabel}</option>`]
    .concat(list.map((d) => `<option value="${d}">${d}</option>`))
    .join('');
  picker.value = selectedDepartment;
}

// Shows the page named in the address bar (for example #ip-occupancy)
function showPage() {
  const address = location.hash.slice(1) || 'overview';
  const page = PAGES.find((p) => p[0] === address) || PAGES[0];
  const [, label, group, drawPage] = page;
  document.getElementById('page-group').textContent = group || 'BGHMC Census';
  document.getElementById('page-title').textContent = label;
  drawDepartmentPicker(page[0]);
  document.getElementById('content').innerHTML = yearCheckNote() + drawPage();
  drawMenu(page[0]);
  document.getElementById('sidebar').classList.remove('open');
  window.scrollTo(0, 0);
}

document.getElementById('year').addEventListener('change', (event) => {
  location.href = location.pathname + '?year=' + event.target.value + location.hash;
});
document.getElementById('period').addEventListener('change', (event) => {
  selectedPeriod = event.target.value === 'ytd' ? 'ytd' : Number(event.target.value);
  showPage();
});
document.getElementById('department').addEventListener('change', (event) => {
  selectedDepartment = event.target.value;
  const scroll = window.scrollY;
  showPage();
  window.scrollTo(0, scroll); // stay where you were on the page
});
document.getElementById('menu-button').addEventListener('click', () => {
  if (window.innerWidth > 860) {
    document.body.classList.toggle('collapsed'); // big screen: hide or show the menu
  } else {
    document.getElementById('sidebar').classList.toggle('open'); // phone: open or close the menu
  }
});
window.addEventListener('hashchange', showPage);

// Tooltip for chart dots and bars
const tooltip = document.createElement('div');
tooltip.style.cssText =
  'position:fixed;z-index:9999;display:none;pointer-events:none;background:#1f2d25;color:#fff;' +
  'padding:6px 10px;border-radius:6px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.25)';
document.body.appendChild(tooltip);
document.addEventListener('mousemove', (event) => {
  const target = event.target.closest ? event.target.closest('[data-tip]') : null;
  if (!target) {
    tooltip.style.display = 'none';
    return;
  }
  tooltip.textContent = target.getAttribute('data-tip');
  tooltip.style.display = 'block';
  tooltip.style.left = Math.min(event.clientX + 14, window.innerWidth - tooltip.offsetWidth - 8) + 'px';
  tooltip.style.top = event.clientY - 38 + 'px';
});

drawPeriodPicker();
showPage();