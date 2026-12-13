import { fireEvent, render, screen } from '@testing-library/react-native';

import { HistoryServices } from '@/hooks/domain/history/historyService';

import { historyFixture } from '@/tests/fixtures/historyTimeline';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import HistoryScreen from './HistoryScreen';

jest.mock('@/hooks/domain/history/historyService', () => ({
  HistoryServices: { timeline: jest.fn() },
}));

const timeline = jest.mocked(HistoryServices.timeline);

type Data = Parameters<typeof HistoryScreen>[0]['data'];

const renderHistory = (data?: Data) =>
  render(
    data === undefined ? <HistoryScreen /> : <HistoryScreen data={data} />,
    {
      wrapper: TestAppWrapper,
    },
  );

describe('History screen', () => {
  beforeEach(() => {
    testQueryClient.clear();
    timeline.mockResolvedValue(historyFixture());
  });

  it('renders the timeline grouped by day with the privacy note', async () => {
    renderHistory();

    expect(await screen.findByText('Review materi APPL')).toBeOnTheScreen();
    expect(screen.getByText('Belajar algoritma')).toBeOnTheScreen();
    expect(screen.getByText('Meeting kelompok')).toBeOnTheScreen();
    expect(screen.getByText(/^Hari ini ·/)).toBeOnTheScreen();
    expect(screen.getByText(/^Kemarin ·/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'SARA' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Data aktivitasmu tersimpan aman dan hanya terlihat olehmu.',
      ),
    ).toBeOnTheScreen();
  });

  it('filters entries by actor', async () => {
    renderHistory();
    await screen.findByText('Belajar algoritma');

    fireEvent.press(screen.getByTestId('history-filter-user'));

    expect(screen.getByText('Review materi APPL')).toBeOnTheScreen();
    expect(screen.queryByText('Belajar algoritma')).toBeNull();
    expect(screen.queryByText('Meeting kelompok')).toBeNull();
  });

  it('renders the empty state when the timeline is empty', async () => {
    timeline.mockResolvedValue([]);
    renderHistory();

    expect(await screen.findByText('Belum ada riwayat')).toBeOnTheScreen();
  });

  it('shows skeletons while the timeline loads', () => {
    timeline.mockReturnValue(new Promise(() => {}));
    renderHistory();

    expect(screen.getByTestId('history-loading')).toBeOnTheScreen();
  });

  it('retries when the timeline fails', async () => {
    timeline.mockRejectedValue(new Error('offline'));
    renderHistory();

    expect(
      await screen.findByText('Riwayat belum bisa dimuat'),
    ).toBeOnTheScreen();

    timeline.mockResolvedValue(historyFixture());
    fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }));

    expect(await screen.findByText('Review materi APPL')).toBeOnTheScreen();
  });

  it('renders injected data without fetching', () => {
    timeline.mockRejectedValue(new Error('offline'));
    renderHistory(historyFixture());

    expect(screen.getByText('Review materi APPL')).toBeOnTheScreen();
    expect(screen.queryByText('Riwayat belum bisa dimuat')).toBeNull();
  });
});
