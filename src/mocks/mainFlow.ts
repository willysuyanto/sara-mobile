import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

export type ActivityGroup = {
  readonly id: ActivityGroupId;
  readonly items: readonly ActivityItem[];
};

export type ActivityGroupId = 'today' | 'upcoming';

export type ActivityItem = {
  readonly done: boolean;
  readonly id: ActivityItemId;
  readonly reminded: boolean;
};

export type ActivityItemId = 'algorithms' | 'meeting' | 'network' | 'report';

export const activityGroups: readonly ActivityGroup[] = [
  {
    id: 'today',
    items: [
      { done: false, id: 'meeting', reminded: true },
      { done: false, id: 'network', reminded: false },
    ],
  },
  {
    id: 'upcoming',
    items: [
      { done: false, id: 'algorithms', reminded: false },
      { done: false, id: 'report', reminded: true },
    ],
  },
];

export type AuditAction =
  | 'completed'
  | 'reminder'
  | 'rescheduled'
  | 'scheduled';
export type AuditActor = 'sara' | 'user';
export type AuditEntry = {
  readonly action: AuditAction;
  readonly actor: AuditActor;
  readonly id: 'algorithms' | 'design' | 'meeting' | 'review';
};

export type AuditGroup = {
  readonly entries: readonly AuditEntry[];
  readonly id: AuditGroupId;
};

export type AuditGroupId = 'today' | 'yesterday';

export const auditGroups: readonly AuditGroup[] = [
  {
    entries: [
      { action: 'scheduled', actor: 'sara', id: 'algorithms' },
      { action: 'completed', actor: 'user', id: 'review' },
      { action: 'rescheduled', actor: 'sara', id: 'design' },
    ],
    id: 'today',
  },
  {
    entries: [{ action: 'reminder', actor: 'user', id: 'meeting' }],
    id: 'yesterday',
  },
];

export type PlannerSuggestion = {
  readonly icon: LucideIconName;
  readonly id: PlannerSuggestionId;
};

export type PlannerSuggestionId = 'meeting' | 'photo' | 'review';

export const plannerSuggestions: readonly PlannerSuggestion[] = [
  { icon: 'calendar', id: 'review' },
  { icon: 'sparkles', id: 'meeting' },
  { icon: 'image', id: 'photo' },
];
