import type { ComponentProps } from 'react';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { useSession } from '@/hooks/domain/auth/session';
import { DashboardServices } from '@/hooks/domain/dashboard/dashboardService';
import { Paths } from '@/navigation/paths';

import { dashboardOverviewFixture } from '@/tests/fixtures/dashboardOverview';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import Dashboard, { greetingAt } from './Dashboard';

jest.mock('@/hooks/domain/dashboard/dashboardService', () => ({
  DashboardServices: { overview: jest.fn() },
}));

const overview = jest.mocked(DashboardServices.overview);
const MIDDAY_HOUR = 11;
const AFTERNOON_HOUR = 15;
const NIGHT_HOUR = 18;
const EMPTY_OVERVIEW = {
  ...dashboardOverviewFixture,
  upcomingActivities: [],
  weeklyRhythm: {
    ...dashboardOverviewFixture.weeklyRhythm,
    completed: 0,
    days: [],
    pending: 0,
    total: 0,
  },
};

const createNavigation = () => ({
  navigate: jest.fn(),
});

const createRoute = () => ({
  key: 'beranda',
  name: Paths.Beranda,
});

const renderDashboard = (
  navigation = createNavigation(),
  data: Parameters<typeof Dashboard>[0]['data'],
) =>
  render(
    <TestAppWrapper>
      <Dashboard
        {...({
          data,
          navigation,
          route: createRoute(),
        } as unknown as ComponentProps<typeof Dashboard>)}
      />
    </TestAppWrapper>,
  );

describe('Dashboard screen', () => {
  beforeEach(() => {
    testQueryClient.clear();
    overview.mockResolvedValue(dashboardOverviewFixture);
  });

  afterEach(() => {
    useSession.setState(useSession.getInitialState());
  });

  it('renders the Meridian greeting, carousel, spotlight and rhythm', () => {
    useSession.setState({
      session: {
        status: 'signedIn',
        user: { email: 'jane@example.test', id: 1, name: 'Jane Doe' },
      },
    });
    renderDashboard(createNavigation(), dashboardOverviewFixture);

    expect(screen.getByText('Jane Doe')).toBeOnTheScreen();
    expect(screen.getByText('Akan datang')).toBeOnTheScreen();
    expect(screen.getByText('Meeting kelompok')).toBeOnTheScreen();
    expect(screen.getByText('Kerjakan tugas jaringan')).toBeOnTheScreen();
    expect(screen.getByText('Tulis rencana dengan SARA')).toBeOnTheScreen();
    expect(screen.getByText('Ritme minggu ini')).toBeOnTheScreen();
    expect(screen.getByText('1/3 minggu ini')).toBeOnTheScreen();
    expect(screen.getByText('2 tersisa · 1 hari teratur')).toBeOnTheScreen();
  });

  it('opens Activity from the carousel and rhythm actions', () => {
    const navigation = createNavigation();
    renderDashboard(navigation, dashboardOverviewFixture);

    fireEvent.press(screen.getByText('Lihat semua'));
    fireEvent.press(screen.getByText('Buka aktivitas'));

    expect(navigation.navigate).toHaveBeenCalledWith(Paths.Aktivitas);
    expect(navigation.navigate).toHaveBeenCalledTimes(2);
  });

  it('opens SARA from the spotlight call to action', () => {
    const navigation = createNavigation();
    renderDashboard(navigation, dashboardOverviewFixture);

    fireEvent.press(
      screen.getByRole('button', { name: 'Mulai tulis rencana' }),
    );

    expect(navigation.navigate).toHaveBeenCalledWith(Paths.Sara);
  });

  it('opens notifications and displays the server unread count', () => {
    const navigation = createNavigation();
    renderDashboard(navigation, dashboardOverviewFixture);
    fireEvent.press(screen.getByRole('button', { name: 'Notifikasi' }));
    expect(navigation.navigate).toHaveBeenCalledWith(Paths.Notifications);
    expect(screen.getByText('2')).toBeOnTheScreen();
  });

  it('selects greetings and icons at the local-time boundaries', () => {
    expect(greetingAt(4)).toEqual({ icon: 'moon', key: 'night' });
    expect(greetingAt(5)).toEqual({ icon: 'sun', key: 'morning' });
    expect(greetingAt(MIDDAY_HOUR)).toEqual({ icon: 'sun', key: 'midday' });
    expect(greetingAt(AFTERNOON_HOUR)).toEqual({
      icon: 'sunset',
      key: 'afternoon',
    });
    expect(greetingAt(NIGHT_HOUR)).toEqual({ icon: 'moon', key: 'night' });
  });

  it('opens the matching activity detail when an upcoming card is pressed', () => {
    const navigation = createNavigation();
    renderDashboard(navigation, dashboardOverviewFixture);
    fireEvent.press(screen.getByRole('button', { name: 'Meeting kelompok' }));
    expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityDetail, {
      id: 12,
    });
  });

  it('renders prepared empty states when data is empty', () => {
    renderDashboard(createNavigation(), EMPTY_OVERVIEW);

    expect(screen.getByText('Belum ada jadwal mendatang')).toBeOnTheScreen();
    expect(screen.getByText('Belum ada ritme minggu ini')).toBeOnTheScreen();
  });

  it('shows a skeleton while the overview loads', () => {
    overview.mockReturnValue(new Promise(() => {}));
    renderDashboard(createNavigation(), undefined);

    expect(screen.getByTestId('dashboard-loading')).toBeOnTheScreen();
  });

  it('shows a retry state when the overview fails', async () => {
    overview.mockRejectedValue(new Error('offline'));
    renderDashboard(createNavigation(), undefined);

    expect(
      await screen.findByText('Dashboard belum bisa dimuat'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeOnTheScreen();
  });
});
