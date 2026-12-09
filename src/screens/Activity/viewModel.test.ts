/* eslint-disable unicorn/no-null -- API nullable fields */
import { activityFixture } from '@/tests/fixtures/activities';

import { activityCounts, activityGroup } from './viewModel';

it('groups local calendar days without hiding past, unscheduled or terminal records', () => {
  const today = '2026-12-08';
  const localStart = new Date('2026-12-08T23:30:00').toISOString();
  const activity = { ...activityFixture, waktuMulai: localStart };
  expect(activityGroup(activity, today)).toBe('today');
  expect(
    activityGroup(
      {
        ...activity,
        waktuMulai: new Date('2026-12-09T01:00:00').toISOString(),
      },
      today,
    ),
  ).toBe('upcoming');
  expect(
    activityGroup(
      {
        ...activity,
        waktuMulai: new Date('2026-12-07T23:30:00').toISOString(),
      },
      today,
    ),
  ).toBe('overdue');
  expect(activityGroup({ ...activity, waktuMulai: null }, today)).toBe(
    'unscheduled',
  );
  expect(activityGroup({ ...activity, status: 'DONE' }, today)).toBe('done');
  expect(activityGroup({ ...activity, status: 'CANCELLED' }, today)).toBe(
    'cancelled',
  );
  expect(
    activityCounts([activity, { ...activity, status: 'DONE' }], today),
  ).toEqual({ today: 1, upcoming: 0 });
});
