import type { PlanCardData } from './components/PlanCard';
import type { TFunction } from 'i18next';

import type { PlannerDraft } from '@/hooks/domain/planner/schema';

const MILLISECONDS_PER_MINUTE = 60_000;

export function formatPlan(
  id: string,
  draft: PlannerDraft,
  timeZone: string,
  locale: string,
  t: TFunction<'saramobile'>,
): PlanCardData {
  const minutes =
    draft.waktuMulai && draft.reminderTriggerAt
      ? Math.round(
          (Date.parse(draft.waktuMulai) - Date.parse(draft.reminderTriggerAt)) /
            MILLISECONDS_PER_MINUTE,
        )
      : undefined;
  return {
    id,
    notes: draft.catatan ?? undefined,
    reminder: draft.reminderTriggerAt
      ? minutes === 0
        ? t('planning.api.remindAtStart')
        : t('planning.reminder', {
            minutes,
            time: new Intl.DateTimeFormat(locale, {
              hour: '2-digit',
              hourCycle: 'h23',
              minute: '2-digit',
              timeZone,
            }).format(new Date(draft.reminderTriggerAt)),
          })
      : t('planning.api.noReminder'),
    schedule: draft.waktuMulai
      ? formatPlannerTime(draft.waktuMulai, timeZone, locale)
      : t('planning.api.unscheduled'),
    title: draft.namaAktivitas,
  };
}
export function formatPlannerTime(
  value: string,
  timeZone: string,
  locale: string,
  compact = false,
) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    month: 'short',
    timeZone,
    timeZoneName: 'short',
    ...(compact ? {} : { weekday: 'long', year: 'numeric' }),
  }).format(new Date(value));
}
