import {
  formatDateKey,
  formatDateShort,
  formatDay,
  formatLongDate,
  formatMonth,
  formatTimeShort,
  formatWeekdayShort,
} from './date';

const DAY = 8;
const MONTH = 9;
const YEAR = 2026;
const HOUR = 13;
const DATE = new Date(YEAR, MONTH, DAY, HOUR);

describe('date formatting', () => {
  it('formats the agenda date in upper case', () => {
    expect(formatLongDate(DATE, 'id-ID')).toBe('KAMIS, 8 OKTOBER 2026');
  });

  it('formats the upcoming tile month and day', () => {
    expect(formatMonth(DATE, 'id-ID')).toBe('OKT');
    expect(formatDay(DATE)).toBe('08');
  });

  it('formats dashboard dates with the existing date-fns locale', () => {
    expect(formatDateKey(DATE)).toBe('2026-10-08');
    expect(formatDateShort(DATE, 'id-ID')).toBe('8 Okt');
    expect(formatTimeShort(DATE, 'id-ID')).toBe('13.00');
    expect(formatWeekdayShort('2026-10-08', 'id-ID')).toBe('Kam');
  });
});
