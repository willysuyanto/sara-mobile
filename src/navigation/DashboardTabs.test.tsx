import type { UserCredentials } from 'react-native-keychain';

import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import {
  getGenericPassword,
  resetGenericPassword,
} from 'react-native-keychain';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ActivityServices } from '@/hooks/domain/activity/activityService';
import { useSession } from '@/hooks/domain/auth/session';
import { DashboardServices } from '@/hooks/domain/dashboard/dashboardService';
import { HistoryServices } from '@/hooks/domain/history/historyService';
import { Paths } from '@/navigation/paths';
import type { RootStackParamList } from '@/navigation/types';

import { PlannerChatScreen, PlannerPreviewScreen } from '@/screens';

import { dashboardOverviewFixture } from '@/tests/fixtures/dashboardOverview';
import TestAppWrapper from '@/tests/TestAppWrapper';

import DashboardTabs from './DashboardTabs';

jest.mock('@/hooks/domain/dashboard/dashboardService', () => ({
  DashboardServices: { overview: jest.fn() },
}));

jest.mock('@/hooks/domain/activity/activityService', () => ({
  ActivityServices: { list: jest.fn() },
}));

jest.mock('@/hooks/domain/history/historyService', () => ({
  HistoryServices: { timeline: jest.fn() },
}));

const Stack = createStackNavigator<RootStackParamList>();
const overview = jest.mocked(DashboardServices.overview);

const renderTabs = () =>
  render(
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen component={DashboardTabs} name={Paths.Dashboard} />
          <Stack.Screen
            component={PlannerChatScreen}
            name={Paths.PlannerChat}
          />
          <Stack.Screen
            component={PlannerPreviewScreen}
            name={Paths.PlannerPreview}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>,
    { wrapper: TestAppWrapper },
  );

describe('DashboardTabs', () => {
  beforeEach(() => {
    jest.mocked(ActivityServices.list).mockResolvedValue([]);
    jest.mocked(HistoryServices.timeline).mockResolvedValue([]);
    overview.mockResolvedValue(dashboardOverviewFixture);
    useSession.setState({
      session: {
        status: 'signedIn',
        user: { email: 'jane@example.test', id: 1, name: 'Jane Doe' },
      },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    act(() => {
      useSession.setState(useSession.getInitialState());
    });
  });

  it('renders the five bottom destinations', () => {
    renderTabs();

    expect(screen.getByText('Beranda')).toBeTruthy();
    expect(screen.getByText('Aktivitas')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'SARA' })).toBeTruthy();
    expect(screen.getByText('Riwayat')).toBeTruthy();
    expect(screen.getByText('Pengaturan')).toBeTruthy();
  });

  it('opens Settings and ends the saved session after confirmed sign-out', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const credentials: UserCredentials = {
      password: 'test-token',
      service: 'sara.session',
      storage: 'keychain',
      username: 'https://sara.example.test/api',
    };
    jest.mocked(getGenericPassword).mockResolvedValueOnce(credentials);
    renderTabs();

    fireEvent.press(screen.getByRole('tab', { name: 'Pengaturan' }));

    expect(
      screen.getByRole('tab', { name: 'Pengaturan', selected: true }),
    ).toBeOnTheScreen();
    expect(screen.getByText('jane@example.test')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Keluar dari akun' }));

    const confirm = alert.mock.lastCall?.[2]?.find(
      ({ style }) => style === 'destructive',
    )?.onPress;
    expect(confirm).toBeDefined();
    await act(async () => {
      confirm?.();
      await Promise.resolve();
    });

    expect(resetGenericPassword).toHaveBeenCalledWith({
      service: 'sara.session',
    });
    expect(useSession.getState().session.status).toBe('signedOut');
  });

  it('opens the Activity screen from its bottom tab', async () => {
    renderTabs();

    fireEvent.press(screen.getByRole('tab', { name: 'Aktivitas' }));

    expect(
      screen.getByRole('tab', { name: 'Aktivitas', selected: true }),
    ).toBeOnTheScreen();
    expect(await screen.findByText('Belum ada aktivitas')).toBeOnTheScreen();
  });

  it('opens the planner from the SARA tab', () => {
    renderTabs();

    fireEvent.press(screen.getByRole('tab', { name: 'SARA' }));

    expect(
      screen.getByRole('tab', { name: 'SARA', selected: true }),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Tulis rencanamu untuk SARA...'),
    ).toBeOnTheScreen();
  });

  it('opens full-screen chat, cancels exit safely, and returns to Activities after a local save', async () => {
    renderTabs();
    fireEvent.press(screen.getByRole('tab', { name: 'SARA' }));
    fireEvent(screen.getByTestId('planner-review-trigger'), 'longPress');
    fireEvent.press(screen.getByRole('button', { name: 'Pratinjau draf' }));
    expect(await screen.findByText('DRAF AKTIVITAS')).toBeOnTheScreen();
    expect(screen.queryByRole('tab', { name: 'SARA' })).toBeNull();
    fireEvent.changeText(
      screen.getByTestId('planner-input'),
      'Draf percakapan',
    );
    fireEvent.press(screen.getByRole('button', { name: 'Kembali' }));
    expect(
      await screen.findByText('Tinggalkan halaman ini?'),
    ).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Batal' }));
    expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
      'Draf percakapan',
    );
    fireEvent.press(screen.getByRole('button', { name: 'Simpan ke jadwal' }));
    fireEvent.press(screen.getByRole('button', { name: 'Lihat di Aktivitas' }));
    expect(
      await screen.findByRole('tab', { name: 'Aktivitas', selected: true }),
    ).toBeOnTheScreen();
    expect(await screen.findByText('Belum ada aktivitas')).toBeOnTheScreen();
  });

  it('opens the history timeline from the Riwayat tab', async () => {
    renderTabs();

    fireEvent.press(screen.getByRole('tab', { name: 'Riwayat' }));

    expect(
      screen.getByRole('tab', { name: 'Riwayat', selected: true }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText('Jejak audit perubahan jadwal oleh kamu & SARA'),
    ).toBeOnTheScreen();
  });
});
