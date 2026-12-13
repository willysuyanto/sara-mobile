/* eslint-disable unicorn/no-null -- FCM uses null when no launch message exists. */
import type { RemoteMessage } from '@react-native-firebase/messaging';
import type { NavigationContainerRefWithCurrent } from '@react-navigation/native';

import { act, renderHook, waitFor } from '@testing-library/react-native';
import Toast from 'react-native-toast-message';

import { useSession } from '@/hooks/domain/auth/session';
import { Paths } from '@/navigation/paths';
import type { RootStackParamList } from '@/navigation/types';

import {
  getLaunchNotification,
  onFCMTokenRefresh,
  onForegroundMessage,
  onNotificationOpened,
} from './messaging';
import { usePushCoordinator } from './usePushCoordinator';

jest.mock('./messaging', () => ({
  getLaunchNotification: jest.fn(),
  onFCMTokenRefresh: jest.fn(),
  onForegroundMessage: jest.fn(),
  onNotificationOpened: jest.fn(),
}));
jest.mock('./pushRegistration', () => ({
  reconcilePushRegistration: jest.fn().mockResolvedValue(undefined),
  resumePushRegistration: jest.fn(),
  suspendPushRegistration: jest.fn(),
}));
const unsubscribe = jest.fn();
const session = {
  status: 'signedIn' as const,
  user: { email: 'jane@example.test', id: 1, name: 'Jane' },
};
beforeEach(() => {
  jest.clearAllMocks();
  useSession.setState({ session: { status: 'checking' } });
  jest.mocked(getLaunchNotification).mockResolvedValue(null);
  jest.mocked(onFCMTokenRefresh).mockReturnValue(unsubscribe);
  jest.mocked(onForegroundMessage).mockReturnValue(unsubscribe);
  jest.mocked(onNotificationOpened).mockReturnValue(unsubscribe);
});
afterEach(() => {
  useSession.setState(useSession.getInitialState());
});
it('waits for authentication and navigation readiness before opening the inbox', async () => {
  jest.mocked(getLaunchNotification).mockResolvedValueOnce({} as RemoteMessage);
  const navigation = { isReady: jest.fn(() => true), navigate: jest.fn() };
  const { result } = renderHook(() =>
    usePushCoordinator(
      navigation as unknown as NavigationContainerRefWithCurrent<RootStackParamList>,
    ),
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(navigation.navigate).not.toHaveBeenCalled();
  act(() => {
    result.current();
    useSession.setState({ session });
  });
  await waitFor(() => {
    expect(navigation.navigate).toHaveBeenCalledWith(Paths.Notifications);
  });
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
});
it('shows foreground reminders without opening the inbox automatically', () => {
  useSession.setState({ session });
  const navigation = { isReady: jest.fn(() => true), navigate: jest.fn() };
  renderHook(() =>
    usePushCoordinator(
      navigation as unknown as NavigationContainerRefWithCurrent<RootStackParamList>,
    ),
  );
  const listener = jest.mocked(onForegroundMessage).mock.calls[0][0];
  act(() => {
    listener({ notification: { body: 'Pengingat baru' } } as RemoteMessage);
  });
  expect(Toast.show).toHaveBeenCalledWith(
    expect.objectContaining({ text1: 'Pengingat baru', type: 'info' }),
  );
  expect(navigation.navigate).not.toHaveBeenCalled();
});
