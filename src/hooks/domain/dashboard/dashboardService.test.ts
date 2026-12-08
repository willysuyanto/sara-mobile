import { requestWithAuth } from '@/hooks/domain/auth/session';

import { dashboardOverviewFixture } from '@/tests/fixtures/dashboardOverview';

import { DashboardServices } from './dashboardService';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
}));

const request = jest.mocked(requestWithAuth);

describe('DashboardServices', () => {
  beforeEach(() => {
    request.mockResolvedValue({
      data: dashboardOverviewFixture,
      success: true,
    });
  });

  it('requests the overview with the device timezone and preview limit', async () => {
    await expect(
      DashboardServices.overview({
        timeZone: 'Asia/Makassar',
        upcomingLimit: 5,
      }),
    ).resolves.toEqual(dashboardOverviewFixture);

    expect(request).toHaveBeenCalledWith('dashboard/overview', {
      method: 'get',
      searchParams: {
        timeZone: 'Asia/Makassar',
        upcomingLimit: 5,
      },
    });
  });

  it('rejects an invalid overview envelope', async () => {
    request.mockResolvedValue({ data: {}, success: true });

    await expect(
      DashboardServices.overview({ timeZone: 'Asia/Makassar' }),
    ).rejects.toMatchObject({ message: 'common_error', status: 0 });
  });
});
