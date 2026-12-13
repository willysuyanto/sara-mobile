import { requestWithAuth } from '@/hooks/domain/auth/session';

import { historyFixture } from '@/tests/fixtures/historyTimeline';

import { HistoryServices } from './historyService';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
}));

const request = jest.mocked(requestWithAuth);

const response = (data: unknown) => ({
  data,
  pagination: { count: 1, limit: 100, offset: 0, total: 1 },
  success: true,
});

describe('HistoryServices', () => {
  it('requests the first timeline page', async () => {
    const events = historyFixture();
    request.mockResolvedValue(response(events));

    await expect(HistoryServices.timeline()).resolves.toEqual(events);
    expect(request).toHaveBeenCalledWith('history/timeline', {
      method: 'get',
      searchParams: { limit: 100, offset: 0 },
    });
  });

  it('rejects an invalid timeline envelope', async () => {
    request.mockResolvedValue({ data: [{}], success: true });

    await expect(HistoryServices.timeline()).rejects.toMatchObject({
      message: 'common_error',
      status: 0,
    });
  });
});
