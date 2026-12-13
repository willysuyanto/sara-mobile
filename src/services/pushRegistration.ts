/* eslint-disable unicorn/no-null -- The API revokes tokens using null. */
import 'react-native-get-random-values';

import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { checkNotifications, RESULTS } from 'react-native-permissions';
import * as z from 'zod';
import { create } from 'zustand';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { requestWithAuth, useSession } from '@/hooks/domain/auth/session';

import { getApiBaseUrl } from '@/services/instance';

import { getFCMToken } from './messaging';

const storage = createMMKV({ id: 'sara.push' });
const INSTALLATION_KEY = 'installationId';
const DEVICE_KEY = 'device.';
const REQUEST_TIMEOUT = 5000;
const NOT_FOUND = 404;
const RANDOM_BYTES = 16;
const HEX_RADIX = 16;
const deviceEnvelope = z.object({
  data: z.object({ idDevice: z.number().int().positive() }),
  success: z.literal(true),
});
type RegistrationStatus = 'error' | 'idle' | 'registered' | 'registering';
export const usePushRegistration = create<{ status: RegistrationStatus }>(
  () => ({ status: 'idle' }),
);
let generation = 0;
let pending: Promise<void> | undefined;
let suspended = false;
let queued = false;

export function reconcilePushRegistration() {
  if (suspended) return Promise.resolve();
  if (pending) {
    queued = true;
    return pending;
  }
  const version = ++generation;
  const session = useSession.getState().session;
  if (session.status !== 'signedIn') return Promise.resolve();
  const current = () =>
    !suspended &&
    version === generation &&
    useSession.getState().session === session;
  usePushRegistration.setState({ status: 'registering' });
  pending = (async () => {
    const { status } = await checkNotifications();
    const backend = await getApiBaseUrl();
    if (!current()) return;
    const granted = status === RESULTS.GRANTED || status === RESULTS.LIMITED;
    const storedId = storage.getNumber(deviceKey(session.user.id, backend));
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
    if (!granted) {
      const notificationPermission =
        status === RESULTS.UNAVAILABLE ? 'UNKNOWN' : 'DENIED';
      let needsRegistration = !storedId;
      if (storedId) {
        try {
          await requestWithAuth(`devices/${storedId}`, {
            json: { fcmToken: null, notificationPermission },
            method: 'patch',
            timeout: REQUEST_TIMEOUT,
          });
        } catch (error_) {
          if (!(error_ instanceof AuthApiError) || error_.status !== NOT_FOUND)
            throw error_;
          needsRegistration = true;
        }
      }
      if (!current()) return;
      if (needsRegistration) {
        const body = await requestWithAuth('devices', {
          json: {
            installationId: installationId(),
            notificationPermission,
            platform: Platform.OS,
          },
          method: 'post',
          timeout: REQUEST_TIMEOUT,
        });
        const result = deviceEnvelope.safeParse(body);
        if (!result.success) throw new AuthApiError(0, 'common_error');
        if (current())
          storage.set(
            deviceKey(session.user.id, backend),
            result.data.data.idDevice,
          );
      }
      if (current()) usePushRegistration.setState({ status: 'idle' });
      return;
    }
    const token = await getFCMToken();
    if (!current()) return;
    const body = await requestWithAuth('devices', {
      json: {
        fcmToken: token,
        installationId: installationId(),
        notificationPermission: 'GRANTED',
        platform: Platform.OS,
      },
      method: 'post',
      timeout: REQUEST_TIMEOUT,
    });
    const result = deviceEnvelope.safeParse(body);
    if (!result.success) throw new AuthApiError(0, 'common_error');
    if (current()) {
      storage.set(
        deviceKey(session.user.id, backend),
        result.data.data.idDevice,
      );
      usePushRegistration.setState({ status: 'registered' });
    }
  })()
    .catch(() => {
      if (current()) usePushRegistration.setState({ status: 'error' });
    })
    .finally(() => {
      pending = undefined;
      if (queued && !suspended) {
        queued = false;
        void reconcilePushRegistration();
      }
    });
  return pending;
}
export function resumePushRegistration() {
  suspended = false;
}
export function suspendPushRegistration() {
  suspended = true;
  queued = false;
  generation += 1;
}
export async function unregisterPushDevice() {
  suspendPushRegistration();
  if (pending) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        pending,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, REQUEST_TIMEOUT);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  const session = useSession.getState().session;
  if (session.status !== 'signedIn') return;
  const backend = await getApiBaseUrl();
  const key = deviceKey(session.user.id, backend);
  const id = storage.getNumber(key);
  if (id) {
    try {
      await requestWithAuth(`devices/${id}`, {
        method: 'delete',
        timeout: REQUEST_TIMEOUT,
      });
      storage.remove(key);
    } catch (error_) {
      if (error_ instanceof AuthApiError && error_.status === NOT_FOUND)
        storage.remove(key);
    }
  }
  usePushRegistration.setState({ status: 'idle' });
}
function deviceKey(userId: number, backend: string) {
  return `${DEVICE_KEY}${backend}.${userId}`;
}
function installationId() {
  const existing = storage.getString(INSTALLATION_KEY);
  if (existing) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(RANDOM_BYTES));
  const value = Array.from(bytes, (byte) =>
    byte.toString(HEX_RADIX).padStart(2, '0'),
  ).join('');
  storage.set(INSTALLATION_KEY, value);
  return value;
}
