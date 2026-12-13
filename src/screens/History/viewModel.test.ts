/* eslint-disable no-magic-numbers -- fixed local dates keep the day labels deterministic */
import type { HistoryEvent } from '@/hooks/domain/history/schema';
import i18n from '@/translations';

import { buildHistory } from './viewModel';

const NOW = new Date(2026, 11, 13, 10, 0);
const TODAY = new Date(2026, 11, 13, 9, 45).toISOString();
const TODAY_EARLIER = new Date(2026, 11, 13, 8, 20).toISOString();
const YESTERDAY = new Date(2026, 11, 12, 19, 30).toISOString();
const LAST_MONTH = new Date(2026, 10, 1, 8, 0).toISOString();

const events: HistoryEvent[] = [
  {
    actorSource: 'MANUAL',
    eventType: 'ACTIVITY_COMPLETED',
    id: 'ACTIVITY:1',
    idAktivitas: 1,
    occurredAt: TODAY,
    source: 'ACTIVITY',
    title: 'Review materi APPL',
  },
  {
    actorSource: 'NLP_CONFIRM',
    eventType: 'REMINDER_DUE',
    id: 'REMINDER:2',
    idAktivitas: 2,
    occurredAt: TODAY_EARLIER,
    source: 'REMINDER',
    title: 'Belajar algoritma',
  },
  {
    actorSource: 'UNKNOWN',
    eventType: 'ACTIVITY_CREATED',
    id: 'ACTIVITY:3',
    idAktivitas: 3,
    occurredAt: YESTERDAY,
    source: 'ACTIVITY',
    title: 'Meeting kelompok',
  },
  {
    actorSource: 'SYSTEM',
    eventType: 'ACTIVITY_DELETED',
    id: 'ACTIVITY:4',
    idAktivitas: 4,
    occurredAt: LAST_MONTH,
    source: 'ACTIVITY',
    title: 'Tugas lama',
  },
];

const t = i18n.getFixedT('id-ID');

describe('buildHistory', () => {
  it('groups events by local day and maps actor and action', () => {
    const groups = buildHistory(events, 'all', 'id-ID', NOW, t);

    expect(groups.map((group) => group.label)).toEqual([
      'Hari ini · 13 Des',
      'Kemarin · 12 Des',
      '1 Nov',
    ]);
    expect(
      groups[0].entries.map(
        ({ action, actor, time }) => `${actor}:${action}:${time}`,
      ),
    ).toEqual(['user:completed:09.45', 'sara:reminder:08.20']);
    expect(groups[1].entries[0]).toMatchObject({
      action: 'scheduled',
      actor: 'sara',
      title: 'Meeting kelompok',
    });
    expect(groups[2].entries[0]).toMatchObject({ action: 'deleted' });
  });

  it('keeps only the selected actor', () => {
    const groups = buildHistory(events, 'user', 'id-ID', NOW, t);

    expect(groups).toHaveLength(1);
    expect(groups[0].entries).toHaveLength(1);
    expect(groups[0].entries[0].title).toBe('Review materi APPL');
  });
});
