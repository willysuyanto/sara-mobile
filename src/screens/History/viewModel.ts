import type { TFunction } from 'i18next';

import { subDays } from 'date-fns';

import type {
  HistoryAction,
  HistoryActor,
  HistoryEvent,
  HistoryFilter,
  HistoryRow,
} from '@/hooks/domain/history/schema';

import { formatDateKey, formatDateShort, formatTimeShort } from '@/utils/date';

export type HistoryGroup = {
  readonly entries: readonly HistoryRow[];
  readonly id: string;
  readonly label: string;
};

const ACTIONS: Record<HistoryEvent['eventType'], HistoryAction> = {
  ACTIVITY_CANCELLED: 'cancelled',
  ACTIVITY_COMPLETED: 'completed',
  ACTIVITY_CREATED: 'scheduled',
  ACTIVITY_DELETED: 'deleted',
  ACTIVITY_UPDATED: 'rescheduled',
  REMINDER_DUE: 'reminder',
};

const actorOf = (source: HistoryEvent['actorSource']): HistoryActor =>
  source === 'MANUAL' ? 'user' : 'sara';

export function buildHistory(
  events: readonly HistoryEvent[],
  filter: HistoryFilter,
  language: string,
  now: Date,
  t: TFunction,
): HistoryGroup[] {
  const groups: { date: Date; entries: HistoryRow[]; id: string }[] = [];

  for (const event of events) {
    if (filter !== 'all' && actorOf(event.actorSource) !== filter) continue;

    const date = new Date(event.occurredAt);
    const id = formatDateKey(date);
    const row: HistoryRow = {
      action: ACTIONS[event.eventType],
      actor: actorOf(event.actorSource),
      id: event.id,
      time: formatTimeShort(date, language),
      title: event.title,
    };
    const last = groups.at(-1);
    if (last?.id === id) last.entries.push(row);
    else groups.push({ date, entries: [row], id });
  }

  return groups.map((group) => {
    const prefix = dayLabel(group.date, now, t);
    return {
      entries: group.entries,
      id: group.id,
      label: prefix
        ? `${prefix} · ${formatDateShort(group.date, language)}`
        : formatDateShort(group.date, language),
    };
  });
}

function dayLabel(date: Date, now: Date, t: TFunction) {
  const key = formatDateKey(date);
  if (key === formatDateKey(now)) return t('main_flow.history.groups.today');
  if (key === formatDateKey(subDays(now, 1))) {
    return t('main_flow.history.groups.yesterday');
  }
  return undefined;
}
