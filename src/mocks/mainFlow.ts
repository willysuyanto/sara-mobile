import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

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
