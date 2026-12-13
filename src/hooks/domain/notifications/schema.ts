import * as z from 'zod';

const timestamp = z.iso.datetime({ offset: true });
export const inboxItemSchema = z.object({
  idAktivitas: z.number().int().nonnegative(),
  idInbox: z.string().regex(/^[1-9]\d{0,19}$/),
  idReminder: z.number().int().nonnegative(),
  occurredAt: timestamp,
  readAt: timestamp.nullable(),
  reminderRevision: z.number().int().nonnegative(),
  reminderStatus: z.string(),
  title: z.string(),
  triggerAt: timestamp,
});
export const inboxPageSchema = z.object({
  data: z.array(inboxItemSchema),
  pagination: z.object({
    count: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    offset: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
  success: z.literal(true),
  unreadCount: z.number().int().nonnegative(),
});
export const inboxItemEnvelope = z.object({
  data: inboxItemSchema,
  success: z.literal(true),
});
export const inboxReadAllEnvelope = z.object({
  data: z.object({ markedRead: z.number().int().nonnegative() }),
  success: z.literal(true),
});
export type InboxFilter = 'all' | 'unread';
export type InboxItem = z.infer<typeof inboxItemSchema>;
export type InboxPage = z.infer<typeof inboxPageSchema>;
