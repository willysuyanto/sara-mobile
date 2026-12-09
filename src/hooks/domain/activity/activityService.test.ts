import { requestWithAuth } from '@/hooks/domain/auth/session';

import { activityFixture, reminderFixture } from '@/tests/fixtures/activities';

import { ActivityServices } from './activityService';
import {
  activityFormSchema,
  activityPayload,
  formValues,
  reminderCommands,
} from './schema';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
}));
const request = jest.mocked(requestWithAuth);
const PAGE_SIZE = 100;

beforeEach(() => {
  request.mockReset();
});

it('reads every page so local filters and totals do not silently omit activities', async () => {
  const second = { ...activityFixture, idAktivitas: 2 };
  request
    .mockResolvedValueOnce({
      data: [activityFixture],
      pagination: { count: 1, limit: PAGE_SIZE, offset: 0, total: 2 },
      success: true,
    })
    .mockResolvedValueOnce({
      data: [second],
      pagination: { count: 1, limit: PAGE_SIZE, offset: 1, total: 2 },
      success: true,
    });
  await expect(ActivityServices.list()).resolves.toEqual([
    activityFixture,
    second,
  ]);
  expect(request).toHaveBeenNthCalledWith(2, 'aktivitas', {
    method: 'get',
    searchParams: { limit: PAGE_SIZE, offset: 1, sort: 'startAsc' },
  });
});

it('rejects malformed responses and non-progressing pages', async () => {
  request.mockResolvedValueOnce({
    data: [],
    pagination: { count: 0, limit: PAGE_SIZE, offset: 0, total: 1 },
    success: true,
  });
  await expect(ActivityServices.list()).rejects.toMatchObject({ status: 0 });
  request.mockResolvedValueOnce({ data: activityFixture, success: false });
  await expect(ActivityServices.detail(1)).rejects.toMatchObject({ status: 0 });
});

it('creates an activity and its reminder in one documented request', async () => {
  const payload = {
    ...activityPayload(formValues(activityFixture)),
    reminder: { triggerAt: reminderFixture.triggerAt },
  };
  request.mockResolvedValueOnce({ data: activityFixture, success: true });
  await expect(ActivityServices.create(payload)).resolves.toEqual(
    activityFixture,
  );
  expect(request).toHaveBeenCalledWith('aktivitas', {
    json: payload,
    method: 'post',
  });
});

it('updates, completes and deletes through the documented endpoints', async () => {
  const payload = activityPayload(formValues(activityFixture));
  request.mockResolvedValue({ data: activityFixture, success: true });
  await ActivityServices.update({ id: 1, payload });
  expect(request).toHaveBeenLastCalledWith('aktivitas/1', {
    json: payload,
    method: 'patch',
  });
  await ActivityServices.setStatus({ id: 1, status: 'DONE' });
  expect(request).toHaveBeenLastCalledWith('aktivitas/1/status', {
    json: { status: 'DONE' },
    method: 'post',
  });
  request.mockResolvedValueOnce(undefined);
  await expect(ActivityServices.remove(1)).resolves.toBeUndefined();
  expect(request).toHaveBeenLastCalledWith('aktivitas/1', { method: 'delete' });
});

it('loads and changes reminders without using the activity update payload', async () => {
  request.mockResolvedValueOnce({
    data: [reminderFixture],
    pagination: { count: 1, limit: PAGE_SIZE, offset: 0 },
    success: true,
  });
  await expect(ActivityServices.reminders(1)).resolves.toEqual([
    reminderFixture,
  ]);
  request.mockResolvedValueOnce({ data: reminderFixture, success: true });
  await ActivityServices.runReminder({
    id: 2,
    method: 'patch',
    triggerAt: reminderFixture.triggerAt,
  });
  expect(request).toHaveBeenLastCalledWith('reminders/2', {
    json: { triggerAt: reminderFixture.triggerAt },
    method: 'patch',
  });
  request.mockResolvedValueOnce(undefined);
  await ActivityServices.runReminder({ id: 2, method: 'delete' });
  expect(request).toHaveBeenLastCalledWith('reminders/2', { method: 'delete' });
});

it('validates names and reminder offsets and preserves event duration when rescheduling', () => {
  const values = formValues(activityFixture, reminderFixture);
  expect(activityFormSchema.safeParse({ ...values, name: ' ' }).success).toBe(
    false,
  );
  expect(
    activityFormSchema.safeParse({ ...values, reminderMinutes: '-1' }).success,
  ).toBe(false);
  expect(
    activityFormSchema.safeParse({ ...values, reminderMinutes: 'oops' })
      .success,
  ).toBe(false);
  expect(
    activityFormSchema.safeParse({
      ...values,
      reminderMinutes: '9000000000000000',
    }).success,
  ).toBe(false);
  const moved = new Date('2027-01-21T05:00:00.000Z');
  expect(
    activityPayload({ ...values, startsAt: moved }, activityFixture),
  ).toMatchObject({
    waktuMulai: moved.toISOString(),
    waktuSelesai: '2027-01-21T06:00:00.000Z',
  });
  expect(
    reminderCommands(1, moved, { ...reminderFixture, status: 'DUE' }),
  ).toEqual([
    { id: 2, method: 'delete' },
    { activityId: 1, method: 'post', triggerAt: moved.toISOString() },
  ]);
});
