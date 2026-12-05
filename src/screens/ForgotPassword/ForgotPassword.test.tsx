import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { useAuth } from '@/hooks';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import TestAppWrapper from '@/tests/TestAppWrapper';

import ForgotPassword from './ForgotPassword';

jest.mock('@/hooks', () => ({
  ...jest.requireActual<typeof import('@/hooks')>('@/hooks'),
  useAuth: jest.fn(),
}));

const TOO_MANY_REQUESTS_STATUS = 429;
const EMAIL = 'sara@sara.app';
const SERVER_ERROR = 'Terlalu banyak permintaan. Coba lagi nanti.';

type MutationOptions = {
  error?: unknown;
  pending?: boolean;
  result?: unknown;
};

const createMutation = ({
  error,
  pending = false,
  result,
}: MutationOptions = {}) => ({
  isPending: pending,
  mutate: jest.fn(
    (
      _values: unknown,
      options?: {
        onError?: (error: unknown) => void;
        onSuccess?: (result: unknown) => void;
      },
    ) => {
      if (error) {
        options?.onError?.(error);
        return;
      }
      options?.onSuccess?.(result ?? { message: '', success: true });
    },
  ),
});

type Mutation = ReturnType<typeof createMutation>;

const mockAuth = (forgotPassword: Mutation = createMutation()) => {
  jest.mocked(useAuth).mockReturnValue({
    useForgotPassword: () => forgotPassword,
    useLogin: () => createMutation(),
    useRegister: () => createMutation(),
    useResendOtp: () => createMutation(),
    useVerifyEmail: () => createMutation(),
  } as unknown as ReturnType<typeof useAuth>);
};

const createNavigation = (canGoBack = false) => ({
  canGoBack: jest.fn(() => canGoBack),
  goBack: jest.fn(),
  navigate: jest.fn(),
  reset: jest.fn(),
});

const renderScreen = (navigation = createNavigation()) =>
  render(
    <TestAppWrapper>
      <ForgotPassword
        {...({
          navigation,
          route: { key: 'forgotPassword', name: Paths.ForgotPassword },
        } as unknown as RootScreenProps<Paths.ForgotPassword>)}
      />
    </TestAppWrapper>,
  );

const flush = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

const fillEmail = async () => {
  fireEvent.changeText(screen.getByTestId('forgot-password-email'), EMAIL);
  await flush();
};

describe('ForgotPassword screen', () => {
  it('renders the Meridian title, email field, hint and actions', () => {
    mockAuth();
    renderScreen();

    expect(screen.getByText('Lupa kata sandi?')).toBeTruthy();
    expect(
      screen.getByText('Masukkan email akunmu untuk menerima tautan reset.'),
    ).toBeTruthy();
    expect(screen.getByText('Email')).toBeTruthy();
    expect(
      screen.getByText('Gunakan email yang terdaftar di SARA.'),
    ).toBeTruthy();
    expect(screen.getByText('Kirim tautan reset')).toBeTruthy();
    expect(screen.getByText('Kembali ke masuk')).toBeTruthy();
  });

  it('keeps the primary submit action available and validates the email', async () => {
    const forgotPassword = createMutation();
    mockAuth(forgotPassword);
    renderScreen();

    expect(screen.getByTestId('forgot-password-submit')).toHaveProp(
      'accessibilityState',
      { busy: false, disabled: false },
    );

    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    await flush();

    expect(forgotPassword.mutate).not.toHaveBeenCalled();
    expect(screen.getByText('Masukkan alamat email yang valid.')).toBeTruthy();
  });

  it('requests the reset link and shows a neutral confirmation', async () => {
    const forgotPassword = createMutation();
    mockAuth(forgotPassword);
    renderScreen();

    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    await waitFor(() => {
      expect(forgotPassword.mutate).toHaveBeenCalledWith(
        { email: EMAIL },
        expect.anything(),
      );
    });
    expect(
      await screen.findByText(
        'Jika email terdaftar, tautan reset telah dikirim.',
      ),
    ).toBeOnTheScreen();
  });

  it('uses the server confirmation when one is returned', async () => {
    const message = 'Jika alamat ini terdaftar, email reset sudah dikirim.';
    mockAuth(createMutation({ result: { message, success: true } }));
    renderScreen();

    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  it('shows the server error when the request fails', async () => {
    mockAuth(
      createMutation({
        error: new AuthApiError(TOO_MANY_REQUESTS_STATUS, SERVER_ERROR),
      }),
    );
    renderScreen();

    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(await screen.findByText(SERVER_ERROR)).toBeOnTheScreen();
  });

  it('falls back to the localized message for unexpected errors', async () => {
    mockAuth(createMutation({ error: new Error('boom') }));
    renderScreen();

    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(await screen.findByText('Ups! Terjadi kesalahan.')).toBeTruthy();
  });

  it('goes back to login with history', () => {
    mockAuth();
    const navigation = createNavigation(true);
    renderScreen(navigation);

    fireEvent.press(screen.getByTestId('forgot-password-back'));

    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it('navigates to login when opened directly', () => {
    mockAuth();
    const navigation = createNavigation(false);
    renderScreen(navigation);

    fireEvent.press(screen.getByTestId('forgot-password-back'));

    expect(navigation.navigate).toHaveBeenCalledWith(Paths.Login);
  });
});
