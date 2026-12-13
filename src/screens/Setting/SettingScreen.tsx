import type { PermissionStatus } from 'react-native-permissions';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AppState, ScrollView, View } from 'react-native';
import {
  checkNotifications,
  openSettings,
  requestNotifications,
  RESULTS,
} from 'react-native-permissions';

import { useI18n } from '@/hooks';
import { useSession } from '@/hooks/domain/auth/session';
import { useProfile, useProfilePhoto } from '@/hooks/domain/auth/useProfile';
import { SupportedLanguages } from '@/hooks/language/schema';
import { useTheme } from '@/theme';

import { Button, Text } from '@/components/atoms';
import {
  Card,
  InfoNote,
  InlineToggleRow,
  ProfileCard,
  ScreenHeader,
  SettingsRow,
} from '@/components/molecules';
import { SafeScreen } from '@/components/templates';

import {
  reconcilePushRegistration,
  usePushRegistration,
} from '@/services/pushRegistration';

import { version } from '../../../package.json';

const THEME_OPTIONS = [
  { labelKey: 'main_flow.settings.light', value: 'default' },
  { labelKey: 'main_flow.settings.dark', value: 'dark' },
] as const;
const LANGUAGE_OPTIONS = [
  { label: 'ID', value: SupportedLanguages.ID_ID },
  { label: 'EN', value: SupportedLanguages.EN_EN },
] as const;
const DIVIDER_HEIGHT = 1;
const DIVIDER_INSET = 16;

function SettingScreen({
  isSigningOut = false,
  onEditProfile = undefined,
  onSecurity = undefined,
  onSignOut,
}: {
  readonly isSigningOut?: boolean;
  readonly onEditProfile?: () => void;
  readonly onSecurity?: () => void;
  readonly onSignOut: () => void;
}) {
  const { i18n, t } = useTranslation();
  const { backgrounds, changeTheme, colors, gutters, variant } = useTheme();
  const { changeLanguage } = useI18n();
  const user = useSession(({ session }) =>
    session.status === 'signedIn' ? session.user : undefined,
  );
  const profile = useProfile();
  const photo = useProfilePhoto(profile.data?.photoUpdatedAt);
  const [permission, setPermission] = useState<
    'checking' | 'error' | PermissionStatus
  >('checking');
  const [isRequesting, setIsRequesting] = useState(false);
  const registration = usePushRegistration((state) => state.status);
  const permissionOperation = useRef(false);
  const enabled =
    permission === RESULTS.GRANTED || permission === RESULTS.LIMITED;
  const name = user?.name ?? t('main_flow.settings.profileFallbackName');
  const email = user?.email ?? t('main_flow.settings.profileFallbackEmail');
  const initials = name.slice(0, 1).toUpperCase();
  const language =
    i18n.language === (SupportedLanguages.EN_EN as string)
      ? SupportedLanguages.EN_EN
      : SupportedLanguages.ID_ID;

  const showUnavailable = () => {
    Alert.alert(t('main_flow.common.unavailable'));
  };

  const refreshPermission = useCallback(async () => {
    if (permissionOperation.current) return;
    permissionOperation.current = true;
    try {
      const { status } = await checkNotifications();
      setPermission(status);
    } catch {
      setPermission('error');
    } finally {
      permissionOperation.current = false;
    }
  }, []);

  useEffect(() => {
    void refreshPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshPermission();
    });
    return () => {
      subscription.remove();
    };
  }, [refreshPermission]);

  const showNotificationError = () => {
    Alert.alert(
      t('screen_settings.notificationPermission'),
      t('screen_settings.notifications.updateError'),
    );
  };

  const openNotificationSettings = async () => {
    try {
      await openSettings('notifications');
    } catch {
      showNotificationError();
    }
  };

  const handleNotificationPress = async () => {
    if (permissionOperation.current) return;
    if (permission === 'error') {
      await refreshPermission();
      return;
    }
    if (enabled && registration === 'error') {
      setIsRequesting(true);
      await reconcilePushRegistration();
      setIsRequesting(false);
      return;
    }
    if (enabled || permission === RESULTS.BLOCKED) {
      await openNotificationSettings();
      return;
    }
    if (permission !== RESULTS.DENIED) return;

    permissionOperation.current = true;
    setIsRequesting(true);
    try {
      const { status } = await requestNotifications([
        'alert',
        'badge',
        'sound',
      ]);
      setPermission(status);
      if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) {
        await reconcilePushRegistration();
      }
      if (status === RESULTS.BLOCKED) {
        Alert.alert(
          t('screen_settings.notificationPermission'),
          t('screen_settings.notifications.settingsMessage'),
          [
            { style: 'cancel', text: t('screen_settings.cancel') },
            {
              onPress: () => {
                void openNotificationSettings();
              },
              text: t('screen_settings.notifications.settingsAction'),
            },
          ],
        );
      }
    } catch {
      showNotificationError();
    } finally {
      permissionOperation.current = false;
      setIsRequesting(false);
    }
  };

  const notificationStatus = enabled
    ? 'enabled'
    : permission === RESULTS.DENIED || permission === RESULTS.BLOCKED
      ? 'disabled'
      : permission;

  const confirmSignOut = () => {
    Alert.alert(
      t('screen_settings.signOutTitle'),
      t('screen_settings.signOutMessage'),
      [
        { style: 'cancel', text: t('screen_settings.cancel') },
        {
          onPress: onSignOut,
          style: 'destructive',
          text: t('screen_settings.signOutConfirm'),
        },
      ],
    );
  };

  return (
    <SafeScreen
      edges={['left', 'right', 'top']}
      style={backgrounds.backgroundPrimary}
    >
      <ScrollView
        contentContainerStyle={[
          gutters.paddingHorizontal_24,
          gutters.paddingBottom_32,
          gutters.paddingTop_16,
          { flexGrow: 1, gap: 16 },
        ]}
      >
        <ScreenHeader title={t('main_flow.settings.title')} />

        <ProfileCard
          email={email}
          initials={initials}
          name={name}
          onEdit={onEditProfile ?? showUnavailable}
          source={photo.data ? { uri: photo.data } : undefined}
        />

        <Card style={{ gap: 0, overflow: 'hidden', padding: 0 }}>
          <SettingsRow
            busy={isRequesting || permission === 'checking'}
            detail={
              enabled && registration === 'error'
                ? t('notifications.pushRegistrationError')
                : t(`screen_settings.notifications.${notificationStatus}`)
            }
            icon="bell"
            onPress={
              permission === RESULTS.UNAVAILABLE
                ? undefined
                : () => {
                    void handleNotificationPress();
                  }
            }
            title={t('main_flow.settings.notifications')}
          />
          <View
            style={{
              backgroundColor: colors.borderSubtle,
              height: DIVIDER_HEIGHT,
              marginLeft: DIVIDER_INSET,
            }}
          />
          <SettingsRow
            detail={t('main_flow.settings.securityDetail')}
            icon="shield-check"
            onPress={onSecurity ?? showUnavailable}
            title={t('main_flow.settings.security')}
          />
          <View
            style={{
              backgroundColor: colors.borderSubtle,
              height: DIVIDER_HEIGHT,
              marginLeft: DIVIDER_INSET,
            }}
          />
          <InlineToggleRow
            detail={
              variant === 'dark'
                ? t('main_flow.settings.dark')
                : t('main_flow.settings.light')
            }
            icon="sun"
            onChange={changeTheme}
            options={THEME_OPTIONS.map((option) => ({
              label: t(option.labelKey),
              value: option.value,
            }))}
            title={t('main_flow.settings.appearance')}
            value={variant}
          />
          <View
            style={{
              backgroundColor: colors.borderSubtle,
              height: DIVIDER_HEIGHT,
              marginLeft: DIVIDER_INSET,
            }}
          />
          <InlineToggleRow
            detail={t('main_flow.settings.languageDetail')}
            icon="globe"
            onChange={changeLanguage}
            options={LANGUAGE_OPTIONS}
            title={t('main_flow.settings.language')}
            value={language}
          />
        </Card>

        <InfoNote message={t('main_flow.settings.info')} />

        <View style={{ flexGrow: 1 }} />

        <Button
          fullWidth
          label={t('main_flow.settings.signOut')}
          loading={isSigningOut}
          onPress={confirmSignOut}
          shape="pill"
          size="lg"
          variant="destructive"
        />

        <Text
          color="textMuted"
          style={{ textAlign: 'center' }}
          variant="caption"
        >
          {t('main_flow.settings.version', { version })}
        </Text>
      </ScrollView>
    </SafeScreen>
  );
}

export default SettingScreen;
