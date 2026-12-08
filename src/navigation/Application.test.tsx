import type { UserCredentials } from 'react-native-keychain';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getGenericPassword, setGenericPassword } from 'react-native-keychain';

import { AuthApiError, AuthServices } from '@/hooks/domain/auth/authService';
import { useSession } from '@/hooks/domain/auth/session';
import { DashboardServices } from '@/hooks/domain/dashboard/dashboardService';

import { dashboardOverviewFixture } from '@/tests/fixtures/dashboardOverview';
import TestAppWrapper from '@/tests/TestAppWrapper';

import ApplicationNavigator from './Application';

jest.mock('@/services/instance', () => ({
  getApiBaseUrl: () => Promise.resolve('https://sara.example.test/api'),
}));

jest.mock('@/hooks/domain/dashboard/dashboardService', () => ({
  DashboardServices: { overview: jest.fn() },
}));

const overview = jest.mocked(DashboardServices.overview);
const token = 'test-token';
const REFRESH_TOKEN_LENGTH = 64;
const refreshToken = 'a'.repeat(REFRESH_TOKEN_LENGTH);
const sessionId = '11111111-1111-4111-8111-111111111111';
const refreshExpiresAt = '2027-01-05T00:00:00.000Z';
const user = { email: 'jane@example.test', id: 1, name: 'Jane Doe' };
const sessionTokens = {
  expiresIn: 900,
  refreshExpiresAt,
  refreshToken,
  sessionId,
  token,
};
const storedPassword = JSON.stringify({ tokens: sessionTokens, version: 1 });
const credentials: UserCredentials = {
  password: storedPassword,
  service: 'sara.session',
  storage: 'keychain',
  username: 'https://sara.example.test/api',
};
const UNAUTHORIZED = 401;
const ELEMENT_TIMEOUT = 5000;

beforeEach(() => {
  useSession.setState(useSession.getInitialState());
  overview.mockResolvedValue(dashboardOverviewFixture);
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('shows Landing without exposing dashboard routes if no session is saved', async () => {
  render(<ApplicationNavigator />, { wrapper: TestAppWrapper });

  expect(await screen.findByTestId('landing-register')).toBeOnTheScreen();
  expect(screen.queryByRole('tab')).toBeNull();
});

it('opens the dashboard when the saved token is valid', async () => {
  jest.mocked(getGenericPassword).mockResolvedValueOnce(credentials);
  jest.spyOn(AuthServices, 'me').mockResolvedValue({
    ...user,
    emailVerified: true,
  });
  render(<ApplicationNavigator />, { wrapper: TestAppWrapper });

  expect(
    await screen.findByText('Jane Doe', {}, { timeout: ELEMENT_TIMEOUT }),
  ).toBeOnTheScreen();
});

it('opens the dashboard after sign-in and secure token storage', async () => {
  jest.spyOn(AuthServices, 'login').mockResolvedValue({
    ...sessionTokens,
    user,
  });
  jest.mocked(setGenericPassword).mockImplementationOnce(() => {
    expect(screen.queryByRole('tab')).toBeNull();
    return Promise.resolve(credentials);
  });
  render(<ApplicationNavigator />, { wrapper: TestAppWrapper });

  fireEvent.press(await screen.findByTestId('landing-login'));
  fireEvent.changeText(await screen.findByTestId('login-email'), user.email);
  fireEvent.changeText(screen.getByTestId('login-password'), 'Password123');
  await act(async () => {
    await Promise.resolve();
  });
  fireEvent.press(screen.getByTestId('login-remember'));
  fireEvent.press(screen.getByTestId('login-submit'));

  expect(
    await screen.findByText('Jane Doe', {}, { timeout: ELEMENT_TIMEOUT }),
  ).toBeOnTheScreen();
});

it('opens Login instead of the dashboard if the saved token has expired', async () => {
  jest.mocked(getGenericPassword).mockResolvedValueOnce(credentials);
  jest
    .spyOn(AuthServices, 'me')
    .mockRejectedValue(new AuthApiError(UNAUTHORIZED, 'Expired'));
  jest
    .spyOn(AuthServices, 'refresh')
    .mockRejectedValue(new AuthApiError(UNAUTHORIZED, 'Expired'));
  render(<ApplicationNavigator />, { wrapper: TestAppWrapper });

  expect(await screen.findByTestId('login-submit')).toBeOnTheScreen();
  expect(screen.queryByRole('tab')).toBeNull();
});
