import type { AuthRequestOptions } from './authService';
import type { AuthUser, Session, SessionTokens } from './schema';

import {
  ACCESSIBLE,
  getGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import * as z from 'zod';
import { create } from 'zustand';

import { getApiBaseUrl } from '@/services/instance';
import { queryClient } from '@/services/queryClient';

import { AuthApiError, authRequest, AuthServices } from './authService';
import { sessionTokensSchema, tokenSchema } from './schema';

const keychain = { service: 'sara.session' };
const UNAUTHORIZED = 401;
const USER_NOT_FOUND = 404;
const GENERIC_ERROR_MESSAGE = 'common_error';
const STORED_SESSION_VERSION = 1;

const storedSessionSchema = z.object({
  tokens: sessionTokensSchema,
  version: z.literal(STORED_SESSION_VERSION),
});

type ActiveTokens = Partial<Omit<SessionTokens, 'token'>> &
  Pick<SessionTokens, 'token'>;

type SessionState =
  | { showLogin: boolean; status: 'signedOut' }
  | { status: 'checking' }
  | { status: 'restoreError' }
  | { status: 'signedIn'; user: AuthUser };

type StoredSession = z.infer<typeof storedSessionSchema>;

export const useSession = create<{ session: SessionState }>(() => ({
  session: { status: 'checking' },
}));

let activeTokens: ActiveTokens | undefined;
let pendingRefresh: Promise<SessionTokens> | undefined;
let pendingSignOut: Promise<void> | undefined;

export async function expireAfterPasswordChange() {
  await pendingRefresh?.catch(() => undefined);
  await expireSession();
}

export async function expireSession() {
  await removeToken();
  clearActiveTokens();
  queryClient.clear();
  useSession.setState({ session: { showLogin: true, status: 'signedOut' } });
}

export function refreshSessionTokens() {
  pendingRefresh ??= performRefresh().finally(() => {
    pendingRefresh = undefined;
  });
  return pendingRefresh;
}

export async function requestWithAuth(
  path: string,
  options: Omit<AuthRequestOptions, 'token'>,
) {
  if (isSigningOut()) {
    throw new AuthApiError(UNAUTHORIZED, GENERIC_ERROR_MESSAGE);
  }
  const current = activeTokens;
  if (!current) {
    await expireSession();
    throw new AuthApiError(UNAUTHORIZED, GENERIC_ERROR_MESSAGE);
  }

  try {
    return await authRequest(path, { ...options, token: current.token });
  } catch (error) {
    if (
      isSigningOut() ||
      !isUnauthorized(error) ||
      (path === 'auth/change-password' &&
        error instanceof AuthApiError &&
        error.code === 'INVALID_CREDENTIALS')
    ) {
      throw error;
    }

    let refreshed: SessionTokens;
    try {
      refreshed = await refreshSessionTokens();
    } catch (refreshError) {
      if (isSessionInvalid(refreshError)) {
        await expireSession();
      }
      throw refreshError;
    }

    try {
      return await authRequest(path, {
        ...options,
        token: refreshed.token,
      });
    } catch (retryError) {
      if (
        isUnauthorized(retryError) &&
        !(
          path === 'auth/change-password' &&
          retryError instanceof AuthApiError &&
          retryError.code === 'INVALID_CREDENTIALS'
        )
      ) {
        await expireSession();
      }
      throw retryError;
    }
  }
}

export async function saveSession(session: Session) {
  await pendingSignOut;
  const { user, ...tokens } = session;
  const backend = await getApiBaseUrl();

  const saved = await setGenericPassword(backend, serializeTokens(tokens), {
    ...keychain,
    accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  if (!saved) {
    throw new Error('Could not save the session.');
  }

  activeTokens = tokens;
  useSession.setState({ session: { status: 'signedIn', user } });
  return user;
}

export function signOut(clearCache: () => void) {
  pendingSignOut ??= performSignOut(clearCache).finally(() => {
    pendingSignOut = undefined;
  });
  return pendingSignOut;
}

async function performRefresh(): Promise<SessionTokens> {
  const current = activeTokens;
  if (!current?.refreshToken) {
    throw new AuthApiError(UNAUTHORIZED, GENERIC_ERROR_MESSAGE);
  }

  const refreshed = await AuthServices.refresh(current.refreshToken);
  if (activeTokens !== current) {
    throw new AuthApiError(UNAUTHORIZED, GENERIC_ERROR_MESSAGE);
  }

  try {
    const backend = await getApiBaseUrl();
    const saved = await setGenericPassword(
      backend,
      serializeTokens(refreshed),
      {
        ...keychain,
        accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      },
    );
    if (!saved) throw new Error('Could not save rotated tokens.');
  } catch {
    await expireSession();
    throw new AuthApiError(UNAUTHORIZED, GENERIC_ERROR_MESSAGE);
  }

  activeTokens = refreshed;
  return refreshed;
}

async function performSignOut(clearCache: () => void) {
  // Finish rotating/persisting before revoking and deleting the session.
  await pendingRefresh?.catch(() => undefined);
  await revokeSession();
  const existing = await getGenericPassword(keychain);
  if (existing && !(await resetGenericPassword(keychain))) {
    throw new Error('Could not remove the session.');
  }

  clearActiveTokens();
  clearCache();
  useSession.setState({ session: { showLogin: false, status: 'signedOut' } });
}

async function revokeSession() {
  if (!activeTokens) return;
  try {
    await AuthServices.logout(activeTokens.token);
    return;
  } catch (error) {
    if (!isUnauthorized(error)) throw error;
  }
  if (!activeTokens.refreshToken) return;
  try {
    const refreshed = await refreshSessionTokens();
    await AuthServices.logout(refreshed.token);
  } catch (error) {
    if (!isUnauthorized(error)) throw error;
  }
}

let pendingRestore: Promise<void> | undefined;

export function restoreSession() {
  pendingRestore ??= checkStoredSession().finally(() => {
    pendingRestore = undefined;
  });
  return pendingRestore;
}

async function checkStoredSession() {
  useSession.setState({ session: { status: 'checking' } });
  try {
    const credentials = await getGenericPassword(keychain);
    if (!credentials || credentials.username !== (await getApiBaseUrl())) {
      clearActiveTokens();
      useSession.setState({
        session: { showLogin: false, status: 'signedOut' },
      });
      return;
    }

    const stored = parseStoredTokens(credentials.password);
    if (!stored) {
      await expireSession();
      return;
    }

    activeTokens = stored;

    try {
      const user = await fetchProfile();
      useSession.setState({ session: { status: 'signedIn', user } });
    } catch (error) {
      if (useSession.getState().session.status === 'signedOut') {
        return;
      }
      if (!isSessionInvalid(error)) {
        throw error;
      }
      await expireSession();
    }
  } catch {
    if (useSession.getState().session.status !== 'signedOut') {
      useSession.setState({ session: { status: 'restoreError' } });
    }
  }
}

function clearActiveTokens() {
  activeTokens = undefined;
}

async function fetchProfile() {
  try {
    return await AuthServices.me(requireAccessToken());
  } catch (error) {
    if (!isUnauthorized(error) || !activeTokens?.refreshToken) {
      throw error;
    }
    const refreshed = await refreshSessionTokens();
    return AuthServices.me(refreshed.token);
  }
}

function isSessionInvalid(error: unknown) {
  return (
    error instanceof AuthApiError &&
    (error.status === UNAUTHORIZED || error.status === USER_NOT_FOUND)
  );
}

function isSigningOut() {
  return pendingSignOut !== undefined;
}

function isUnauthorized(error: unknown) {
  return error instanceof AuthApiError && error.status === UNAUTHORIZED;
}

function parseStoredTokens(password: string): ActiveTokens | undefined {
  try {
    const parsed = storedSessionSchema.safeParse(JSON.parse(password));
    if (parsed.success) {
      return parsed.data.tokens;
    }
  } catch {
    // Legacy sessions stored the raw access token.
  }
  return tokenSchema.safeParse(password).success
    ? { token: password }
    : undefined;
}

async function removeToken() {
  try {
    const existing = await getGenericPassword(keychain);
    if (existing) {
      await resetGenericPassword(keychain);
    }
  } catch {
    // Expiry must still clear in-memory state if secure storage is unavailable.
  }
}

function requireAccessToken() {
  if (!activeTokens) {
    throw new AuthApiError(UNAUTHORIZED, GENERIC_ERROR_MESSAGE);
  }
  return activeTokens.token;
}

function serializeTokens(tokens: SessionTokens) {
  const stored: StoredSession = {
    tokens,
    version: STORED_SESSION_VERSION,
  };
  return JSON.stringify(stored);
}
