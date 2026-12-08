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
const RESET_TOKEN_LENGTH = 64;
const RESET_TOKEN = 'a'.repeat(RESET_TOKEN_LENGTH);
const CODE = '012345';
const PASSWORD = 'NewPassw0rd!';
const BAD_REQUEST_STATUS = 400;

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
  reset: jest.fn(),
});

type Mutation = ReturnType<typeof createMutation>;

const mockAuth = (
  forgotPassword: Mutation = createMutation(),
  verifyResetOtp: Mutation = createMutation({
    result: { expiresIn: 600, resetToken: RESET_TOKEN },
  }),
  resetPassword: Mutation = createMutation(),
) => {
  jest.mocked(useAuth).mockReturnValue({
    useForgotPassword: () => forgotPassword,
    useLogin: () => createMutation(),
    useRegister: () => createMutation(),
    useResendOtp: () => createMutation(),
    useResetPassword: () => resetPassword,
    useVerifyEmail: () => createMutation(),
    useVerifyResetOtp: () => verifyResetOtp,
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
      screen.getByText('Masukkan email akunmu untuk menerima kode pemulihan.'),
    ).toBeTruthy();
    expect(screen.getByText('Email')).toBeTruthy();
    expect(
      screen.getByText('Gunakan email yang terdaftar di SARA.'),
    ).toBeTruthy();
    expect(screen.getByText('Kirim kode pemulihan')).toBeTruthy();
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

  it('requests a recovery code and shows a neutral confirmation', async () => {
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
        'Jika akun memenuhi syarat, kode pemulihan akan dikirim saat diizinkan.',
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

  it('completes recovery with the OTP and one-use token, then returns to login', async () => {
    const forgotPassword = createMutation();
    const verifyResetOtp = createMutation({
      result: { expiresIn: 600, resetToken: RESET_TOKEN },
    });
    const resetPassword = createMutation();
    mockAuth(forgotPassword, verifyResetOtp, resetPassword);
    const navigation = createNavigation();
    renderScreen(navigation);

    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-code'),
      CODE,
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    await waitFor(() => {
      expect(verifyResetOtp.mutate).toHaveBeenCalledWith(
        { code: CODE, email: EMAIL },
        expect.anything(),
      );
    });
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-new-password'),
      PASSWORD,
    );
    fireEvent.changeText(
      screen.getByTestId('forgot-password-confirm-password'),
      PASSWORD,
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(await screen.findByText('Kata sandi direset')).toBeOnTheScreen();
    expect(resetPassword.mutate).toHaveBeenCalledWith(
      {
        confirmPassword: PASSWORD,
        email: EMAIL,
        newPassword: PASSWORD,
        resetToken: RESET_TOKEN,
      },
      expect.anything(),
    );
    expect(resetPassword.reset).toHaveBeenCalled();
    expect(verifyResetOtp.reset).toHaveBeenCalled();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    expect(navigation.reset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: Paths.Login, params: { email: EMAIL } }],
    });
  });

  it('keeps an invalid recovery OTP on the verification step', async () => {
    const verifyResetOtp = createMutation({
      error: new AuthApiError(
        BAD_REQUEST_STATUS,
        'Kode tidak valid atau kedaluwarsa',
      ),
    });
    mockAuth(createMutation(), verifyResetOtp);
    renderScreen();
    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-code'),
      CODE,
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(
      await screen.findByText('Kode tidak valid atau kedaluwarsa'),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('forgot-password-new-password')).toBeNull();
  });

  it('does not submit incomplete OTPs or mismatched passwords', async () => {
    const verifyResetOtp = createMutation({
      result: { expiresIn: 600, resetToken: RESET_TOKEN },
    });
    const resetPassword = createMutation();
    mockAuth(createMutation(), verifyResetOtp, resetPassword);
    renderScreen();
    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-code'),
      '123',
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    expect(await screen.findByText('Masukkan kode 6 digit.')).toBeOnTheScreen();
    expect(verifyResetOtp.mutate).not.toHaveBeenCalled();
    fireEvent.changeText(screen.getByTestId('forgot-password-code'), CODE);
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-new-password'),
      PASSWORD,
    );
    fireEvent.changeText(
      screen.getByTestId('forgot-password-confirm-password'),
      'Different1!',
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(
      await screen.findByText('Kata sandi tidak cocok.'),
    ).toBeOnTheScreen();
    expect(resetPassword.mutate).not.toHaveBeenCalled();
  });

  it('allows requesting a fresh code after a reset token expires', async () => {
    mockAuth(
      createMutation(),
      createMutation({ result: { expiresIn: 600, resetToken: RESET_TOKEN } }),
      createMutation({
        error: new AuthApiError(BAD_REQUEST_STATUS, 'Token kedaluwarsa'),
      }),
    );
    renderScreen();
    await fillEmail();
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-code'),
      CODE,
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));
    fireEvent.changeText(
      await screen.findByTestId('forgot-password-new-password'),
      PASSWORD,
    );
    fireEvent.changeText(
      screen.getByTestId('forgot-password-confirm-password'),
      PASSWORD,
    );
    fireEvent.press(screen.getByTestId('forgot-password-submit'));

    expect(await screen.findByText('Token kedaluwarsa')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Minta kode baru' }));
    expect(screen.getByTestId('forgot-password-email')).toBeOnTheScreen();
    expect(screen.queryByTestId('forgot-password-new-password')).toBeNull();
  });

  it('uses forgot-password, not email verification resend, after the cooldown', async () => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'setImmediate'] });
    try {
      const forgotPassword = createMutation();
      mockAuth(forgotPassword);
      renderScreen();
      await fillEmail();
      fireEvent.press(screen.getByTestId('forgot-password-submit'));
      await flush();
      expect(screen.getByTestId('forgot-password-resend')).toHaveProp(
        'accessibilityState',
        { busy: false, disabled: true },
      );
      const COOLDOWN_SECONDS = 60;
      const ONE_SECOND = 1000;
      for (let second = 0; second < COOLDOWN_SECONDS; second += 1) {
        act(() => {
          jest.advanceTimersByTime(ONE_SECOND);
        });
      }
      fireEvent.press(screen.getByTestId('forgot-password-resend'));
      expect(forgotPassword.mutate).toHaveBeenCalledTimes(2);
      expect(forgotPassword.mutate).toHaveBeenLastCalledWith(
        { email: EMAIL },
        expect.anything(),
      );
    } finally {
      jest.useRealTimers();
    }
  });
});
