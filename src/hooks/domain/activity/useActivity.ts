import type { Activity, ActivityStatus } from './schema';

import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useSession } from '@/hooks/domain/auth/session';
import { DashboardQueryKey } from '@/hooks/domain/dashboard/useDashboard';
import { HistoryQueryKey } from '@/hooks/domain/history/useHistory';

import { ActivityServices } from './activityService';

export const enum ActivityQueryKey {
  detail = 'activityDetail',
  list = 'activityList',
  reminders = 'activityReminders',
  status = 'activityStatus',
}

type StatusContext = {
  detail: Activity | undefined;
  previous: Activity | undefined;
  session: ReturnType<typeof useSession.getState>['session'];
};

export function useActivityActions() {
  const client = useQueryClient();
  const invalidate = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: [ActivityQueryKey.list] }),
      client.invalidateQueries({ queryKey: [ActivityQueryKey.detail] }),
      client.invalidateQueries({ queryKey: [ActivityQueryKey.reminders] }),
      client.invalidateQueries({ queryKey: [DashboardQueryKey.overview] }),
      client.invalidateQueries({ queryKey: [HistoryQueryKey.timeline] }),
    ]);

  const create = useMutation({
    mutationFn: ActivityServices.create,
    onSuccess: invalidate,
    retry: false,
  });
  const update = useMutation({
    mutationFn: ActivityServices.update,
    onSuccess: invalidate,
    retry: false,
  });
  const remove = useMutation({
    mutationFn: ActivityServices.remove,
    onSuccess: invalidate,
    retry: false,
  });
  const reminder = useMutation({
    mutationFn: ActivityServices.runReminder,
    onSuccess: invalidate,
    retry: false,
  });
  return { create, reminder, remove, update };
}

export function useActivityDetail(id: number, enabled = true) {
  return useQuery({
    enabled,
    queryFn: () => ActivityServices.detail(id),
    queryKey: [ActivityQueryKey.detail, id],
    retry: false,
  });
}

export function useActivityList() {
  return useQuery({
    queryFn: ActivityServices.list,
    queryKey: [ActivityQueryKey.list],
  });
}

export function useActivityReminders(id: number, enabled = true) {
  return useQuery({
    enabled,
    queryFn: () => ActivityServices.reminders(id),
    queryKey: [ActivityQueryKey.reminders, id],
    retry: false,
  });
}

export function useActivityStatus() {
  const client = useQueryClient();
  const pendingIds = useMutationState({
    filters: { mutationKey: [ActivityQueryKey.status], status: 'pending' },
    select: (mutation) => mutation.state.variables as { id: number },
  }).map(({ id }) => id);

  const mutation = useMutation<
    Activity,
    Error,
    { id: number; status: ActivityStatus },
    StatusContext
  >({
    mutationFn: ActivityServices.setStatus,
    mutationKey: [ActivityQueryKey.status],
    onError: (_error, { id }, context) => {
      if (context?.session !== useSession.getState().session) return;
      if (context.previous) {
        const previous = context.previous;
        client.setQueryData<Activity[]>([ActivityQueryKey.list], (current) =>
          current?.map((activity) =>
            activity.idAktivitas === id ? previous : activity,
          ),
        );
      }
      if (context.detail)
        client.setQueryData([ActivityQueryKey.detail, id], context.detail);
    },
    onMutate: async ({ id, status }) => {
      await Promise.all([
        client.cancelQueries({ queryKey: [ActivityQueryKey.list] }),
        client.cancelQueries({ queryKey: [ActivityQueryKey.detail, id] }),
      ]);
      const previous = client
        .getQueryData<Activity[]>([ActivityQueryKey.list])
        ?.find((activity) => activity.idAktivitas === id);
      const detail = client.getQueryData<Activity>([
        ActivityQueryKey.detail,
        id,
      ]);
      const optimistic = (activity: Activity) => ({
        ...activity,
        hasReminder: false,
        status,
      });
      client.setQueryData<Activity[]>([ActivityQueryKey.list], (current) =>
        current?.map((activity) =>
          activity.idAktivitas === id ? optimistic(activity) : activity,
        ),
      );
      if (detail)
        client.setQueryData([ActivityQueryKey.detail, id], optimistic(detail));
      return { detail, previous, session: useSession.getState().session };
    },
    onSettled: () => {
      if (client.isMutating({ mutationKey: [ActivityQueryKey.status] }) === 1) {
        return Promise.all([
          client.invalidateQueries({ queryKey: [ActivityQueryKey.list] }),
          client.invalidateQueries({ queryKey: [ActivityQueryKey.detail] }),
          client.invalidateQueries({ queryKey: [ActivityQueryKey.reminders] }),
          client.invalidateQueries({ queryKey: [DashboardQueryKey.overview] }),
          client.invalidateQueries({ queryKey: [HistoryQueryKey.timeline] }),
        ]);
      }
      return undefined;
    },
    onSuccess: (saved, _variables, context) => {
      if (context.session !== useSession.getState().session) return;
      client.setQueryData<Activity[]>([ActivityQueryKey.list], (current) =>
        current?.map((activity) =>
          activity.idAktivitas === saved.idAktivitas ? saved : activity,
        ),
      );
      client.setQueryData([ActivityQueryKey.detail, saved.idAktivitas], saved);
    },
    retry: false,
  });
  return { ...mutation, pendingIds };
}
