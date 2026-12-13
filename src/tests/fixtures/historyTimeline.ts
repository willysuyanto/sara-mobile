import type { HistoryEvent } from '@/hooks/domain/history/schema';

const MINUTE_MILLISECONDS = 60_000;
const HOUR_MILLISECONDS = 3_600_000;
const DAY_MILLISECONDS = 86_400_000;

export const historyFixture = (now = new Date()): HistoryEvent[] => [
  {
    actorSource: 'MANUAL',
    eventType: 'ACTIVITY_COMPLETED',
    id: 'ACTIVITY:1',
    idAktivitas: 1,
    occurredAt: new Date(now.getTime() - MINUTE_MILLISECONDS).toISOString(),
    source: 'ACTIVITY',
    title: 'Review materi APPL',
  },
  {
    actorSource: 'NLP_CONFIRM',
    eventType: 'ACTIVITY_CREATED',
    id: 'ACTIVITY:2',
    idAktivitas: 2,
    occurredAt: new Date(now.getTime() - HOUR_MILLISECONDS).toISOString(),
    source: 'ACTIVITY',
    title: 'Belajar algoritma',
  },
  {
    actorSource: 'SYSTEM',
    eventType: 'REMINDER_DUE',
    id: 'REMINDER:3',
    idAktivitas: 3,
    occurredAt: new Date(now.getTime() - DAY_MILLISECONDS).toISOString(),
    source: 'REMINDER',
    title: 'Meeting kelompok',
  },
];
