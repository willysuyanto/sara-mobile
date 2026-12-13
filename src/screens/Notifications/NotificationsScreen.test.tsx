/* eslint-disable unicorn/no-null -- API inbox read state is nullable. */
import type { ComponentProps } from 'react';

import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { NotificationServices } from '@/hooks/domain/notifications/notificationService';
import { Paths } from '@/navigation/paths';

import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import NotificationsScreen from './NotificationsScreen';

jest.mock('@/hooks/domain/notifications/notificationService', () => ({
  NotificationServices: {
    list: jest.fn(),
    markAllRead: jest.fn(),
    markRead: jest.fn(),
  },
}));
const item = {
  idAktivitas: 42,
  idInbox: '12345678901234567890',
  idReminder: 4,
  occurredAt: '2030-01-02T03:00:00Z',
  readAt: null,
  reminderRevision: 1,
  reminderStatus: 'DUE',
  title: 'Meeting kelompok',
  triggerAt: '2030-01-02T03:00:00Z',
};
const services = jest.mocked(NotificationServices);
beforeEach(() => {
  testQueryClient.clear();
  jest.clearAllMocks();
  services.list.mockResolvedValue({
    data: [item],
    pagination: { count: 1, limit: 20, offset: 0, total: 1 },
    success: true,
    unreadCount: 1,
  });
  services.markRead.mockResolvedValue({
    ...item,
    readAt: '2030-01-02T03:01:00Z',
  });
  services.markAllRead.mockResolvedValue({ markedRead: 1 });
});
afterEach(() => {
  testQueryClient.clear();
});
it('marks a reminder read before opening the activity and supports mark-all', async () => {
  const navigation = { goBack: jest.fn(), navigate: jest.fn() };
  render(
    <NotificationsScreen
      {...({ navigation } as unknown as ComponentProps<
        typeof NotificationsScreen
      >)}
    />,
    { wrapper: TestAppWrapper },
  );
  fireEvent.press(
    await screen.findByRole('button', { name: 'Meeting kelompok' }),
  );
  await waitFor(() => {
    expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityDetail, {
      id: 42,
    });
  });
  expect(services.markRead.mock.calls[0]?.[0]).toBe(item.idInbox);
  fireEvent.press(screen.getByRole('button', { name: 'Tandai semua dibaca' }));
  await waitFor(() => {
    expect(services.markAllRead).toHaveBeenCalled();
  });
});
it('keeps the user in the inbox when marking read fails', async () => {
  services.markRead.mockRejectedValueOnce(new Error('offline'));
  const navigation = { goBack: jest.fn(), navigate: jest.fn() };
  render(
    <NotificationsScreen
      {...({ navigation } as unknown as ComponentProps<
        typeof NotificationsScreen
      >)}
    />,
    { wrapper: TestAppWrapper },
  );
  fireEvent.press(
    await screen.findByRole('button', { name: 'Meeting kelompok' }),
  );
  await waitFor(() => {
    expect(services.markRead).toHaveBeenCalled();
  });
  expect(navigation.navigate).not.toHaveBeenCalled();
});
