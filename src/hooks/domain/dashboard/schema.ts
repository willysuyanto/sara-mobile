import * as z from 'zod';

const countSchema = z.number().int().nonnegative();

export const dashboardActivitySchema = z.object({
  catatan: z.string().nullable(),
  hasReminder: z.boolean(),
  idAktivitas: z.number().int().nonnegative(),
  idKegiatan: z.number().int().nullable(),
  kategori: z.string().nullable(),
  lokasi: z.string().nullable(),
  namaAktivitas: z.string(),
  prioritas: z.string().nullable(),
  status: z.string(),
  waktuMulai: z.string().nullable(),
  waktuSelesai: z.string().nullable(),
});

export const dashboardSummarySchema = z.object({
  cancelledToday: countSchema,
  completedToday: countSchema,
  overdueToday: countSchema,
  pendingToday: countSchema,
  totalToday: countSchema,
});

export const dashboardRhythmDaySchema = z.object({
  cancelled: countSchema,
  completed: countSchema,
  date: z.string(),
  overdue: countSchema,
  pending: countSchema,
  total: countSchema,
});

export const weeklyRhythmSchema = z.object({
  cancelled: countSchema,
  completed: countSchema,
  days: z.array(dashboardRhythmDaySchema),
  pending: countSchema,
  total: countSchema,
  weekEnd: z.string(),
  weekStart: z.string(),
});

export const dashboardOverviewSchema = z.object({
  data: z.object({
    date: z.string(),
    generatedAt: z.string(),
    range: z.object({
      from: z.string(),
      to: z.string(),
    }),
    summary: dashboardSummarySchema,
    timeZone: z.string(),
    todayActivities: z.array(dashboardActivitySchema),
    unreadNotificationCount: countSchema,
    upcomingActivities: z.array(dashboardActivitySchema),
    weeklyRhythm: weeklyRhythmSchema,
  }),
  success: z.literal(true),
});

export type DashboardActivity = z.infer<typeof dashboardActivitySchema>;
export type DashboardOverview = z.infer<typeof dashboardOverviewSchema>['data'];
export type DashboardRhythm = z.infer<typeof weeklyRhythmSchema>;
