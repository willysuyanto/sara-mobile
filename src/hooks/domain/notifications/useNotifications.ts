import type { InboxFilter, InboxPage } from './schema';

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { DashboardQueryKey } from '@/hooks/domain/dashboard/useDashboard';

import { NotificationServices } from './notificationService';

export const INBOX_QUERY_KEY = 'notificationInbox';
export function useNotificationActions() {
  const client = useQueryClient();
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: [INBOX_QUERY_KEY] }),
      client.invalidateQueries({ queryKey: [DashboardQueryKey.overview] }),
    ]);
  return {
    markAllRead: useMutation({
      mutationFn: NotificationServices.markAllRead,
      onSuccess: refresh,
    }),
    markRead: useMutation({
      mutationFn: NotificationServices.markRead,
      onSuccess: refresh,
    }),
  };
}
export function useNotificationInbox(filter: InboxFilter, enabled = true) {
  return useInfiniteQuery({
    enabled,
    getNextPageParam: (page: InboxPage) => {
      const next = page.pagination.offset + page.pagination.count;
      return page.pagination.count > 0 && next < page.pagination.total
        ? next
        : undefined;
    },
    initialPageParam: 0,
    queryFn: ({ pageParam }) => NotificationServices.list(filter, pageParam),
    queryKey: [INBOX_QUERY_KEY, filter],
  });
}
