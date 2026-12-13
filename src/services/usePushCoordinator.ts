import type { NavigationContainerRefWithCurrent } from '@react-navigation/native';

import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import Toast from 'react-native-toast-message';

import { useSession } from '@/hooks/domain/auth/session';
import { DashboardQueryKey } from '@/hooks/domain/dashboard/useDashboard';
import { INBOX_QUERY_KEY } from '@/hooks/domain/notifications/useNotifications';
import { Paths } from '@/navigation/paths';
import type { RootStackParamList } from '@/navigation/types';
import i18n from '@/translations';

import {
  getLaunchNotification,
  onFCMTokenRefresh,
  onForegroundMessage,
  onNotificationOpened,
} from './messaging';
import {
  reconcilePushRegistration,
  resumePushRegistration,
  suspendPushRegistration,
} from './pushRegistration';
import { queryClient } from './queryClient';

const refresh = () =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: [INBOX_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [DashboardQueryKey.overview] }),
  ]);

export function usePushCoordinator(
  navigation: NavigationContainerRefWithCurrent<RootStackParamList>,
) {
  const session = useSession((state) => state.session);
  const ready = useRef(false);
  const opened = useRef(false);
  const active = useRef(true);
  const deliver = useCallback(() => {
    if (
      !opened.current ||
      !ready.current ||
      useSession.getState().session.status !== 'signedIn' ||
      !navigation.isReady()
    )
      return;
    opened.current = false;
    void refresh();
    navigation.navigate(Paths.Notifications);
  }, [navigation]);
  useEffect(() => {
    active.current = true;
    const open = () => {
      const current = useSession.getState().session;
      if (current.status === 'checking' || current.status === 'signedIn') {
        opened.current = true;
        deliver();
      }
    };
    const stopOpened = onNotificationOpened(open);
    const stopMessage = onForegroundMessage((message) => {
      if (useSession.getState().session.status !== 'signedIn') return;
      void refresh();
      Toast.show({
        text1:
          message.notification?.body ??
          message.notification?.title ??
          i18n.t('notifications.foreground'),
        type: 'info',
      });
    });
    void getLaunchNotification()
      .then((message) => {
        if (active.current && message) open();
      })
      .catch(() => undefined);
    return () => {
      active.current = false;
      stopOpened();
      stopMessage();
    };
  }, [deliver]);
  useEffect(() => {
    if (session.status !== 'signedIn') {
      suspendPushRegistration();
      if (session.status === 'signedOut') opened.current = false;
      return;
    }
    resumePushRegistration();
    deliver();
    void reconcilePushRegistration();
    const stopToken = onFCMTokenRefresh(() => {
      void reconcilePushRegistration();
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void reconcilePushRegistration();
        void refresh();
      }
    });
    return () => {
      stopToken();
      subscription.remove();
      suspendPushRegistration();
    };
  }, [deliver, session]);
  return () => {
    ready.current = true;
    deliver();
  };
}
