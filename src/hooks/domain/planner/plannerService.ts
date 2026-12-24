import type { ConfirmOverrides, PlannerSource } from './schema';
import type * as z from 'zod';

import { FileSystem } from 'react-native-file-access';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth } from '@/hooks/domain/auth/session';

import {
  attachmentSchema,
  batchCommandSchema,
  batchConfirmationSchema,
  batchSchema,
  commandSchema,
  confirmationSchema,
  conflictOptionsSchema,
  conversationDetailSchema,
  conversationSchema,
  envelope,
  extractionSchema,
  previewSchema,
  timeZoneSchema,
  transcriptionSchema,
  turnSchema,
} from './schema';

const REQUEST_TIMEOUT = 60_000;
const MAX_MEDIA_BYTES = 5_242_880;
const MAX_AUDIO_BYTES = 2_097_152;
const INVALID_INPUT_STATUS = 422;

export function plannerTimeZone() {
  return parse(
    timeZoneSchema,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
}
function parse<T>(schema: z.ZodType<T>, body: unknown) {
  const result = schema.safeParse(body);
  if (!result.success)
    throw new AuthApiError(0, 'common_error', {
      code: 'INVALID_PLANNER_RESPONSE',
    });
  return result.data;
}
async function readPlannerBytes(source: PlannerSource, signal?: AbortSignal) {
  const maximum = source.kind === 'audio' ? MAX_AUDIO_BYTES : MAX_MEDIA_BYTES;
  const stat = await FileSystem.stat(source.uri);
  if (!Number.isFinite(stat.size) || stat.size === 0 || stat.size > maximum)
    throw new AuthApiError(INVALID_INPUT_STATUS, 'common_error', {
      code: 'MEDIA_TOO_LARGE',
    });
  const encoded = await FileSystem.readFile(source.uri, 'base64');
  const raw = Uint8Array.from(
    atob(encoded),
    (character) => character.codePointAt(0) ?? 0,
  );
  if (raw.byteLength !== stat.size || raw.byteLength > maximum)
    throw new AuthApiError(INVALID_INPUT_STATUS, 'common_error', {
      code: 'MEDIA_TOO_LARGE',
    });
  if (signal?.aborted) throw new AuthApiError(0, 'common_error');
  return raw.buffer;
}
export const PlannerServices = {
  attach: async (source: PlannerSource, signal?: AbortSignal) =>
    parse(
      envelope(attachmentSchema),
      await requestWithAuth('v2/ai/attachments', {
        body: await readPlannerBytes(source, signal),
        contentType: source.mime,
        method: 'post',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
  batch: async (text: string, timeZone: string, signal?: AbortSignal) =>
    parse(
      envelope(batchSchema),
      await requestWithAuth('ai/batch/parse', {
        json: {
          locale: 'id-ID',
          text: parse(batchCommandSchema, text),
          timeZone: parse(timeZoneSchema, timeZone),
        },
        method: 'post',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
  confirm: async (
    id: string,
    overrides?: ConfirmOverrides,
    signal?: AbortSignal,
  ) => {
    const result = parse(
      confirmationSchema,
      await requestWithAuth(`ai/interpretations/${id}/confirm`, {
        json: overrides ? { overrides } : {},
        method: 'post',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    );
    if (result.data.interpretationId !== id)
      throw new AuthApiError(0, 'common_error', {
        code: 'INVALID_PLANNER_RESPONSE',
      });
    return result;
  },
  confirmBatch: async (
    id: string,
    itemIds: readonly string[],
    signal?: AbortSignal,
  ) => {
    const result = parse(
      batchConfirmationSchema,
      await requestWithAuth(`ai/batch/interpretations/${id}/confirm`, {
        json: { items: itemIds.map((itemId) => ({ itemId })) },
        method: 'post',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    );
    const actual = result.data.activities.map((plan) => plan.itemId);
    if (
      result.data.batchId !== id ||
      actual.length !== itemIds.length ||
      new Set(actual).size !== actual.length ||
      actual.some((itemId) => !itemIds.includes(itemId))
    )
      throw new AuthApiError(0, 'common_error', {
        code: 'INVALID_PLANNER_RESPONSE',
      });
    return result;
  },
  conflicts: async (id: string, signal?: AbortSignal) => {
    const data = parse(
      envelope(conflictOptionsSchema),
      await requestWithAuth(`ai/interpretations/${id}/conflicts`, {
        method: 'get',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data;
    if (data.interpretationId !== id)
      throw new AuthApiError(0, 'common_error', {
        code: 'INVALID_PLANNER_RESPONSE',
      });
    return data;
  },
  conversation: async (id: string, signal?: AbortSignal) =>
    parse(
      envelope(conversationDetailSchema),
      await requestWithAuth(`ai/conversations/${id}`, {
        method: 'get',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
  create: async (text: string, timeZone: string, signal?: AbortSignal) =>
    parse(
      envelope(conversationSchema),
      await requestWithAuth('ai/conversations', {
        json: {
          timeZone: parse(timeZoneSchema, timeZone),
          title: text.trim().slice(0, TITLE_LIMIT),
        },
        method: 'post',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
  extract: async (source: PlannerSource, signal?: AbortSignal) => {
    const raw = await readPlannerBytes(source, signal);
    const path =
      source.kind === 'audio'
        ? 'audio/transcribe'
        : source.kind === 'image'
          ? 'image/extract'
          : 'document/extract';
    const body = await requestWithAuth(`ai/${path}`, {
      body: raw,
      contentType: source.mime,
      method: 'post',
      signal,
      timeout: REQUEST_TIMEOUT,
    });
    return source.kind === 'audio'
      ? parse(envelope(transcriptionSchema), body).data.text
      : parse(envelope(extractionSchema), body).data.extractedText;
  },
  interpretation: async (id: string, signal?: AbortSignal) =>
    parse(
      envelope(previewSchema),
      await requestWithAuth(`ai/interpretations/${id}`, {
        method: 'get',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
  message: async (
    id: string,
    expectedInterpretationId: null | string,
    text: string,
    signal?: AbortSignal,
  ) =>
    parse(
      envelope(turnSchema),
      await requestWithAuth(`ai/conversations/${id}/messages`, {
        json: { expectedInterpretationId, text: parse(commandSchema, text) },
        method: 'post',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
  readBatch: async (id: string, signal?: AbortSignal) =>
    parse(
      envelope(batchSchema),
      await requestWithAuth(`ai/batch/interpretations/${id}`, {
        method: 'get',
        signal,
        timeout: REQUEST_TIMEOUT,
      }),
    ).data,
};
const TITLE_LIMIT = 100;
