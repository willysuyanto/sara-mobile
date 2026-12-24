/* eslint-disable unicorn/no-null -- Match the API. */
import { getGenericPassword, setGenericPassword } from 'react-native-keychain';

import { plannerIds } from '@/tests/fixtures/plannerApi';

import { readPending, writePending } from './pendingTurn';

jest.mock('@/services/instance', () => ({
  getApiBaseUrl: () => Promise.resolve('https://example.test/api'),
}));

it('preserves caption, attachment IDs and reviewed extraction across pending-turn recovery', async () => {
  const request = {
    action: 'message' as const,
    attachmentIds: [plannerIds.firstItem],
    attachmentReviews: [
      { attachmentId: plannerIds.firstItem, extractedText: 'Jadwal jam 17.00' },
    ],
    clientTurnId: plannerIds.secondItem,
    conversationId: null,
    locale: 'en-EN' as const,
    text: 'Jadwalkan agenda ini',
  };
  await writePending(1, request);
  const [username, password] =
    jest.mocked(setGenericPassword).mock.calls.at(-1) ?? [];
  expect(username).toBeDefined();
  expect(password).toBeDefined();
  jest.mocked(getGenericPassword).mockResolvedValueOnce({
    password: password ?? '',
    service: 'sara.planner.pending-v2',
    storage: 'keychain',
    username: username ?? '',
  });
  await expect(readPending(1)).resolves.toEqual(request);
});
