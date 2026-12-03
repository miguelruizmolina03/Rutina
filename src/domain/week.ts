/* Semanas de lunes a domingo, con fechas locales YYYY-MM-DD. */
import { fromLocalDate, isoWeekday, localDate } from './sessions';

export const addDays = (date: string, n: number): string => {
  const d = fromLocalDate(date);
  d.setDate(d.getDate() + n);
  return localDate(d);
};

/** Lunes de la semana de esa fecha. */
export const weekStart = (date: string): string => addDays(date, 1 - isoWeekday(fromLocalDate(date)));

/** Las 7 fechas (lunes a domingo) de la semana de esa fecha. */
export const weekDates = (date: string): string[] => {
  const monday = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};

export const isDate = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
