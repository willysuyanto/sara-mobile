import type { ComponentProps } from 'react';

import { usePreventRemove } from '@react-navigation/native';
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
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { Paths } from '@/navigation/paths';

import { activityFixture, reminderFixture } from '@/tests/fixtures/activities';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import ActivityEditor from './ActivityEditor';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  usePreventRemove: jest.fn(),
}));
jest.mock('@/hooks/domain/activity/activityService', () => ({
  ActivityServices: {
    create: jest.fn(),
    detail: jest.fn(),
    reminders: jest.fn(),
    runReminder: jest.fn(),
    update: jest.fn(),
  },
}));

const navigation = {
  dispatch: jest.fn(),
  goBack: jest.fn(),
  replace: jest.fn(),
};
const CONFLICT_STATUS = 409;
const renderEditor = (editing = false) =>
  render(
    <ActivityEditor
      {...({
        navigation,
        route: {
          key: 'editor',
          name: editing ? Paths.ActivityEdit : Paths.ActivityCreate,
          params: editing ? { id: 1 } : undefined,
        },
      } as unknown as ComponentProps<typeof ActivityEditor>)}
    />,
    { wrapper: TestAppWrapper },
  );

beforeEach(() => {
  testQueryClient.clear();
  jest.clearAllMocks();
  jest.mocked(ActivityServices.detail).mockResolvedValue(activityFixture);
  jest.mocked(ActivityServices.reminders).mockResolvedValue([reminderFixture]);
  jest.mocked(ActivityServices.create).mockResolvedValue(activityFixture);
  jest.mocked(ActivityServices.update).mockResolvedValue(activityFixture);
  jest.mocked(ActivityServices.runReminder).mockResolvedValue();
});

afterEach(() => {
  testQueryClient.clear();
});

it('validates an empty name and creates an activity with an atomic inline reminder', async () => {
  renderEditor();
  expect(jest.mocked(usePreventRemove).mock.lastCall?.[0]).toBe(false);
  fireEvent.press(screen.getByRole('button', { name: 'Simpan aktivitas' }));
  expect(
    await screen.findByText('Isi nama aktivitas (maksimal 200 karakter).'),
  ).toBeOnTheScreen();
  expect(ActivityServices.create).not.toHaveBeenCalled();
  fireEvent.changeText(
    screen.getByTestId('activity-name'),
    'Presentasi proyek APPL',
  );
  fireEvent.changeText(screen.getByTestId('activity-notes'), 'Siapkan slide');
  expect(screen.getByTestId('activity-notes')).toHaveProp('multiline', true);
  fireEvent.press(screen.getByTestId('activity-reminder-enabled'));
  fireEvent.press(screen.getByRole('button', { name: 'Simpan aktivitas' }));
  await waitFor(() => {
    expect(Toast.show).toHaveBeenCalledWith({
      text1: 'Aktivitasmu telah disimpan.',
      type: 'success',
    });
  });
  expect(navigation.goBack).toHaveBeenCalled();
  expect(navigation.replace).not.toHaveBeenCalled();
  expect(screen.queryByText('Aktivitas tersimpan')).toBeNull();
  const payload = jest.mocked(ActivityServices.create).mock.calls[0][0];
  expect(payload).toMatchObject({
    catatan: 'Siapkan slide',
    namaAktivitas: 'Presentasi proyek APPL',
  });
  expect(payload).toHaveProperty('reminder.triggerAt', expect.any(String));
  expect(ActivityServices.runReminder).not.toHaveBeenCalled();
});

it('warns about unsaved changes with the app dialog instead of a native alert', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  renderEditor();
  fireEvent.changeText(screen.getByTestId('activity-name'), 'Draft');
  const prevent = jest.mocked(usePreventRemove).mock.calls.at(-1)?.[1];
  act(() => {
    prevent?.({ data: { action: { type: 'GO_BACK' } } } as never);
  });

  expect(await screen.findByText('Tinggalkan halaman ini?')).toBeOnTheScreen();
  expect(alert).not.toHaveBeenCalled();
  expect(screen.getByTestId('dialog-warning-illustration')).toHaveStyle({
    height: 72,
    width: 96,
  });
  expect(screen.getByTestId('dialog-illustration')).toHaveStyle({
    alignItems: 'center',
    justifyContent: 'center',
  });
  fireEvent.press(screen.getByRole('button', { name: 'Tinggalkan' }));
  expect(navigation.dispatch).toHaveBeenCalledWith({ type: 'GO_BACK' });
  expect(screen.queryByText('Tinggalkan halaman ini?')).not.toBeOnTheScreen();
});

it('renders the reminder preview with label typography', () => {
  renderEditor();
  fireEvent.press(screen.getByTestId('activity-reminder-enabled'));
  expect(screen.getByText(/Akan diingatkan pukul/)).toHaveStyle({
    fontSize: 14,
  });
});

it('confirms edits and retries only the unfinished reminder after a partial save', async () => {
  jest
    .mocked(ActivityServices.runReminder)
    .mockRejectedValueOnce(new Error('Offline'));
  renderEditor(true);
  fireEvent.changeText(
    await screen.findByTestId('activity-name'),
    'Meeting updated',
  );
  fireEvent.press(screen.getByRole('button', { name: '30 mnt' }));
  fireEvent.press(screen.getByRole('button', { name: 'Simpan perubahan' }));
  expect(await screen.findByText('Simpan perubahan?')).toBeOnTheScreen();
  expect(screen.getByTestId('dialog-primary-illustration')).toBeOnTheScreen();
  expect(ActivityServices.update).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Simpan' }));
  expect(
    await screen.findByRole('button', {
      name: 'Coba lagi perubahan pengingat',
    }),
  ).toBeOnTheScreen();
  expect(ActivityServices.update).toHaveBeenCalledTimes(1);
  expect(Toast.show).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Coba lagi perubahan pengingat' }),
  );
  await waitFor(() => {
    expect(Toast.show).toHaveBeenCalledTimes(1);
  });
  expect(navigation.goBack).toHaveBeenCalled();
  expect(ActivityServices.update).toHaveBeenCalledTimes(1);
  expect(ActivityServices.runReminder).toHaveBeenCalledTimes(2);
});

it('keeps edits on a server conflict and does not send reminder changes', async () => {
  jest
    .mocked(ActivityServices.update)
    .mockRejectedValueOnce(
      new AuthApiError(
        CONFLICT_STATUS,
        'Pengingat tidak aman untuk dipindahkan',
      ),
    );
  renderEditor(true);
  fireEvent.changeText(
    await screen.findByTestId('activity-name'),
    'Keep this draft',
  );
  fireEvent.press(screen.getByRole('button', { name: 'Simpan perubahan' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Simpan' }));
  expect(
    await screen.findByText('Pengingat tidak aman untuk dipindahkan'),
  ).toBeOnTheScreen();
  expect(screen.getByTestId('activity-name')).toHaveProp(
    'value',
    'Keep this draft',
  );
  expect(ActivityServices.runReminder).not.toHaveBeenCalled();
});

it('rejects a past create date selected by the native picker', async () => {
  renderEditor();
  fireEvent.changeText(screen.getByTestId('activity-name'), 'Too late');
  fireEvent.press(screen.getByRole('button', { name: 'Tanggal' }));
  fireEvent(
    screen.getByTestId('activity-datetime-picker'),
    'valueChange',
    {},
    new Date('2020-01-01T00:00:00.000Z'),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Simpan aktivitas' }));
  await waitFor(() => {
    expect(
      screen.getByText('Pilih waktu mulai yang akan datang.'),
    ).toBeOnTheScreen();
  });
  expect(ActivityServices.create).not.toHaveBeenCalled();
});
