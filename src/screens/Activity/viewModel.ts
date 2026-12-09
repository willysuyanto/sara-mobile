import type { Activity } from '@/hooks/domain/activity/schema';
import { isTerminal } from '@/hooks/domain/activity/schema';

import { formatDateKey } from '@/utils/date';

export type ActivityFilter = 'all' | 'done' | 'today' | 'upcoming';
export type ActivityGroupName =
  | 'cancelled'
  | 'done'
  | 'overdue'
  | 'today'
  | 'unscheduled'
  | 'upcoming';

export const GROUP_ORDER: readonly ActivityGroupName[] = [
  'today',
  'upcoming',
  'overdue',
  'unscheduled',
  'done',
  'cancelled',
];

export function activityCounts(activities: readonly Activity[], today: string) {
  const pending = activities.filter((activity) => !isTerminal(activity));
  return {
    today: pending.filter(
      (activity) => activityGroup(activity, today) === 'today',
    ).length,
    upcoming: pending.filter(
      (activity) => activityGroup(activity, today) === 'upcoming',
    ).length,
  };
}

export function activityGroup(
  activity: Activity,
  today: string,
): ActivityGroupName {
  if (activity.status === 'DONE') return 'done';
  if (activity.status === 'CANCELLED') return 'cancelled';
  if (!activity.waktuMulai) return 'unscheduled';
  const day = formatDateKey(new Date(activity.waktuMulai));
  return day === today ? 'today' : day > today ? 'upcoming' : 'overdue';
}
