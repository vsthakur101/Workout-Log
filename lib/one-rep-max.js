export const LIFTS = [
  { key: 'squat', name: 'Squat' },
  { key: 'bench', name: 'Bench press' },
  { key: 'deadlift', name: 'Deadlift' }
];

// Tests fall every 3 months after this date: 18 Mar, 18 Jun, 18 Sep, 18 Dec.
export const CYCLE_START = '2026-12-18';
const CYCLE_MONTHS = 3;
const REMIND_DAYS_BEFORE = 3;
// A max logged up to this many days before the test date counts for that test.
const EARLY_DAYS = 14;
const DAY_MS = 86400000;

const toTime = date => Date.parse(date + 'T00:00:00Z');
const toDate = time => new Date(time).toISOString().slice(0, 10);
const addDays = (date, days) => toDate(toTime(date) + days * DAY_MS);

export function isValidDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = toTime(date);
  return Number.isFinite(time) && toDate(time) === date;
}

export function testDate(cycle, start = CYCLE_START) {
  const [year, month, day] = start.split('-').map(Number);
  const target = month - 1 + cycle * CYCLE_MONTHS;
  const lastDay = new Date(Date.UTC(year, target + 1, 0)).getUTCDate();
  return toDate(Date.UTC(year, target, Math.min(day, lastDay)));
}

// The next test that still has lifts to log. `remind` turns on 3 days before the test date and
// stays on until all three lifts are logged or the following test's reminder takes over.
export function nextTest(maxes, today, start = CYCLE_START) {
  let cycle = 1;
  while (addDays(testDate(cycle + 1, start), -REMIND_DAYS_BEFORE) <= today) cycle++;
  for (;; cycle++) {
    const date = testDate(cycle, start);
    const countsFrom = addDays(date, -EARLY_DAYS);
    const missing = LIFTS.filter(({ key }) => !maxes.some(max => max.lift === key && max.date >= countsFrom));
    if (!missing.length) continue;
    return {
      date, missing,
      daysLeft: Math.round((toTime(date) - toTime(today)) / DAY_MS),
      remind: today >= addDays(date, -REMIND_DAYS_BEFORE)
    };
  }
}
