import type { Locale } from 'date-fns';

import { format } from 'date-fns';
import { enUS, id } from 'date-fns/locale';

import { SupportedLanguages } from '@/hooks/language/schema';

const DEFAULT_LOCALE = id;

const LOCALES: Record<string, Locale> = {
  [SupportedLanguages.EN_EN]: enUS,
  [SupportedLanguages.ID_ID]: id,
};

const resolveLocale = (language: string) => LOCALES[language] ?? DEFAULT_LOCALE;

export const formatDay = (date: Date) => format(date, 'dd');

export const formatLongDate = (date: Date, language: string) =>
  format(date, 'EEEE, d MMMM yyyy', {
    locale: resolveLocale(language),
  }).toUpperCase();

export const getDeviceTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export const formatDateKey = (date: Date) => format(date, 'yyyy-MM-dd');

export const formatDateShort = (date: Date, language: string) =>
  format(date, 'd MMM', { locale: resolveLocale(language) });

export const formatActivityDate = (date: Date, language: string) =>
  format(date, 'EEEE, d MMM yyyy', { locale: resolveLocale(language) });

export const formatTimeShort = (date: Date, language: string) =>
  format(date, 'HH.mm', { locale: resolveLocale(language) });

export const formatWeekdayShort = (date: string, language: string) =>
  format(new Date(`${date}T12:00:00`), 'EEE', {
    locale: resolveLocale(language),
  });

export const formatMonth = (date: Date, language: string) =>
  format(date, 'MMM', { locale: resolveLocale(language) }).toUpperCase();
