import type { AuthApiError } from '@/hooks/domain/auth/authService';

const codeErrors = {
  ATTACHMENT_LIMIT: 'planning.api.errors.limit',
  ATTACHMENT_NOT_FOUND: 'planning.api.errors.attachmentExpired',
  ATTACHMENT_TEXT_TOO_LONG: 'planning.api.errors.mediaTextTooLong',
  BATCH_DISABLED: 'planning.api.errors.featureDisabled',
  BATCH_INPUT_UNSUPPORTED: 'planning.api.errors.unsupported',
  BATCH_INTERNAL_CONFLICT: 'planning.api.errors.conflict',
  BATCH_LIMIT: 'planning.api.errors.limit',
  CONFIRM_PAYLOAD_CONFLICT: 'planning.api.errors.replay',
  CONVERSATION_LIMIT: 'planning.api.errors.limit',
  CONVERSATION_NOT_FOUND: 'planning.api.errors.missing',
  CONVERSATION_V2_DISABLED: 'planning.api.errors.featureDisabled',
  DRAFT_EXPIRED: 'planning.api.errors.expired',
  DRAFT_NOT_EDITABLE: 'planning.api.errors.stale',
  DRAFT_NOT_READY: 'planning.api.errors.incomplete',
  DRAFT_NOT_SCHEDULABLE: 'planning.api.errors.expired',
  DRAFT_SUPERSEDED: 'planning.api.errors.stale',
  INTENT_UNSUPPORTED: 'planning.api.errors.unsupported',
  INVALID_COMMAND: 'planning.api.errors.command',
  INVALID_INPUT: 'planning.api.errors.command',
  INVALID_PLANNER_RESPONSE: 'planning.api.errors.response',
  MEDIA_BUSY: 'planning.api.errors.rate',
  MEDIA_DIMENSIONS: 'planning.api.errors.mediaDimensions',
  MEDIA_DISABLED: 'planning.api.errors.mediaDisabled',
  MEDIA_EMPTY: 'planning.api.errors.mediaEmpty',
  MEDIA_INVALID: 'planning.media.problems.format',
  MEDIA_PROVIDER_RATE_LIMITED: 'planning.api.errors.rate',
  MEDIA_PROVIDER_RESPONSE: 'planning.api.errors.response',
  MEDIA_TEXT_TOO_LONG: 'planning.api.errors.mediaTextTooLong',
  MEDIA_TIMEOUT: 'planning.api.errors.mediaTimeout',
  MEDIA_TOO_LARGE: 'planning.media.problems.tooLarge',
  MEDIA_TYPE: 'planning.media.problems.format',
  MEDIA_UNAVAILABLE: 'planning.api.errors.mediaUnavailable',
  NLP_BUSY: 'planning.api.errors.rate',
  NLP_PROVIDER_RESPONSE: 'planning.api.errors.response',
  NLP_RATE_LIMITED: 'planning.api.errors.rate',
  NLP_TIMEOUT: 'planning.api.errors.nlpTimeout',
  NLP_UNAVAILABLE: 'planning.api.errors.nlpUnavailable',
  SCHEDULE_CONFLICT: 'planning.api.errors.conflict',
  STALE_DRAFT: 'planning.api.errors.stale',
  STALE_TURN: 'planning.api.errors.stale',
  TURN_CONFLICT: 'planning.api.errors.turnConflict',
  VOICE_TOO_LARGE: 'planning.media.problems.tooLarge',
} as const;
const statusErrors = {
  401: 'planning.api.errors.session',
  404: 'planning.api.errors.missing',
  413: 'planning.media.problems.tooLarge',
  415: 'planning.media.problems.format',
  422: 'planning.api.errors.command',
  429: 'planning.api.errors.rate',
  503: 'planning.api.errors.unavailable',
} as const;

export function plannerErrorKey(error: AuthApiError) {
  return (
    Object.entries(codeErrors).find(([code]) => code === error.code)?.[1] ??
    Object.entries(statusErrors).find(
      ([status]) => Number(status) === error.status,
    )?.[1] ??
    'planning.api.errors.network'
  );
}
