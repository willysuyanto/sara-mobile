import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { restoreSession, useSession } from '@/hooks/domain/auth/session';
import DashboardTabs from '@/navigation/DashboardTabs';
import { Paths } from '@/navigation/paths';
import type { RootStackParamList } from '@/navigation/types';
import { useTheme } from '@/theme';

import { ToastHost } from '@/components/organisms';
import {
  ActivityDetail,
  ActivityEditor,
  ChangePasswordScreen,
  EditProfileScreen,
  ForgotPassword,
  Landing,
  Login,
  NotificationsScreen,
  PlannerChatScreen,
  PlannerConversationsScreen,
  PlannerPreviewScreen,
  Register,
  SecurityScreen,
  Splashscreen,
  VerifyEmail,
} from '@/screens';

import { usePushCoordinator } from '@/services/usePushCoordinator';

const SPLASH_MIN_DURATION = 750;

const Stack = createStackNavigator<RootStackParamList>();
const navigationReference = createNavigationContainerRef<RootStackParamList>();

function ApplicationNavigator() {
  const { navigationTheme, variant } = useTheme();
  const session = useSession((state) => state.session);
  const [splashElapsed, setSplashElapsed] = useState(false);
  const onNavigationReady = usePushCoordinator(navigationReference);

  useEffect(() => {
    void restoreSession();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashElapsed(true);
    }, SPLASH_MIN_DURATION);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  if (
    !splashElapsed ||
    session.status === 'checking' ||
    session.status === 'restoreError'
  ) {
    return (
      <SafeAreaProvider>
        <Splashscreen
          failed={session.status === 'restoreError'}
          onRetry={() => {
            void restoreSession();
          }}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer
        onReady={onNavigationReady}
        ref={navigationReference}
        theme={navigationTheme}
      >
        <Stack.Navigator
          initialRouteName={
            session.status === 'signedIn'
              ? Paths.Dashboard
              : session.showLogin
                ? Paths.Login
                : Paths.Landing
          }
          key={`${variant}-${session.status}`}
          screenOptions={{ headerShown: false }}
        >
          {session.status === 'signedIn' ? (
            <>
              <Stack.Screen component={DashboardTabs} name={Paths.Dashboard} />
              <Stack.Screen
                component={NotificationsScreen}
                name={Paths.Notifications}
              />
              <Stack.Screen
                component={EditProfileScreen}
                name={Paths.EditProfile}
              />
              <Stack.Screen component={SecurityScreen} name={Paths.Security} />
              <Stack.Screen
                component={ChangePasswordScreen}
                name={Paths.ChangePassword}
              />
              <Stack.Screen
                component={ActivityEditor}
                name={Paths.ActivityCreate}
              />
              <Stack.Screen
                component={ActivityDetail}
                name={Paths.ActivityDetail}
              />
              <Stack.Screen
                component={ActivityEditor}
                name={Paths.ActivityEdit}
              />
              <Stack.Screen
                component={PlannerChatScreen}
                name={Paths.PlannerChat}
              />
              <Stack.Screen
                component={PlannerConversationsScreen}
                name={Paths.PlannerConversations}
              />
              {__DEV__ ? (
                <Stack.Screen
                  component={PlannerPreviewScreen}
                  name={Paths.PlannerPreview}
                />
              ) : undefined}
            </>
          ) : (
            <>
              <Stack.Screen component={Landing} name={Paths.Landing} />
              <Stack.Screen component={Login} name={Paths.Login} />
              <Stack.Screen component={Register} name={Paths.Register} />
              <Stack.Screen component={VerifyEmail} name={Paths.VerifyEmail} />
              <Stack.Screen
                component={ForgotPassword}
                name={Paths.ForgotPassword}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      <ToastHost />
    </SafeAreaProvider>
  );
}

export default ApplicationNavigator;
