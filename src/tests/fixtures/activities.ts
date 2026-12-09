/* eslint-disable unicorn/no-null -- API nullable fields */
import type {
  Activity,
  ActivityReminder,
} from '@/hooks/domain/activity/schema';

const DAY_MILLISECONDS = 86_400_000;
const HOUR_MILLISECONDS = 3_600_000;
const REMINDER_OFFSET_MILLISECONDS = 900_000;
const start = Date.now() + DAY_MILLISECONDS;

export const activityFixture: Activity = {
  catatan: 'Diskusi progres sprint',
  hasReminder: true,
  idAktivitas: 1,
  idKegiatan: null,
  kategori: null,
  lokasi: null,
  namaAktivitas: 'Meeting kelompok',
  prioritas: null,
  status: 'TO DO',
  waktuMulai: new Date(start).toISOString(),
  waktuSelesai: new Date(start + HOUR_MILLISECONDS).toISOString(),
};

export const reminderFixture: ActivityReminder = {
  expiresAt: null,
  idAktivitas: 1,
  idReminder: 2,
  status: 'PENDING',
  triggerAt: new Date(start - REMINDER_OFFSET_MILLISECONDS).toISOString(),
};
