import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as z from 'zod';

import { meUserSchema } from './schema';
import {
  expireAfterPasswordChange,
  requestWithAuth,
  useSession,
} from './session';

const profileEnvelope = z.object({
  data: meUserSchema,
  success: z.literal(true),
});
const sessionsEnvelope = z.object({
  data: z.array(
    z.object({
      current: z.boolean(),
      deviceName: z.string().nullable(),
      lastRefreshedAt: z.string(),
      platform: z.string().nullable(),
      sessionId: z.string(),
    }),
  ),
  success: z.literal(true),
});
const key = ['profile'] as const;

export function useAuthSessions() {
  return useQuery({
    queryFn: async () =>
      sessionsEnvelope.parse(
        await requestWithAuth('auth/sessions', { method: 'get' }),
      ).data,
    queryKey: ['authSessions'],
  });
}

export function useProfile() {
  const signedIn = useSession((state) => state.session.status === 'signedIn');
  return useQuery({
    enabled: signedIn,
    queryFn: async () =>
      updateUser(
        profileEnvelope.parse(
          await requestWithAuth('auth/me', { method: 'get' }),
        ).data,
      ),
    queryKey: key,
  });
}

export function useProfileActions() {
  const client = useQueryClient();
  const update = useMutation({
    mutationFn: async (json: { name: string; phoneNumber: null | string }) =>
      profileEnvelope.parse(
        await requestWithAuth('auth/me', { json, method: 'patch' }),
      ).data,
    onSuccess: (user) => {
      client.setQueryData(key, updateUser(user));
    },
  });
  const photo = useMutation({
    mutationFn: async ({
      body,
      contentType,
    }: {
      body: ArrayBuffer;
      contentType: string;
    }) =>
      profileEnvelope.parse(
        await requestWithAuth('auth/me/photo', {
          body,
          contentType,
          method: 'put',
        }),
      ).data,
    onSuccess: (user) => {
      client.setQueryData(key, updateUser(user));
      void client.invalidateQueries({ queryKey: ['profilePhoto'] });
    },
  });
  const password = useMutation({
    mutationFn: async (json: {
      confirmPassword: string;
      currentPassword: string;
      newPassword: string;
    }) => {
      await requestWithAuth('auth/change-password', { json, method: 'post' });
      await expireAfterPasswordChange();
    },
  });
  return { password, photo, update };
}

export function useProfilePhoto(updated: null | string | undefined) {
  return useQuery({
    enabled: !!updated,
    queryFn: async () => {
      const blob = await requestWithAuth('auth/me/photo', {
        method: 'get',
        responseType: 'blob',
      });
      if (!(blob instanceof Blob)) throw new Error('Invalid photo');
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('error', () => {
          reject(new Error('Invalid photo'));
        });
        reader.addEventListener('load', () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('Invalid photo'));
        });
        reader.readAsDataURL(blob);
      });
    },
    queryKey: ['profilePhoto', updated],
  });
}

function updateUser(user: z.infer<typeof meUserSchema>) {
  useSession.setState((state) =>
    state.session.status === 'signedIn'
      ? { session: { ...state.session, user } }
      : state,
  );
  return user;
}
