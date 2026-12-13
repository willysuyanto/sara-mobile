/* eslint-disable unicorn/no-null -- The backend uses null to revoke a token. */
import { getToken } from '@react-native-firebase/messaging';
import { waitFor } from '@testing-library/react-native';
import { checkNotifications, RESULTS } from 'react-native-permissions';

import { requestWithAuth, useSession } from '@/hooks/domain/auth/session';

import {
  reconcilePushRegistration,
  resumePushRegistration,
  suspendPushRegistration,
  unregisterPushDevice,
  usePushRegistration,
} from './pushRegistration';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
  useSession: { getState: jest.fn() },
}));
jest.mock('@/services/instance', () => ({
  getApiBaseUrl: jest.fn().mockResolvedValue('https://example.test/api'),
}));
jest.mock('react-native-get-random-values', () => ({}));

const signedIn = {
  session: {
    status: 'signedIn' as const,
    user: { email: 'jane@example.test', id: 1, name: 'Jane' },
  },
};
beforeEach(() => {
  jest.clearAllMocks();
  resumePushRegistration();
  jest.mocked(useSession.getState).mockReturnValue(signedIn);
  jest
    .mocked(checkNotifications)
    .mockResolvedValue({ settings: {}, status: RESULTS.GRANTED });
  jest.mocked(getToken).mockResolvedValue('valid-test-fcm-token');
  jest
    .mocked(requestWithAuth)
    .mockResolvedValue({ data: { idDevice: 22 }, success: true });
});
afterEach(() => {
  suspendPushRegistration();
});
it('registers only after permission and revokes a token when permission is denied', async () => {
  await reconcilePushRegistration();
  expect(jest.mocked(requestWithAuth).mock.calls[0]?.[0]).toBe('devices');
  expect(jest.mocked(requestWithAuth).mock.calls[0]?.[1].json).toMatchObject({
    fcmToken: 'valid-test-fcm-token',
    notificationPermission: 'GRANTED',
  });
  expect(usePushRegistration.getState().status).toBe('registered');
  jest
    .mocked(checkNotifications)
    .mockResolvedValue({ settings: {}, status: RESULTS.DENIED });
  await reconcilePushRegistration();
  expect(requestWithAuth).toHaveBeenLastCalledWith(
    'devices/22',
    expect.objectContaining({
      json: { fcmToken: null, notificationPermission: 'DENIED' },
      method: 'patch',
    }),
  );
  await unregisterPushDevice();
  expect(requestWithAuth).toHaveBeenLastCalledWith(
    'devices/22',
    expect.objectContaining({ method: 'delete' }),
  );
});
it('does not send a token when the account changes during retrieval', async () => {
  let finish: ((value: string) => void) | undefined;
  jest.mocked(getToken).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const operation = reconcilePushRegistration();
  await waitFor(() => {
    expect(getToken).toHaveBeenCalled();
  });
  jest.mocked(useSession.getState).mockReturnValue({
    session: {
      status: 'signedIn',
      user: { email: 'other@example.test', id: 2, name: 'Other' },
    },
  });
  finish?.('valid-test-fcm-token');
  await operation;
  expect(requestWithAuth).not.toHaveBeenCalled();
});
