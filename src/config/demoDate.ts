/**
 * Demo "today": the Saudi work week is Sunday-Thursday, so on Friday/Saturday the demo
 * data is anchored to the last working day (Thursday). Only used in the demo build.
 */
export const IS_DEMO_BUILD = import.meta.env.MODE === 'demo';
const WEEKEND_DAYS = [5, 6];

const keyOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function demoTodayDate(): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (!IS_DEMO_BUILD) return d;
  while (WEEKEND_DAYS.includes(d.getDay())) d.setDate(d.getDate() - 1);
  return d;
}

export const demoTodayKey = (): string => keyOf(demoTodayDate());

/** Working-day offset from demo today (skips Friday/Saturday). */
export function demoWorkDayKey(offset: number): string {
  const d = demoTodayDate();
  const step = offset < 0 ? -1 : 1;
  let left = Math.abs(offset);
  while (left > 0) {
    d.setDate(d.getDate() + step);
    if (!WEEKEND_DAYS.includes(d.getDay())) left -= 1;
  }
  return keyOf(d);
}
