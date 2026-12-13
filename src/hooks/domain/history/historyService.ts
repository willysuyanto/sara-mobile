import type { HistoryEvent } from './schema';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth } from '@/hooks/domain/auth/session';

import { historyTimelineSchema } from './schema';

const PAGE_SIZE = 100;
const GENERIC_ERROR_MESSAGE = 'common_error';
const NETWORK_ERROR_STATUS = 0;

export const HistoryServices = {
  timeline: async (): Promise<HistoryEvent[]> => {
    // shortcut: first page only; add scroll paging when older history is needed.
    const parsed = historyTimelineSchema.safeParse(
      await requestWithAuth('history/timeline', {
        method: 'get',
        searchParams: { limit: PAGE_SIZE, offset: 0 },
      }),
    );
    if (!parsed.success) {
      throw new AuthApiError(NETWORK_ERROR_STATUS, GENERIC_ERROR_MESSAGE);
    }
    return parsed.data.data;
  },
};
