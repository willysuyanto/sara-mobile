/* eslint-disable unicorn/no-null -- Match nullable API fields. */
import type {
  PlannerBatch,
  PlannerPreview,
  PlannerSource,
  SavedPlan,
} from '@/hooks/domain/planner/schema';

export const plannerIds = {
  batch: '33333333-3333-4333-8333-333333333333',
  conversation: '11111111-1111-4111-8111-111111111111',
  firstItem: '44444444-4444-4444-8444-444444444444',
  interpretation: '22222222-2222-4222-8222-222222222222',
  nextInterpretation: '77777777-7777-4777-8777-777777777777',
  secondItem: '55555555-5555-4555-8555-555555555555',
};
export const plannerCommand = 'Jadwalkan belajar algoritma besok pukul 10.00';
export const plannerBatchCommand =
  'Buat jadwal: kuliah besok pukul 08.00; belajar besok pukul 19.00';
const DRAFT_TTL = 900_000;
export const plannerSavedFixture: SavedPlan = {
  activity: {
    catatan: 'Bawa buku & slide',
    idAktivitas: 42,
    namaAktivitas: 'Belajar algoritma',
    waktuMulai: '2030-01-02T03:00:00Z',
  },
  reminder: {
    idAktivitas: 42,
    idReminder: 17,
    status: 'PENDING',
    triggerAt: '2030-01-02T02:45:00Z',
  },
};
export const plannerMediaFixture: PlannerSource = {
  kind: 'document',
  mime: 'application/pdf',
  name: 'Lecture notes.pdf',
  size: 8,
  uri: '/cache/sara-planner-notes.pdf',
};

export function plannerBatchFixture(): PlannerBatch {
  const preview = plannerPreviewFixture();
  return {
    activities: [
      {
        conflictingItemIds: [],
        conflicts: [],
        issues: [],
        itemId: plannerIds.firstItem,
        missingFields: [],
        sourceText: 'kuliah besok pukul 08.00',
        state: 'READY',
        structuredDraft: {
          ...preview.structuredDraft,
          namaAktivitas: 'Kuliah',
          reminderTriggerAt: null,
          waktuMulai: '2030-01-02T01:00:00Z',
        },
      },
      {
        conflictingItemIds: [],
        conflicts: [],
        issues: [],
        itemId: plannerIds.secondItem,
        missingFields: [],
        sourceText: 'belajar besok pukul 19.00',
        state: 'READY',
        structuredDraft: {
          ...preview.structuredDraft,
          namaAktivitas: 'Belajar',
          reminderTriggerAt: null,
          waktuMulai: '2030-01-02T12:00:00Z',
        },
      },
    ],
    expiresAt: preview.expiresAt,
    id: plannerIds.batch,
    referenceAt: preview.referenceAt,
    state: 'PENDING',
    timeZone: 'Asia/Jakarta',
  };
}
export function plannerPreviewFixture(
  overrides: Partial<PlannerPreview> = {},
): PlannerPreview {
  return {
    conflicts: [],
    expiresAt: new Date(Date.now() + DRAFT_TTL).toISOString(),
    id: plannerIds.interpretation,
    issues: [],
    missingFields: [],
    referenceAt: new Date().toISOString(),
    state: 'READY',
    structuredDraft: {
      catatan: 'Bawa buku & slide',
      idKegiatan: null,
      namaAktivitas: 'Belajar algoritma',
      reminderTriggerAt: '2030-01-02T02:45:00Z',
      waktuMulai: '2030-01-02T03:00:00Z',
    },
    timeZone: 'Asia/Jakarta',
    ...overrides,
  };
}
