import * as z from 'zod';

export const MAX_COMMAND_LENGTH = 500;
export const MAX_BATCH_TEXT_LENGTH = 4096;
export const MAX_BATCH_ITEMS = 10;
const MAX_TRANSCRIPT_LENGTH = 2000;
const MAX_RECORDING_SECONDS = 60;
export const timeZoneSchema = z.string().refine((timeZone) => {
  try {
    new Intl.DateTimeFormat('id-ID', { timeZone }).format();
    return true;
  } catch {
    return false;
  }
});
const timestamp = z.iso.datetime({ offset: true });
export const draftSchema = z.object({
  catatan: z.string().nullable().optional(),
  idKegiatan: z.number().int().positive().nullable(),
  namaAktivitas: z.string(),
  reminderTriggerAt: timestamp.nullable(),
  waktuMulai: timestamp.nullable(),
});
export const conflictSchema = z.object({
  idAktivitas: z.number().int().positive(),
  namaAktivitas: z.string(),
  status: z.string(),
  waktuMulai: timestamp,
  waktuSelesai: timestamp.nullable(),
});
const savedActivitySchema = z.object({
  catatan: z.string().nullable().optional(),
  idAktivitas: z.number().int().positive(),
  namaAktivitas: z.string(),
  waktuMulai: timestamp.nullable(),
});
export const savedPlanSchema = z.object({
  activity: savedActivitySchema,
  reminder: z
    .object({
      idAktivitas: z.number().int().positive(),
      idReminder: z.number().int().positive(),
      status: z.string(),
      triggerAt: timestamp,
    })
    .nullable(),
});
export const previewSchema = z.object({
  conflicts: z.array(conflictSchema).default([]),
  expiresAt: timestamp,
  id: z.uuid(),
  issues: z.array(z.string()),
  missingFields: z.array(z.string()),
  referenceAt: timestamp,
  result: savedPlanSchema.extend({ interpretationId: z.uuid() }).optional(),
  state: z.enum([
    'READY',
    'NEEDS_CLARIFICATION',
    'EXPIRED',
    'SUPERSEDED',
    'CONFIRMED',
  ]),
  structuredDraft: draftSchema,
  timeZone: timeZoneSchema.optional(),
});
export const turnSchema = z
  .object({
    activeInterpretationId: z.uuid(),
    conversationId: z.uuid(),
    preview: previewSchema,
  })
  .refine((turn) => turn.activeInterpretationId === turn.preview.id);
export const conversationSchema = z.object({
  activeInterpretationId: z.uuid().nullable(),
  idConversation: z.uuid(),
  timeZone: timeZoneSchema,
});
export const conversationDetailSchema = conversationSchema.extend({
  activeDraft: previewSchema.nullable(),
  messages: z.array(
    z.object({
      content: z.looseObject({
        text: z.string().optional(),
        type: z.string().optional(),
      }),
      idMessage: z.string(),
      role: z.enum(['USER', 'ASSISTANT']),
    }),
  ),
});
export const optionSchema = z.object({
  reminderTriggerAt: timestamp.nullable(),
  waktuMulai: timestamp,
});
export const conflictOptionsSchema = z.object({
  advisory: z.boolean(),
  conflicts: z.array(conflictSchema),
  interpretationId: z.uuid(),
  options: z.array(optionSchema).max(5),
});
export const batchItemSchema = z.object({
  conflictingItemIds: z.array(z.uuid()),
  conflicts: z.array(conflictSchema),
  issues: z.array(z.string()),
  itemId: z.uuid(),
  missingFields: z.array(z.string()),
  sourceText: z.string(),
  state: z.enum(['READY', 'NEEDS_CLARIFICATION']),
  structuredDraft: draftSchema,
});
export const batchResultSchema = z.object({
  activities: z
    .array(savedPlanSchema.extend({ itemId: z.uuid() }))
    .min(1)
    .max(MAX_BATCH_ITEMS),
  batchId: z.uuid(),
});
export const batchSchema = z.object({
  activities: z.array(batchItemSchema).min(1).max(MAX_BATCH_ITEMS),
  expiresAt: timestamp,
  id: z.uuid(),
  referenceAt: timestamp,
  result: batchResultSchema.optional(),
  state: z.enum(['PENDING', 'EXPIRED', 'CONFIRMED']),
  timeZone: timeZoneSchema,
});
export const confirmationSchema = z.object({
  data: savedPlanSchema.extend({ interpretationId: z.uuid() }),
  replayed: z.boolean(),
  success: z.literal(true),
});
export const batchConfirmationSchema = z.object({
  data: batchResultSchema,
  replayed: z.boolean(),
  success: z.literal(true),
});
export const transcriptionSchema = z.object({
  durationSeconds: z.number().min(1).max(MAX_RECORDING_SECONDS),
  fitsPlanner: z.boolean(),
  language: z.literal('id'),
  text: z.string().max(MAX_TRANSCRIPT_LENGTH),
});
export const extractionSchema = z.object({
  extractedText: z.string().min(1).max(MAX_BATCH_TEXT_LENGTH),
  requiresReview: z.literal(true),
  sourceType: z.enum(['IMAGE', 'DOCUMENT']),
});
export const attachmentSchema = extractionSchema.extend({
  attachmentId: z.uuid(),
  expiresAt: timestamp,
  sourceType: z.enum(['IMAGE', 'DOCUMENT', 'VOICE']),
});
export const conversationTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_BATCH_TEXT_LENGTH);
export const attachmentReviewSchema = z.object({
  attachmentId: z.uuid(),
  extractedText: conversationTextSchema,
});
export type AttachmentReview = z.infer<typeof attachmentReviewSchema>;
export type PlannerAttachment = z.infer<typeof attachmentSchema>;
export const commandSchema = z.string().trim().min(4).max(MAX_COMMAND_LENGTH);
export const batchCommandSchema = z
  .string()
  .trim()
  .min(4)
  .max(MAX_BATCH_TEXT_LENGTH);
export const envelope = <T extends z.ZodType>(data: T) =>
  z.object({ data, success: z.literal(true) });
export type ConfirmOverrides = z.infer<typeof optionSchema>;
export type PlannerBatch = z.infer<typeof batchSchema>;
export type PlannerConflict = z.infer<typeof conflictSchema>;
export type PlannerDraft = z.infer<typeof draftSchema>;
export type PlannerOption = z.infer<typeof optionSchema>;
export type PlannerPreview = z.infer<typeof previewSchema>;
export type PlannerSource = {
  kind: 'audio' | 'document' | 'image';
  mime: string;
  name: string;
  size: number;
  uri: string;
};
export type SavedPlan = z.infer<typeof savedPlanSchema>;
