import type { UserCredentials } from 'react-native-keychain';

import {
  ACCESSIBLE,
  getGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';

import { getApiBaseUrl } from '@/services/instance';
import { queryClient } from '@/services/queryClient';

import { AuthApiError, AuthServices } from './authService';
import * as AuthApi from './authService';
import {
  expireSession,
  refreshSessionTokens,
  requestWithAuth,
  restoreSession,
  saveSession,
  signOut,
  useSession,
} from './session';

jest.mock('@/services/instance', () => ({ getApiBaseUrl: jest.fn() }));

const backend = 'https://sara.example.test/api';
const token = 'test-token';
const rotatedToken = 'rotated-token';
const REFRESH_TOKEN_LENGTH = 64;
const refreshToken = 'a'.repeat(REFRESH_TOKEN_LENGTH);
const rotatedRefreshToken = 'b'.repeat(REFRESH_TOKEN_LENGTH);
const sessionId = '11111111-1111-4111-8111-111111111111';
const rotatedSessionId = '22222222-2222-4222-8222-222222222222';
const refreshExpiresAt = '2027-01-05T00:00:00.000Z';
const user = { email: 'jane@example.test', id: 1, name: 'Jane Doe' };
const keychain = { service: 'sara.session' };
const tokens = {
  expiresIn: 900,
  refreshExpiresAt,
  refreshToken,
  sessionId,
  token,
};
const session = { ...tokens, user };
const rotatedTokens = {
  expiresIn: 900,
  refreshExpiresAt,
  refreshToken: rotatedRefreshToken,
  sessionId: rotatedSessionId,
  token: rotatedToken,
};
const storedPassword = JSON.stringify({ tokens, version: 1 });
const credentials: UserCredentials = {
  ...keychain,
  password: storedPassword,
  storage: 'keychain',
  username: backend,
};
const UNAUTHORIZED = 401;
const USER_NOT_FOUND = 404;

function storedTokens(password: string) {
  return JSON.parse(password) as {
    tokens: typeof tokens;
    version: number;
  };
}

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(getApiBaseUrl).mockResolvedValue(backend);
  jest.mocked(getGenericPassword).mockResolvedValue(credentials);
  await expireSession();
  jest.clearAllMocks();
  useSession.setState(useSession.getInitialState());
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('stores the token bundle and its backend securely before opening a session', async () => {
  await expect(saveSession(session)).resolves.toEqual(user);

  const [backendArgument, passwordArgument, options] =
    jest.mocked(setGenericPassword).mock.calls[0];
  expect(backendArgument).toBe(backend);
  expect(storedTokens(passwordArgument)).toEqual({ tokens, version: 1 });
  expect(options).toEqual({
    ...keychain,
    accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  expect(useSession.getState().session).toEqual({ status: 'signedIn', user });
});

it('does not open a session if secure storage rejects the write', async () => {
  jest.mocked(setGenericPassword).mockResolvedValueOnce(false);

  await expect(saveSession(session)).rejects.toThrow();

  expect(useSession.getState().session.status).toBe('checking');
});

it('keeps a non-remembered session in memory and clears stored credentials', async () => {
  await expect(saveSession(session, false)).resolves.toEqual(user);

  expect(setGenericPassword).not.toHaveBeenCalled();
  expect(resetGenericPassword).toHaveBeenCalledWith(keychain);
  expect(useSession.getState().session).toEqual({ status: 'signedIn', user });
});

it('does not open a non-remembered session if an old token cannot be removed', async () => {
  jest.mocked(resetGenericPassword).mockResolvedValueOnce(false);

  await expect(saveSession(session, false)).rejects.toThrow();

  expect(useSession.getState().session.status).toBe('checking');
});

it('checks a saved token with the backend and restores its profile', async () => {
  const me = jest
    .spyOn(AuthServices, 'me')
    .mockResolvedValue({ ...user, emailVerified: true });

  await restoreSession();

  expect(me).toHaveBeenCalledWith(token);
  expect(useSession.getState().session).toMatchObject({
    status: 'signedIn',
    user,
  });
});

it('restores a legacy token without refresh and uses it until it expires', async () => {
  jest.mocked(getGenericPassword).mockResolvedValueOnce({
    ...credentials,
    password: token,
  });
  const me = jest
    .spyOn(AuthServices, 'me')
    .mockResolvedValue({ ...user, emailVerified: true });

  await restoreSession();

  expect(me).toHaveBeenCalledWith(token);
  expect(useSession.getState().session.status).toBe('signedIn');
});

it('does not send a stored token to a different backend', async () => {
  const me = jest.spyOn(AuthServices, 'me');
  jest
    .mocked(getApiBaseUrl)
    .mockResolvedValueOnce('https://other.example.test');

  await restoreSession();

  expect(me).not.toHaveBeenCalled();
  expect(useSession.getState().session.status).toBe('signedOut');
});

it('refreshes an expired access token and persists the rotated bundle', async () => {
  const me = jest
    .spyOn(AuthServices, 'me')
    .mockRejectedValueOnce(new AuthApiError(UNAUTHORIZED, 'Expired'))
    .mockResolvedValueOnce({ ...user, emailVerified: true });
  const refresh = jest
    .spyOn(AuthServices, 'refresh')
    .mockResolvedValue(rotatedTokens);

  await restoreSession();

  expect(refresh).toHaveBeenCalledWith(refreshToken);
  expect(me).toHaveBeenLastCalledWith(rotatedToken);
  expect(useSession.getState().session).toMatchObject({
    status: 'signedIn',
    user,
  });
  const saved = jest.mocked(setGenericPassword).mock.calls.at(-1);
  expect(storedTokens(saved?.[1] ?? '').tokens).toEqual(rotatedTokens);
});

it.each([UNAUTHORIZED, USER_NOT_FOUND])(
  'clears the saved bundle and prompts for login on %s',
  async (status) => {
    const clear = jest.spyOn(queryClient, 'clear');
    jest
      .spyOn(AuthServices, 'me')
      .mockRejectedValue(new AuthApiError(status, 'Session no longer exists'));
    jest
      .spyOn(AuthServices, 'refresh')
      .mockRejectedValue(new AuthApiError(UNAUTHORIZED, 'Refresh expired'));

    await restoreSession();

    expect(resetGenericPassword).toHaveBeenCalledWith(keychain);
    expect(clear).toHaveBeenCalled();
    expect(useSession.getState().session).toEqual({
      showLogin: true,
      status: 'signedOut',
    });
  },
);

it('keeps the saved token on a transient failure and can retry', async () => {
  jest
    .spyOn(AuthServices, 'me')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce({ ...user, emailVerified: true });

  await restoreSession();
  expect(useSession.getState().session.status).toBe('restoreError');
  expect(resetGenericPassword).not.toHaveBeenCalled();

  await restoreSession();
  expect(useSession.getState().session.status).toBe('signedIn');
});

it('shares one refresh request across concurrent callers', async () => {
  await saveSession(session, false);
  const refresh = jest
    .spyOn(AuthServices, 'refresh')
    .mockResolvedValue(rotatedTokens);

  const [first, second] = await Promise.all([
    refreshSessionTokens(),
    refreshSessionTokens(),
  ]);

  expect(refresh).toHaveBeenCalledTimes(1);
  expect(first).toEqual(rotatedTokens);
  expect(second).toEqual(rotatedTokens);
});

it('retries an authenticated request once after refreshing on 401', async () => {
  await saveSession(session, false);
  const request = jest
    .spyOn(AuthApi, 'authRequest')
    .mockRejectedValueOnce(new AuthApiError(UNAUTHORIZED, 'Expired'))
    .mockResolvedValueOnce({ data: 'ok', success: true });
  jest.spyOn(AuthServices, 'refresh').mockResolvedValue(rotatedTokens);

  await expect(
    requestWithAuth('dashboard/overview', { method: 'get' }),
  ).resolves.toEqual({ data: 'ok', success: true });

  expect(request).toHaveBeenNthCalledWith(1, 'dashboard/overview', {
    method: 'get',
    token,
  });
  expect(request).toHaveBeenNthCalledWith(2, 'dashboard/overview', {
    method: 'get',
    token: rotatedToken,
  });
});

it('keeps the session when refresh fails transiently', async () => {
  await saveSession(session, false);
  const clear = jest.spyOn(queryClient, 'clear');
  jest
    .spyOn(AuthApi, 'authRequest')
    .mockRejectedValue(new AuthApiError(UNAUTHORIZED, 'Expired'));
  jest.spyOn(AuthServices, 'refresh').mockRejectedValue(new Error('Offline'));

  await expect(
    requestWithAuth('dashboard/overview', { method: 'get' }),
  ).rejects.toThrow('Offline');

  expect(clear).not.toHaveBeenCalled();
  expect(useSession.getState().session).toEqual({ status: 'signedIn', user });
});

it('ends the session if rotated tokens cannot be persisted', async () => {
  await saveSession(session);
  jest.mocked(setGenericPassword).mockResolvedValueOnce(false);
  jest.spyOn(AuthServices, 'refresh').mockResolvedValue(rotatedTokens);

  await expect(refreshSessionTokens()).rejects.toMatchObject({
    message: 'common_error',
    status: UNAUTHORIZED,
  });

  expect(useSession.getState().session).toEqual({
    showLogin: true,
    status: 'signedOut',
  });
});

it('keeps the session and its cache if secure sign-out fails', async () => {
  const clearCache = jest.fn();
  useSession.setState({ session: { status: 'signedIn', user } });
  jest.mocked(resetGenericPassword).mockResolvedValueOnce(false);

  await expect(signOut(clearCache)).rejects.toThrow();

  expect(clearCache).not.toHaveBeenCalled();
  expect(useSession.getState().session.status).toBe('signedIn');
});

it('signs out a non-remembered session that has no stored token', async () => {
  const clearCache = jest.fn();
  useSession.setState({ session: { status: 'signedIn', user } });
  jest.mocked(getGenericPassword).mockResolvedValueOnce(false);

  await signOut(clearCache);

  expect(resetGenericPassword).not.toHaveBeenCalled();
  expect(clearCache).toHaveBeenCalledTimes(1);
  expect(useSession.getState().session.status).toBe('signedOut');
});
