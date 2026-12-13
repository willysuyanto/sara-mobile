import type { InboxFilter } from './schema';
import type * as z from 'zod';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth } from '@/hooks/domain/auth/session';

import {
  inboxItemEnvelope,
  inboxPageSchema,
  inboxReadAllEnvelope,
} from './schema';

const PAGE_SIZE = 20;
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new AuthApiError(0, 'common_error');
  return result.data;
}
export const NotificationServices = {
  list: async (read: InboxFilter, offset: number) =>
    parse(
      inboxPageSchema,
      await requestWithAuth('notifications/inbox', {
        method: 'get',
        searchParams: { limit: PAGE_SIZE, offset, read },
      }),
    ),
  markAllRead: async () =>
    parse(
      inboxReadAllEnvelope,
      await requestWithAuth('notifications/inbox/read-all', { method: 'post' }),
    ).data,
  markRead: async (id: string) =>
    parse(
      inboxItemEnvelope,
      await requestWithAuth(`notifications/inbox/${id}/read`, {
        method: 'patch',
      }),
    ).data,
};
