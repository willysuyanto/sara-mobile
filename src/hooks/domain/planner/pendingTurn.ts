import 'react-native-get-random-values';

import type { ConversationTurn } from './conversationV2';

import {
  ACCESSIBLE,
  getGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import * as z from 'zod';

import { getApiBaseUrl } from '@/services/instance';

import { attachmentReviewSchema, MAX_BATCH_ITEMS } from './schema';

const keychain = { service: 'sara.planner.pending-v2' };
const pendingSchema = z.object({
  action: z.enum(['message', 'confirm']),
  attachmentIds: z.array(z.uuid()).max(MAX_BATCH_ITEMS).optional(),
  attachmentReviews: z
    .array(attachmentReviewSchema)
    .max(MAX_BATCH_ITEMS)
    .optional(),
  clientTurnId: z.uuid(),
  confirmation: z
    .object({
      draftVersion: z.number().int().positive(),
      itemIds: z.array(z.uuid()).optional(),
      overrides: z
        .object({
          reminderTriggerAt: z.iso.datetime({ offset: true }).nullable(),
          waktuMulai: z.iso.datetime({ offset: true }),
        })
        .optional(),
    })
    .optional(),
  conversationId: z.uuid().nullable(),
  locale: z.enum(['en-EN', 'id-ID']).optional(),
  text: z.string().optional(),
  timeZone: z.string().optional(),
});

export async function clearPending() {
  const existing = await getGenericPassword(keychain);
  if (existing && !(await resetGenericPassword(keychain)))
    throw new Error('Could not clear conversation turn');
}
/* UUID version and variant bits follow RFC 4122. */
export function newTurnId() {
  /* eslint-disable no-magic-numbers */
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  /* eslint-enable no-magic-numbers */
}
export async function readPending(id: number) {
  const record = await getGenericPassword(keychain);
  if (!record) return undefined;
  if (record.username !== (await owner(id))) {
    await resetGenericPassword(keychain);
    return undefined;
  }
  try {
    const result = pendingSchema.safeParse(JSON.parse(record.password));
    if (result.success) return result.data;
  } catch {
    // Invalid stored requests cannot safely be replayed.
  }
  throw new Error('Invalid pending conversation turn');
}
export async function writePending(id: number, request: ConversationTurn) {
  const stored = await setGenericPassword(
    await owner(id),
    JSON.stringify(request),
    { ...keychain, accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
  );
  if (!stored) throw new Error('Could not persist conversation turn');
}
async function owner(id: number) {
  return `${await getApiBaseUrl()}#${id}`;
}
