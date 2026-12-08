import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import HistoryScreen from './HistoryScreen';

describe('History screen', () => {
  it('renders grouped audit entries and the privacy note', () => {
    render(<HistoryScreen />, { wrapper: TestAppWrapper });

    expect(screen.getByRole('header', { name: 'Riwayat' })).toBeOnTheScreen();
    expect(screen.getByText('Belajar algoritma')).toBeOnTheScreen();
    expect(screen.getByText('Review materi APPL')).toBeOnTheScreen();
    expect(screen.getByText('Hari ini · 7 Okt')).toBeOnTheScreen();
    expect(screen.getByText('Kemarin · 6 Okt')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Data aktivitasmu tersimpan aman dan hanya terlihat olehmu.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId('audit-connector')).toHaveLength(2);
  });

  it('filters entries by actor', () => {
    render(<HistoryScreen />, { wrapper: TestAppWrapper });

    fireEvent.press(screen.getByTestId('history-filter-user'));

    expect(screen.getByText('Review materi APPL')).toBeOnTheScreen();
    expect(screen.queryByText('Belajar algoritma')).toBeNull();
  });

  it('renders the prepared empty state', () => {
    render(<HistoryScreen data={[]} />, { wrapper: TestAppWrapper });

    expect(screen.getByText('Belum ada riwayat')).toBeOnTheScreen();
  });
});
