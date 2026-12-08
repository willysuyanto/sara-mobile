import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import Activity from './Activity';

describe('Activity screen', () => {
  it('renders the summary, filters and grouped sample activities', () => {
    render(<Activity />, { wrapper: TestAppWrapper });

    expect(screen.getByRole('header', { name: 'Aktivitas' })).toBeOnTheScreen();
    expect(screen.getByText('2 hari ini · 2 akan datang')).toBeOnTheScreen();
    expect(screen.getByText('Meeting kelompok')).toBeOnTheScreen();
    expect(screen.getByText('Belajar algoritma')).toBeOnTheScreen();
    expect(
      screen.getAllByRole('button', { name: 'Tambah aktivitas' }),
    ).toHaveLength(2);
  });

  it('filters activities and exposes the prepared empty state', () => {
    render(<Activity />, { wrapper: TestAppWrapper });

    fireEvent.press(screen.getByTestId('activity-filter-done'));

    expect(screen.getByText('Belum ada aktivitas')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Tambahkan aktivitas pertamamu untuk mulai mengatur hari.',
      ),
    ).toBeOnTheScreen();
  });

  it('toggles completion and removes an activity from the scheduled filter', () => {
    render(<Activity />, { wrapper: TestAppWrapper });

    fireEvent.press(screen.getAllByTestId('activity-checkbox')[0]);

    expect(screen.getByText('1 hari ini · 2 akan datang')).toBeOnTheScreen();

    fireEvent.press(screen.getByTestId('activity-filter-today'));
    expect(screen.queryByText('Meeting kelompok')).toBeNull();
  });

  it('renders the empty state when the mock has no groups', () => {
    render(<Activity data={[]} />, { wrapper: TestAppWrapper });

    expect(screen.getByText('Belum ada aktivitas')).toBeOnTheScreen();
  });
});
