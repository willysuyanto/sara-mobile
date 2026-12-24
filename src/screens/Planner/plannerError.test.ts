import { AuthApiError } from '@/hooks/domain/auth/authService';

import { plannerErrorKey } from './plannerError';

const SERVICE_UNAVAILABLE = 503;
const CONFLICT = 409;

it.each([
  ['NLP_UNAVAILABLE', 'nlpUnavailable'],
  ['MEDIA_UNAVAILABLE', 'mediaUnavailable'],
  ['MEDIA_DISABLED', 'mediaDisabled'],
  ['CONVERSATION_V2_DISABLED', 'featureDisabled'],
])('maps %s to a specific translated error', (code, key) => {
  expect(
    plannerErrorKey(
      new AuthApiError(SERVICE_UNAVAILABLE, 'common_error', { code }),
    ),
  ).toBe(`planning.api.errors.${key}`);
});

it('distinguishes a stale conversation from an idempotency conflict', () => {
  expect(
    plannerErrorKey(
      new AuthApiError(CONFLICT, 'common_error', { code: 'STALE_TURN' }),
    ),
  ).toBe('planning.api.errors.stale');
  expect(
    plannerErrorKey(
      new AuthApiError(CONFLICT, 'common_error', { code: 'TURN_CONFLICT' }),
    ),
  ).toBe('planning.api.errors.turnConflict');
});
