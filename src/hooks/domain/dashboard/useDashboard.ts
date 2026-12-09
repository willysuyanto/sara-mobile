import { useQuery, useQueryClient } from '@tanstack/react-query';

import { DashboardServices } from './dashboardService';

export const enum DashboardQueryKey {
  overview = 'dashboardOverview',
}

const OVERVIEW_STALE_TIME = 30_000;
const UPCOMING_LIMIT = 5;

const useOverviewQuery = (timeZone: string, enabled = true) =>
  useQuery({
    enabled,
    queryFn: () =>
      DashboardServices.overview({
        timeZone,
        upcomingLimit: UPCOMING_LIMIT,
      }),
    queryKey: [DashboardQueryKey.overview, timeZone],
    staleTime: OVERVIEW_STALE_TIME,
  });

export const useDashboard = () => {
  const client = useQueryClient();

  const invalidateOverview = () =>
    client.invalidateQueries({ queryKey: [DashboardQueryKey.overview] });

  return {
    invalidateOverview,
    useOverviewQuery,
  };
};
