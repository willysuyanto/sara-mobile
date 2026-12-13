import { useQuery } from '@tanstack/react-query';

import { HistoryServices } from './historyService';

export const enum HistoryQueryKey {
  timeline = 'historyTimeline',
}

export function useHistoryTimeline(enabled = true) {
  return useQuery({
    enabled,
    queryFn: HistoryServices.timeline,
    queryKey: [HistoryQueryKey.timeline],
  });
}
