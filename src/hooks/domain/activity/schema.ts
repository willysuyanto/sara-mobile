/* eslint-disable unicorn/no-null -- API and date-picker nullable values */
import * as z from 'zod';

const NAME_MAX_LENGTH = 200;
const NOTES_MAX_LENGTH = 5000;
const MINUTE_MILLISECONDS = 60_000;
const MINUTES_PER_HOUR = 60;

export const activitySchema = z.object({
  catatan: z.string().nullable(),
  hasReminder: z.boolean(),
  idAktivitas: z.number().int().nonnegative(),
  idKegiatan: z.number().int().nullable(),
  kategori: z.string().nullable(),
  lokasi: z.string().nullable(),
  namaAktivitas: z.string(),
  prioritas: z.string().nullable(),
  status: z.string(),
  waktuMulai: z.iso.datetime({ offset: true }).nullable(),
  waktuSelesai: z.iso.datetime({ offset: true }).nullable(),
});

export const activityPageSchema = z.object({
  data: z.array(activitySchema),
  pagination: z.object({
    count: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    offset: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
  success: z.literal(true),
});

export const activityResponseSchema = z.object({
  data: activitySchema,
  success: z.literal(true),
});

export const reminderSchema = z.object({
  expiresAt: z.iso.datetime({ offset: true }).nullable(),
  idAktivitas: z.number().int().positive(),
  idReminder: z.number().int().positive(),
  status: z.enum(['PENDING', 'DUE', 'CANCELLED', 'EXPIRED']),
  triggerAt: z.iso.datetime({ offset: true }),
});

export const reminderPageSchema = z.object({
  data: z.array(reminderSchema),
  pagination: z.object({
    count: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    offset: z.number().int().nonnegative(),
  }),
  success: z.literal(true),
});

export const reminderResponseSchema = z.object({
  data: reminderSchema,
  success: z.literal(true),
});

export const activityFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'activityFlow.validation.name')
      .max(NAME_MAX_LENGTH, 'activityFlow.validation.name'),
    notes: z.string().max(NOTES_MAX_LENGTH, 'activityFlow.validation.notes'),
    reminderEnabled: z.boolean(),
    reminderMinutes: z.string(),
    startsAt: z.date().nullable(),
  })
  .superRefine((values, context) => {
    if (
      values.reminderEnabled &&
      (!/^\d+$/.test(values.reminderMinutes) ||
        !Number.isSafeInteger(Number(values.reminderMinutes)) ||
        Number(values.reminderMinutes) <= 0 ||
        !values.startsAt ||
        Number.isNaN(reminderTrigger(values)?.getTime()))
    ) {
      context.addIssue({
        code: 'custom',
        message: 'activityFlow.validation.reminder',
        path: ['reminderMinutes'],
      });
    }
  });

export type Activity = z.infer<typeof activitySchema>;
export type ActivityFormValues = z.infer<typeof activityFormSchema>;
export type ActivityPayload = Pick<
  Activity,
  'catatan' | 'namaAktivitas' | 'waktuMulai' | 'waktuSelesai'
>;
export type ActivityReminder = z.infer<typeof reminderSchema>;
export type ActivityStatus = 'CANCELLED' | 'DONE' | 'IN PROGRESS' | 'TO DO';
export type ReminderCommand =
  | { activityId: number; method: 'post'; triggerAt: string }
  | { id: number; method: 'delete' }
  | { id: number; method: 'patch'; triggerAt: string };

export const isTerminal = (activity: Activity) =>
  activity.status === 'DONE' || activity.status === 'CANCELLED';

export function activeReminders(
  reminders: readonly ActivityReminder[],
  now = new Date(),
) {
  const active = reminders.filter(
    (reminder) =>
      (reminder.status === 'PENDING' || reminder.status === 'DUE') &&
      (!reminder.expiresAt || new Date(reminder.expiresAt) > now),
  );
  // eslint-disable-next-line unicorn/no-array-sort -- This RN target does not provide ES2023 toSorted.
  return active.sort((first, second) =>
    first.triggerAt.localeCompare(second.triggerAt),
  );
}

export function activityPayload(
  values: ActivityFormValues,
  activity?: Activity,
): ActivityPayload {
  const duration =
    activity?.waktuMulai && activity.waktuSelesai
      ? new Date(activity.waktuSelesai).getTime() -
        new Date(activity.waktuMulai).getTime()
      : undefined;
  return {
    catatan: values.notes || null,
    namaAktivitas: values.name,
    waktuMulai: values.startsAt?.toISOString() ?? null,
    waktuSelesai:
      values.startsAt && duration !== undefined
        ? new Date(values.startsAt.getTime() + duration).toISOString()
        : null,
  };
}

export function formValues(
  activity?: Activity,
  reminder?: ActivityReminder,
): ActivityFormValues {
  const startsAt = activity?.waktuMulai
    ? new Date(activity.waktuMulai)
    : activity
      ? null
      : new Date(Date.now() + MINUTE_MILLISECONDS * MINUTES_PER_HOUR);
  return {
    name: activity?.namaAktivitas ?? '',
    notes: activity?.catatan ?? '',
    reminderEnabled: reminder !== undefined,
    reminderMinutes:
      reminder && startsAt
        ? String(
            Math.max(
              1,
              Math.round(
                (startsAt.getTime() - new Date(reminder.triggerAt).getTime()) /
                  MINUTE_MILLISECONDS,
              ),
            ),
          )
        : '15',
    startsAt,
  };
}

export function reminderCommands(
  activityId: number,
  trigger: Date | undefined,
  existing?: ActivityReminder,
): ReminderCommand[] {
  if (!trigger)
    return existing ? [{ id: existing.idReminder, method: 'delete' }] : [];
  if (existing?.status === 'PENDING')
    return [
      {
        id: existing.idReminder,
        method: 'patch',
        triggerAt: trigger.toISOString(),
      },
    ];
  return [
    ...(existing
      ? [{ id: existing.idReminder, method: 'delete' } as const]
      : []),
    { activityId, method: 'post', triggerAt: trigger.toISOString() },
  ];
}

export function reminderTrigger(values: ActivityFormValues) {
  return values.reminderEnabled && values.startsAt
    ? new Date(
        values.startsAt.getTime() -
          Number(values.reminderMinutes) * MINUTE_MILLISECONDS,
      )
    : undefined;
}
