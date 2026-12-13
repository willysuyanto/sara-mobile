/* eslint-disable unicorn/no-null -- The API uses null for absent profile fields. */
import { act, renderHook, waitFor } from '@testing-library/react-native';

import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import * as Session from './session';
import { useProfile, useProfileActions } from './useProfile';

const profile = {
  email: 'sara@example.com',
  emailVerified: true,
  id: 1,
  name: 'Sara',
  phoneNumber: null,
  photoPath: null,
  photoUpdatedAt: null,
};

afterEach(() => {
  jest.restoreAllMocks();
  testQueryClient.clear();
});

it('loads the profile and publishes the updated name to the session', async () => {
  Session.useSession.setState({
    session: { status: 'signedIn', user: profile },
  });
  const request = jest
    .spyOn(Session, 'requestWithAuth')
    .mockResolvedValueOnce({ data: profile, success: true })
    .mockResolvedValueOnce({
      data: { ...profile, name: 'Sari' },
      success: true,
    });
  const { result } = renderHook(
    () => ({ actions: useProfileActions(), profile: useProfile() }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.profile.data?.name).toBe('Sara');
  });
  await act(async () => {
    await result.current.actions.update.mutateAsync({
      name: 'Sari',
      phoneNumber: null,
    });
  });
  expect(request).toHaveBeenCalledWith('auth/me', {
    json: { name: 'Sari', phoneNumber: null },
    method: 'patch',
  });
  expect(Session.useSession.getState().session).toMatchObject({
    user: { name: 'Sari' },
  });
});
