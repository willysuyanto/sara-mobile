/* eslint-disable unicorn/no-null -- The API uses null to clear a phone number. */
import type { ComponentProps } from 'react';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { Paths } from '@/navigation/paths';

import TestAppWrapper from '@/tests/TestAppWrapper';

import {
  ChangePasswordScreen,
  EditProfileScreen,
  SecurityScreen,
} from './SettingsFlow';

const navigation = { goBack: jest.fn(), navigate: jest.fn() };
const mockUpdate = jest.fn();
jest.mock('@/hooks/domain/auth/useProfile', () => ({
  useAuthSessions: () => ({ data: [] }),
  useProfile: () => ({
    data: {
      email: 'sara@example.com',
      emailVerified: true,
      id: 1,
      name: 'Sara',
      phoneNumber: null,
    },
  }),
  useProfileActions: () => ({
    password: { mutate: jest.fn() },
    photo: { mutateAsync: jest.fn() },
    update: { mutate: mockUpdate },
  }),
  useProfilePhoto: () => ({}),
}));

it('sends edited profile fields', () => {
  render(
    <EditProfileScreen
      {...({ navigation } as unknown as ComponentProps<
        typeof EditProfileScreen
      >)}
    />,
    { wrapper: TestAppWrapper },
  );
  fireEvent.changeText(screen.getByLabelText('Nama lengkap'), 'Sari');
  expect(screen.getByLabelText('Nama lengkap')).toHaveDisplayValue('Sari');
  fireEvent.press(screen.getByRole('button', { name: 'Simpan perubahan' }));
  expect(mockUpdate).toHaveBeenCalledWith(
    { name: 'Sari', phoneNumber: null },
    expect.any(Object),
  );
});

it('opens password settings from security', () => {
  render(
    <SecurityScreen
      {...({ navigation } as unknown as ComponentProps<typeof SecurityScreen>)}
    />,
    { wrapper: TestAppWrapper },
  );
  fireEvent.press(
    screen.getByRole('button', {
      name: 'Ubah kata sandi. Perbarui kata sandi',
    }),
  );
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ChangePassword);
});

it('shows mismatched confirmation and keeps submission disabled', () => {
  render(
    <ChangePasswordScreen
      {...({ navigation } as unknown as ComponentProps<
        typeof ChangePasswordScreen
      >)}
    />,
    { wrapper: TestAppWrapper },
  );
  fireEvent.changeText(screen.getByLabelText('Kata sandi baru'), 'password1');
  fireEvent.changeText(
    screen.getByLabelText('Konfirmasi kata sandi baru'),
    'different',
  );
  expect(screen.getByText('Kata sandi tidak cocok.')).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Perbarui kata sandi' }),
  ).toBeDisabled();
});
