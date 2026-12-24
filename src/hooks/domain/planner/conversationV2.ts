import type { AttachmentReview } from './schema';

import * as z from 'zod';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth } from '@/hooks/domain/auth/session';

import {
  batchItemSchema,
  conflictSchema,
  draftSchema,
  optionSchema,
  savedPlanSchema,
  timeZoneSchema,
} from './schema';

const timestamp = z.iso.datetime({ offset: true });
const draft = z.object({
  conflicts: z.array(conflictSchema),
  expiresAt: timestamp,
  id: z.uuid(),
  issues: z.array(z.string()),
  missingFields: z.array(z.string()),
  options: z.array(optionSchema),
  state: z.enum(['READY', 'NEEDS_CLARIFICATION', 'CONFIRMED', 'EXPIRED']),
  structuredDraft: draftSchema.nullable(),
  version: z.number().int().positive(),
});
const saved = savedPlanSchema.extend({ itemId: z.uuid().optional() });
const view = z.object({
  draft: draft.nullable(),
  items: z.array(
    batchItemSchema.extend({ sourceText: z.string().default('') }),
  ),
  saved: z.array(saved),
});
const turn = view.extend({
  conversationId: z.uuid(),
  replayed: z.boolean(),
  reply: z.string(),
  serverTime: timestamp,
  status: z.enum([
    'draft_ready',
    'needs_clarification',
    'awaiting_confirmation',
    'saved',
    'informational',
    'unsupported',
  ]),
  turnId: z.uuid(),
});
const thread = z.object({
  createdAt: timestamp,
  idConversation: z.uuid(),
  timeZone: timeZoneSchema,
  title: z.string(),
  updatedAt: timestamp,
});
const detail = view.extend(thread.shape).extend({
  messages: z.array(
    z.object({
      content: z.object({
        reply: z.string().optional(),
        text: z.string().optional(),
      }),
      createdAt: timestamp,
      idMessage: z.string(),
      role: z.enum(['USER', 'ASSISTANT']),
    }),
  ),
});
const list = z.object({
  data: z.array(thread),
  pagination: z.object({
    count: z.number(),
    limit: z.number(),
    offset: z.number(),
  }),
  success: z.literal(true),
});
export type ConversationDetail = z.infer<typeof detail>;
export type ConversationThread = z.infer<typeof thread>;
export type ConversationTurn = {
  action: 'confirm' | 'message';
  attachmentIds?: string[];
  attachmentReviews?: AttachmentReview[];
  clientTurnId: string;
  confirmation?: {
    draftVersion: number;
    itemIds?: string[];
    overrides?: z.infer<typeof optionSchema>;
  };
  conversationId: null | string;
  locale?: 'en-EN' | 'id-ID';
  text?: string;
  timeZone?: string;
};
export type ConversationView = z.infer<typeof view>;
function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success)
    throw new AuthApiError(0, 'common_error', {
      code: 'INVALID_PLANNER_RESPONSE',
    });
  return result.data;
}
const envelope = <T extends z.ZodType>(schema: T) =>
  z.object({ data: schema, success: z.literal(true) });
const TIMEOUT = 60_000;
export const ConversationV2 = {
  delete: async (id: string, signal?: AbortSignal) => {
    parse(
      z.undefined(),
      await requestWithAuth(`v2/ai/conversations/${id}`, {
        method: 'delete',
        signal,
        timeout: TIMEOUT,
      }),
    );
  },
  detail: async (id: string, signal?: AbortSignal) =>
    parse(
      envelope(detail),
      await requestWithAuth(`v2/ai/conversations/${id}`, {
        method: 'get',
        signal,
        timeout: TIMEOUT,
      }),
    ).data,
  list: async (offset: number, signal?: AbortSignal) =>
    parse(
      list,
      await requestWithAuth('v2/ai/conversations', {
        method: 'get',
        searchParams: { limit: 20, offset },
        signal,
        timeout: TIMEOUT,
      }),
    ),
  turn: async (request: ConversationTurn, signal?: AbortSignal) =>
    parse(
      envelope(turn),
      await requestWithAuth('v2/ai/conversation', {
        json: request,
        method: 'post',
        signal,
        timeout: TIMEOUT,
      }),
    ).data,
};
