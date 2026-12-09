import type {
  Activity,
  ActivityPayload,
  ActivityReminder,
  ActivityStatus,
  ReminderCommand,
} from './schema';

import * as z from 'zod';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth } from '@/hooks/domain/auth/session';

import {
  activityPageSchema,
  activityResponseSchema,
  reminderPageSchema,
  reminderResponseSchema,
} from './schema';

const PAGE_SIZE = 100;

function parse<T>(schema: z.ZodType<T>, body: unknown) {
  const result = schema.safeParse(body);
  if (!result.success) throw new AuthApiError(0, 'common_error');
  return result.data;
}

export const ActivityServices = {
  create: async (
    payload: { reminder?: { triggerAt: string } } & ActivityPayload,
  ) =>
    parse(
      activityResponseSchema,
      await requestWithAuth('aktivitas', { json: payload, method: 'post' }),
    ).data,
  detail: async (id: number) =>
    parse(
      activityResponseSchema,
      await requestWithAuth(`aktivitas/${id}`, { method: 'get' }),
    ).data,
  list: async () => {
    // shortcut: read all pages for exact local groups/counts; use server aggregates for large accounts.
    const activities: Activity[] = [];
    let total: number;
    do {
      const page = parse(
        activityPageSchema,
        await requestWithAuth('aktivitas', {
          method: 'get',
          searchParams: {
            limit: PAGE_SIZE,
            offset: activities.length,
            sort: 'startAsc',
          },
        }),
      );
      activities.push(...page.data);
      total = page.pagination.total;
      if (page.data.length === 0 && activities.length < total)
        throw new AuthApiError(0, 'common_error');
    } while (activities.length < total);
    return activities;
  },
  reminders: async (id: number) => {
    const reminders: ActivityReminder[] = [];
    let count: number;
    do {
      const page = parse(
        reminderPageSchema,
        await requestWithAuth(`aktivitas/${id}/reminders`, {
          method: 'get',
          searchParams: { limit: PAGE_SIZE, offset: reminders.length },
        }),
      );
      reminders.push(...page.data);
      count = page.data.length;
    } while (count === PAGE_SIZE);
    return reminders;
  },
  remove: async (id: number) => {
    await requestWithAuth(`aktivitas/${id}`, { method: 'delete' });
  },
  runReminder: async (command: ReminderCommand) => {
    if (command.method === 'delete') {
      await requestWithAuth(`reminders/${command.id}`, { method: 'delete' });
      return;
    }
    const path =
      command.method === 'post'
        ? `aktivitas/${command.activityId}/reminders`
        : `reminders/${command.id}`;
    parse(
      reminderResponseSchema,
      await requestWithAuth(path, {
        json: { triggerAt: command.triggerAt },
        method: command.method,
      }),
    );
  },
  setStatus: async ({ id, status }: { id: number; status: ActivityStatus }) =>
    parse(
      activityResponseSchema,
      await requestWithAuth(`aktivitas/${id}/status`, {
        json: { status },
        method: 'post',
      }),
    ).data,
  update: async ({ id, payload }: { id: number; payload: ActivityPayload }) =>
    parse(
      activityResponseSchema,
      await requestWithAuth(`aktivitas/${id}`, {
        json: payload,
        method: 'patch',
      }),
    ).data,
};
