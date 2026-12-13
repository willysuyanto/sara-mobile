import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { StackNavigationProp } from '@react-navigation/stack';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { signOut } from '@/hooks/domain/auth/session';
import { Paths } from '@/navigation/paths';
import type { RootStackParamList, RootTabParamList } from '@/navigation/types';

import { BottomNavigation } from '@/components/organisms';
import {
  Activity,
  Dashboard,
  HistoryScreen,
  PlannerScreen,
  SettingScreen,
} from '@/screens';

import {
  reconcilePushRegistration,
  resumePushRegistration,
  unregisterPushDevice,
} from '@/services/pushRegistration';

const Tab = createBottomTabNavigator<RootTabParamList>();

function renderTabBar(props: BottomTabBarProps) {
  return <BottomNavigation {...props} />;
}

/**
 * Signed-in shell: the five bottom destinations, with Beranda hosting the
 * dashboard.
 */
function DashboardTabs() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const logout = useMutation({
    mutationFn: async () => {
      await unregisterPushDevice().catch(() => undefined);
      return signOut(() => {
        queryClient.clear();
      }).catch((error: unknown) => {
        resumePushRegistration();
        void reconcilePushRegistration();
        throw error;
      });
    },
    onError: () => {
      Alert.alert(t('common_auth.signOutError'));
    },
  });

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={renderTabBar}>
      <Tab.Screen
        component={Dashboard}
        name={Paths.Beranda}
        options={{ title: t('navigation_tabs.home') }}
      />
      <Tab.Screen
        component={Activity}
        name={Paths.Aktivitas}
        options={{ title: t('navigation_tabs.activities') }}
      />
      <Tab.Screen
        component={PlannerScreen}
        name={Paths.Sara}
        options={{ title: t('navigation_tabs.sara') }}
      />
      <Tab.Screen
        component={HistoryScreen}
        name={Paths.Riwayat}
        options={{ title: t('navigation_tabs.history') }}
      />
      <Tab.Screen
        name={Paths.Pengaturan}
        options={{ title: t('navigation_tabs.settings') }}
      >
        {() => (
          <SettingScreen
            isSigningOut={logout.isPending}
            onEditProfile={() => {
              navigation.navigate(Paths.EditProfile);
            }}
            onSecurity={() => {
              navigation.navigate(Paths.Security);
            }}
            onSignOut={() => {
              logout.mutate();
            }}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default DashboardTabs;
