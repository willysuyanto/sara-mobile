/* eslint-disable unicorn/no-null -- Inbox read state is nullable. */
import { requestWithAuth } from '@/hooks/domain/auth/session';

import { NotificationServices } from './notificationService';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
}));
const request = jest.mocked(requestWithAuth);
const item = {
  idAktivitas: 42,
  idInbox: '18446744073709551615',
  idReminder: 7,
  occurredAt: '2030-01-02T03:00:00Z',
  readAt: null,
  reminderRevision: 1,
  reminderStatus: 'DUE',
  title: 'Meeting',
  triggerAt: '2030-01-02T03:00:00Z',
};
beforeEach(() => {
  jest.clearAllMocks();
});
it('loads paginated inbox entries with BIGINT-safe ids and the server count', async () => {
  request.mockResolvedValueOnce({
    data: [item],
    pagination: { count: 1, limit: 20, offset: 0, total: 1 },
    success: true,
    unreadCount: 1,
  });
  await expect(NotificationServices.list('unread', 0)).resolves.toMatchObject({
    data: [{ idInbox: item.idInbox }],
    unreadCount: 1,
  });
  expect(request).toHaveBeenCalledWith('notifications/inbox', {
    method: 'get',
    searchParams: { limit: 20, offset: 0, read: 'unread' },
  });
});
it('uses the inbox id for mark-read and rejects malformed server data', async () => {
  request.mockResolvedValueOnce({
    data: { ...item, readAt: '2030-01-02T03:01:00Z' },
    success: true,
  });
  await NotificationServices.markRead(item.idInbox);
  expect(request).toHaveBeenCalledWith(
    `notifications/inbox/${item.idInbox}/read`,
    { method: 'patch' },
  );
  request.mockResolvedValueOnce({
    data: [{ ...item, idInbox: 123 }],
    pagination: { count: 1, limit: 20, offset: 0, total: 1 },
    success: true,
    unreadCount: 1,
  });
  await expect(NotificationServices.list('all', 0)).rejects.toBeInstanceOf(
    Error,
  );
});
it('posts mark-all and returns the server result', async () => {
  request.mockResolvedValueOnce({ data: { markedRead: 2 }, success: true });
  await expect(NotificationServices.markAllRead()).resolves.toEqual({
    markedRead: 2,
  });
  expect(request).toHaveBeenCalledWith('notifications/inbox/read-all', {
    method: 'post',
  });
});
