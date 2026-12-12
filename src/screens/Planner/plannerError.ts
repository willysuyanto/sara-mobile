import type { AuthApiError } from '@/hooks/domain/auth/authService';

const codeErrors = {
  BATCH_INPUT_UNSUPPORTED: 'planning.api.errors.unsupported',
  BATCH_INTERNAL_CONFLICT: 'planning.api.errors.conflict',
  BATCH_LIMIT: 'planning.api.errors.limit',
  CONFIRM_PAYLOAD_CONFLICT: 'planning.api.errors.replay',
  CONVERSATION_LIMIT: 'planning.api.errors.limit',
  DRAFT_EXPIRED: 'planning.api.errors.expired',
  DRAFT_NOT_EDITABLE: 'planning.api.errors.stale',
  DRAFT_NOT_READY: 'planning.api.errors.incomplete',
  DRAFT_NOT_SCHEDULABLE: 'planning.api.errors.expired',
  DRAFT_SUPERSEDED: 'planning.api.errors.stale',
  INTENT_UNSUPPORTED: 'planning.api.errors.unsupported',
  INVALID_COMMAND: 'planning.api.errors.command',
  INVALID_INPUT: 'planning.api.errors.command',
  INVALID_PLANNER_RESPONSE: 'planning.api.errors.response',
  MEDIA_TOO_LARGE: 'planning.media.problems.tooLarge',
  SCHEDULE_CONFLICT: 'planning.api.errors.conflict',
  STALE_DRAFT: 'planning.api.errors.stale',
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
