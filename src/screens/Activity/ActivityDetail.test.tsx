import type { ComponentProps } from 'react';

import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { ActivityServices } from '@/hooks/domain/activity/activityService';
import { Paths } from '@/navigation/paths';
import { semanticColorsLight } from '@/theme/tokens';

import { activityFixture, reminderFixture } from '@/tests/fixtures/activities';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import ActivityDetail from './ActivityDetail';

jest.mock('@/hooks/domain/activity/activityService', () => ({
  ActivityServices: {
    detail: jest.fn(),
    reminders: jest.fn(),
    remove: jest.fn(),
  },
}));

it('loads activity details and requires confirmation before deleting', async () => {
  testQueryClient.clear();
  jest.mocked(ActivityServices.detail).mockResolvedValue(activityFixture);
  jest.mocked(ActivityServices.reminders).mockResolvedValue([reminderFixture]);
  jest.mocked(ActivityServices.remove).mockResolvedValue();
  const navigation = { goBack: jest.fn(), navigate: jest.fn() };
  render(
    <ActivityDetail
      {...({
        navigation,
        route: { key: 'detail', name: Paths.ActivityDetail, params: { id: 1 } },
      } as unknown as ComponentProps<typeof ActivityDetail>)}
    />,
    { wrapper: TestAppWrapper },
  );
  expect(await screen.findByText('Meeting kelompok')).toBeOnTheScreen();
  expect(await screen.findByText('Pengingat aktif')).toBeOnTheScreen();
  expect(screen.getByTestId('activity-meta-card')).toHaveStyle({
    backgroundColor: semanticColorsLight.bgSubtle,
    overflow: 'hidden',
    padding: 0,
  });
  expect(screen.getByTestId('activity-detail-waves')).toHaveStyle({
    bottom: 0,
    left: 0,
    width: '100%',
  });
  expect(screen.getByTestId('activity-detail-accent')).toBeOnTheScreen();
  expect(screen.getByTestId('activity-reminder-card')).toHaveStyle({
    flexDirection: 'row',
  });
  expect(screen.getByText(/Pengingat 15 menit sebelumnya/)).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Edit aktivitas' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityEdit, {
    id: 1,
  });
  fireEvent.press(screen.getByRole('button', { name: 'Hapus' }));
  expect(screen.getByText('Hapus aktivitas ini?')).toBeOnTheScreen();
  expect(
    screen.getByTestId('dialog-destructive-illustration'),
  ).toBeOnTheScreen();
  expect(ActivityServices.remove).not.toHaveBeenCalled();
  fireEvent.press(screen.getAllByRole('button', { name: 'Hapus' })[0]);
  await waitFor(() => {
    expect(ActivityServices.remove).toHaveBeenCalledWith(1, expect.anything());
  });
  await waitFor(() => {
    expect(navigation.goBack).toHaveBeenCalled();
  });
});
