import * as z from 'zod';

const countSchema = z.number().int().nonnegative();

export const historyEventSchema = z.object({
  actorSource: z.enum([
    'UNKNOWN',
    'MANUAL',
    'NLP_CONFIRM',
    'SMART_CONFIRM',
    'SYSTEM',
  ]),
  eventType: z.enum([
    'ACTIVITY_CREATED',
    'ACTIVITY_UPDATED',
    'ACTIVITY_DELETED',
    'ACTIVITY_COMPLETED',
    'ACTIVITY_CANCELLED',
    'REMINDER_DUE',
  ]),
  id: z.string(),
  idAktivitas: z.number().int().positive(),
  occurredAt: z.iso.datetime({ offset: true }),
  source: z.enum(['ACTIVITY', 'REMINDER']),
  title: z.string(),
});

export const historyTimelineSchema = z.object({
  data: z.array(historyEventSchema),
  pagination: z.object({
    count: countSchema,
    limit: countSchema,
    offset: countSchema,
    total: countSchema,
  }),
  success: z.literal(true),
});

export type HistoryAction =
  | 'cancelled'
  | 'completed'
  | 'deleted'
  | 'reminder'
  | 'rescheduled'
  | 'scheduled';
export type HistoryActor = 'sara' | 'user';
export type HistoryEvent = z.infer<typeof historyEventSchema>;
export type HistoryFilter = 'all' | HistoryActor;
export type HistoryRow = {
  readonly action: HistoryAction;
  readonly actor: HistoryActor;
  readonly id: string;
  readonly time: string;
  readonly title: string;
};
