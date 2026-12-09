import type { ComponentProps } from 'react';

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';

import { ActivityServices } from '@/hooks/domain/activity/activityService';
import { ActivityQueryKey } from '@/hooks/domain/activity/useActivity';
import { Paths } from '@/navigation/paths';

import { activityFixture } from '@/tests/fixtures/activities';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import Activity from './Activity';

jest.mock('@/hooks/domain/activity/activityService', () => ({
  ActivityServices: { list: jest.fn(), setStatus: jest.fn() },
}));

const navigation = { navigate: jest.fn() };
const NOON = 12;
const renderActivity = () =>
  render(
    <Activity
      {...({
        navigation,
        route: { key: 'activity', name: Paths.Aktivitas },
      } as unknown as ComponentProps<typeof Activity>)}
    />,
    { wrapper: TestAppWrapper },
  );

beforeEach(() => {
  testQueryClient.clear();
  jest.clearAllMocks();
  const today = new Date();
  today.setHours(NOON, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  jest.mocked(ActivityServices.list).mockResolvedValue([
    { ...activityFixture, waktuMulai: today.toISOString() },
    {
      ...activityFixture,
      idAktivitas: 2,
      namaAktivitas: 'Belajar algoritma',
      waktuMulai: tomorrow.toISOString(),
    },
  ]);
});

afterEach(() => {
  jest.restoreAllMocks();
  testQueryClient.clear();
});

it('renders API activities and navigates to create and detail', async () => {
  renderActivity();
  expect(
    await screen.findByText('1 hari ini · 1 akan datang'),
  ).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Meeting kelompok' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityDetail, {
    id: 1,
  });
  fireEvent.press(
    screen.getAllByRole('button', { name: 'Tambah aktivitas' })[0],
  );
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityCreate);
});

it('keeps a fixed header and prevents the filter row from expanding the list gaps', async () => {
  renderActivity();
  await screen.findByText('Meeting kelompok');
  const HEADER_TOP = 12;
  const HEADER_BOTTOM = 8;
  const HORIZONTAL = 24;
  const CONTENT_TOP = 4;
  const CONTENT_BOTTOM = 16;
  const CONTENT_GAP = 12;
  expect(screen.getByTestId('activity-header')).toHaveStyle({
    paddingBottom: HEADER_BOTTOM,
    paddingHorizontal: HORIZONTAL,
    paddingTop: HEADER_TOP,
  });
  expect(screen.getByTestId('activity-content')).toHaveProp(
    'contentContainerStyle',
    expect.arrayContaining([
      { paddingHorizontal: HORIZONTAL },
      { paddingBottom: CONTENT_BOTTOM },
      { paddingTop: CONTENT_TOP },
      { gap: CONTENT_GAP },
    ]),
  );
  expect(screen.getByTestId('activity-filters')).toHaveStyle({ flexGrow: 0 });
  const SECTION_HEIGHT = 44;
  expect(screen.getByTestId('activity-section-today')).toHaveStyle({
    minHeight: SECTION_HEIGHT,
  });
});

it('asks for confirmation in the app dialog before reopening a completed activity', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  jest
    .mocked(ActivityServices.list)
    .mockResolvedValueOnce([{ ...activityFixture, status: 'DONE' }]);
  renderActivity();
  await screen.findByText('Meeting kelompok');
  fireEvent.press(screen.getByTestId('activity-filter-done'));
  fireEvent.press(screen.getByRole('checkbox', { name: 'Meeting kelompok' }));

  expect(
    await screen.findByText('Buka kembali aktivitas ini?'),
  ).toBeOnTheScreen();
  expect(alert).not.toHaveBeenCalled();
  expect(ActivityServices.setStatus).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Buka kembali aktivitas' }),
  );
  await waitFor(() => {
    expect(ActivityServices.setStatus).toHaveBeenCalledWith(
      { id: 1, status: 'TO DO' },
      expect.anything(),
    );
  });
});

it('optimistically updates the checklist, filters and counts before the API responds, then rolls back on failure', async () => {
  let rejectRequest: ((error: Error) => void) | undefined;
  jest.mocked(ActivityServices.setStatus).mockImplementationOnce(
    () =>
      new Promise((_resolve, reject) => {
        rejectRequest = reject;
      }),
  );
  renderActivity();
  await screen.findByText('Meeting kelompok');
  fireEvent.press(screen.getByRole('checkbox', { name: 'Meeting kelompok' }));
  expect(
    await screen.findByText('0 hari ini · 1 akan datang'),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('checkbox', { checked: true, name: 'Meeting kelompok' }),
  ).toHaveProp('accessibilityState', {
    busy: true,
    checked: true,
    disabled: true,
  });
  fireEvent.press(screen.getByTestId('activity-filter-done'));
  expect(screen.getByText('Meeting kelompok')).toBeOnTheScreen();
  expect(screen.queryByText('Belajar algoritma')).toBeNull();
  fireEvent.press(screen.getByRole('checkbox', { name: 'Meeting kelompok' }));
  expect(ActivityServices.setStatus).toHaveBeenCalledTimes(1);

  await act(async () => {
    rejectRequest?.(new Error('Offline'));
    await Promise.resolve();
  });

  expect(
    await screen.findByText('1 hari ini · 1 akan datang'),
  ).toBeOnTheScreen();
  expect(screen.getByText('Belum ada aktivitas')).toBeOnTheScreen();
  expect(Toast.show).toHaveBeenCalledWith({
    text1: 'Aktivitas gagal diperbarui. Status sebelumnya telah dipulihkan.',
    type: 'error',
  });
  expect(testQueryClient.getQueryData([ActivityQueryKey.list])).toEqual(
    await ActivityServices.list(),
  );
});

it('shows empty and failed states without inventing sample activities', async () => {
  jest.mocked(ActivityServices.list).mockResolvedValueOnce([]);
  const view = renderActivity();
  expect(await screen.findByText('Belum ada aktivitas')).toBeOnTheScreen();
  expect(screen.queryByTestId('activity-filters')).toBeNull();
  expect(screen.queryByText('0 hari ini · 0 akan datang')).toBeNull();
  expect(screen.getByTestId('activity-empty')).toHaveStyle({
    justifyContent: 'center',
  });
  fireEvent.press(
    screen.getByRole('button', { name: 'Buat aktivitas manual' }),
  );
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityCreate);
  fireEvent.press(screen.getByRole('button', { name: 'Susun dengan SARA' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.Sara);
  view.unmount();
  testQueryClient.clear();
  jest
    .mocked(ActivityServices.list)
    .mockRejectedValueOnce(new Error('Offline'));
  renderActivity();
  expect(await screen.findByText('Gagal memuat aktivitas')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }));
  await waitFor(() => {
    expect(screen.getByText('Meeting kelompok')).toBeOnTheScreen();
  });
});
