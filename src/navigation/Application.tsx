import { NavigationContainer } from '@react-navigation/native';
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
  ForgotPassword,
  Landing,
  Login,
  PlannerChatScreen,
  PlannerPreviewScreen,
  Register,
  Splashscreen,
  VerifyEmail,
} from '@/screens';

const SPLASH_MIN_DURATION = 750;

const Stack = createStackNavigator<RootStackParamList>();

function ApplicationNavigator() {
  const { navigationTheme, variant } = useTheme();
  const session = useSession((state) => state.session);
  const [splashElapsed, setSplashElapsed] = useState(false);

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
      <NavigationContainer theme={navigationTheme}>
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
