import type { DashboardOverview } from './schema';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth } from '@/hooks/domain/auth/session';

import { dashboardOverviewSchema } from './schema';

const GENERIC_ERROR_MESSAGE = 'common_error';
const NETWORK_ERROR_STATUS = 0;

export type DashboardQuery = {
  readonly timeZone: string;
  readonly todayLimit?: number;
  readonly upcomingLimit?: number;
};

export const DashboardServices = {
  overview: async ({
    timeZone,
    todayLimit,
    upcomingLimit,
  }: DashboardQuery): Promise<DashboardOverview> => {
    const searchParameters: Record<string, number | string> = { timeZone };
    if (todayLimit !== undefined) searchParameters.todayLimit = todayLimit;
    if (upcomingLimit !== undefined) {
      searchParameters.upcomingLimit = upcomingLimit;
    }

    const body = await requestWithAuth('dashboard/overview', {
      method: 'get',
      searchParams: searchParameters,
    });
    const parsed = dashboardOverviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new AuthApiError(NETWORK_ERROR_STATUS, GENERIC_ERROR_MESSAGE);
    }
    return parsed.data.data;
  },
};
