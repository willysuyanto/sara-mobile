import type { Activity } from './schema';

import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useSession } from '@/hooks/domain/auth/session';

import { activityFixture } from '@/tests/fixtures/activities';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import { ActivityServices } from './activityService';
import { ActivityQueryKey, useActivityStatus } from './useActivity';

jest.mock('./activityService', () => ({
  ActivityServices: { setStatus: jest.fn() },
}));

beforeEach(() => {
  testQueryClient.clear();
  jest.clearAllMocks();
  testQueryClient.setQueryData(
    [ActivityQueryKey.list],
    [activityFixture, { ...activityFixture, idAktivitas: 2 }],
  );
});

afterEach(() => {
  testQueryClient.clear();
});

it('rolls back only the failed activity when two different checklist requests overlap', async () => {
  let failFirst: ((error: Error) => void) | undefined;
  let finishSecond: ((activity: Activity) => void) | undefined;
  jest
    .mocked(ActivityServices.setStatus)
    .mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          failFirst = reject;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishSecond = resolve;
        }),
    );
  const { result } = renderHook(useActivityStatus, { wrapper: TestAppWrapper });
  act(() => {
    result.current.mutate({ id: 1, status: 'DONE' });
    result.current.mutate({ id: 2, status: 'DONE' });
  });
  await waitFor(() => {
    expect(ActivityServices.setStatus).toHaveBeenCalledTimes(2);
  });
  expect(
    testQueryClient
      .getQueryData<Activity[]>([ActivityQueryKey.list])
      ?.map((item) => item.status),
  ).toEqual(['DONE', 'DONE']);
  await act(async () => {
    finishSecond?.({
      ...activityFixture,
      hasReminder: false,
      idAktivitas: 2,
      status: 'DONE',
    });
    failFirst?.(new Error('Offline'));
    await Promise.resolve();
  });
  await waitFor(() => {
    expect(result.current.pendingIds).toHaveLength(0);
  });
  expect(
    testQueryClient
      .getQueryData<Activity[]>([ActivityQueryKey.list])
      ?.map((item) => item.status),
  ).toEqual(['TO DO', 'DONE']);
});

it('does not put private activity data back into the cache after logout', async () => {
  let finish: ((activity: Activity) => void) | undefined;
  jest.mocked(ActivityServices.setStatus).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result } = renderHook(useActivityStatus, { wrapper: TestAppWrapper });
  act(() => {
    result.current.mutate({ id: 1, status: 'DONE' });
  });
  await waitFor(() => {
    expect(ActivityServices.setStatus).toHaveBeenCalled();
  });
  act(() => {
    useSession.setState({ session: { showLogin: true, status: 'signedOut' } });
    testQueryClient.clear();
  });
  await act(async () => {
    finish?.({ ...activityFixture, status: 'DONE' });
    await Promise.resolve();
  });
  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(testQueryClient.getQueryData([ActivityQueryKey.list])).toBeUndefined();
  expect(
    testQueryClient.getQueryData([ActivityQueryKey.detail, 1]),
  ).toBeUndefined();
});
