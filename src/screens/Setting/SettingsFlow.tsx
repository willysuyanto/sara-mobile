/* eslint-disable unicorn/no-null -- The profile API uses null to clear a phone number. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { FileSystem } from 'react-native-file-access';
import { launchImageLibrary } from 'react-native-image-picker';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import {
  useAuthSessions,
  useProfile,
  useProfileActions,
  useProfilePhoto,
} from '@/hooks/domain/auth/useProfile';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import { Avatar, Button, Text } from '@/components/atoms';
import { Card, InfoNote, Input, SettingsRow } from '@/components/molecules';

import ActivityScreen from '../Activity/ActivityScreen';

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;
const NAME_MAX_LENGTH = 100;
const PHOTO_MAX_BYTES = 2_097_152;
const PHOTO_MAX_DIMENSION = 4096;

export function ChangePasswordScreen({
  navigation,
}: RootScreenProps<Paths.ChangePassword>) {
  const { t } = useTranslation();
  const { gutters } = useTheme();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const { password } = useProfileActions();
  const valid =
    current.length > 0 &&
    next.length >= PASSWORD_MIN_LENGTH &&
    next.length <= PASSWORD_MAX_LENGTH &&
    /^(?=.*[a-z])(?=.*\d)\S+$/i.test(next) &&
    next !== current &&
    confirm === next;
  const handleBack = () => {
    navigation.goBack();
  };
  return (
    <ActivityScreen
      footer={
        <Button
          disabled={!valid}
          fullWidth
          label={t('settingsFlow.updatePassword')}
          loading={password.isPending}
          onPress={() => {
            password.mutate({
              confirmPassword: confirm,
              currentPassword: current,
              newPassword: next,
            });
          }}
          shape="pill"
          size="lg"
        />
      }
      onBack={handleBack}
      title={t('settingsFlow.changePassword')}
    >
      <Text color="textSupporting" variant="bodySmall">
        {t('settingsFlow.passwordIntro')}
      </Text>
      <Input
        error={
          password.error instanceof AuthApiError &&
          password.error.code === 'INVALID_CREDENTIALS'
        }
        errorMessage={t('settingsFlow.passwordError')}
        label={t('settingsFlow.currentPassword')}
        onChangeText={setCurrent}
        password
        value={current}
      />
      <Input
        label={t('settingsFlow.newPassword')}
        onChangeText={setNext}
        password
        value={next}
      />
      {password.isError &&
      !(
        password.error instanceof AuthApiError &&
        password.error.code === 'INVALID_CREDENTIALS'
      ) ? (
        <Text color="errorForeground">{t('settingsFlow.requestError')}</Text>
      ) : undefined}
      <Card style={gutters.gap_8} tone="accent">
        <Text
          color={
            next.length >= PASSWORD_MIN_LENGTH
              ? 'actionPrimary'
              : 'textSupporting'
          }
          variant="bodySmall"
        >
          {t('settingsFlow.ruleLength')}
        </Text>
        <Text
          color={
            /[a-z]/i.test(next) && /\d/.test(next)
              ? 'actionPrimary'
              : 'textSupporting'
          }
          variant="bodySmall"
        >
          {t('settingsFlow.ruleCharacters')}
        </Text>
        <Text
          color={
            next.length > 0 && next !== current
              ? 'actionPrimary'
              : 'textSupporting'
          }
          variant="bodySmall"
        >
          {t('settingsFlow.ruleDifferent')}
        </Text>
      </Card>
      <Input
        error={confirm.length > 0 && confirm !== next}
        errorMessage={t('validation_password_mismatch')}
        label={t('settingsFlow.confirmPassword')}
        onChangeText={setConfirm}
        password
        value={confirm}
      />
    </ActivityScreen>
  );
}

export function EditProfileScreen({
  navigation,
}: RootScreenProps<Paths.EditProfile>) {
  const { t } = useTranslation();
  const { gutters, layout } = useTheme();
  const profile = useProfile();
  if (!profile.data)
    return (
      <ActivityScreen
        onBack={() => {
          navigation.goBack();
        }}
        title={t('settingsFlow.editProfile')}
      >
        <Text>
          {t(
            profile.isError
              ? 'settingsFlow.requestError'
              : 'settingsFlow.loading',
          )}
        </Text>
        {profile.isError ? (
          <Button
            label={t('settingsFlow.retry')}
            onPress={() => {
              void profile.refetch();
            }}
          />
        ) : undefined}
      </ActivityScreen>
    );
  return (
    <ProfileForm
      gutters={gutters}
      layout={layout}
      navigation={navigation}
      profile={profile.data}
    />
  );
}

export function SecurityScreen({
  navigation,
}: RootScreenProps<Paths.Security>) {
  const { t } = useTranslation();
  const { gutters } = useTheme();
  const profile = useProfile();
  const sessions = useAuthSessions();
  const handleBack = () => {
    navigation.goBack();
  };
  return (
    <ActivityScreen onBack={handleBack} title={t('settingsFlow.security')}>
      <Card tone="accent">
        <Text variant="heading4">{t('settingsFlow.accountSecurity')}</Text>
        <Text color="textSupporting" variant="bodySmall">
          {t('settingsFlow.securityDescription')}
        </Text>
      </Card>
      <Card style={{ gap: 0, overflow: 'hidden', padding: 0 }}>
        <SettingsRow
          detail={t('settingsFlow.passwordDetail')}
          icon="key-round"
          onPress={() => {
            navigation.navigate(Paths.ChangePassword);
          }}
          title={t('settingsFlow.changePassword')}
        />
        <SettingsRow
          detail={
            profile.data
              ? `${profile.data.email} · ${t(profile.data.emailVerified ? 'settingsFlow.verified' : 'settingsFlow.unverified')}`
              : t('settingsFlow.loading')
          }
          icon="mail"
          title={t('settingsFlow.recoveryEmail')}
        />
      </Card>
      <View style={gutters.gap_8}>
        <Text variant="heading4">{t('settingsFlow.activeSessions')}</Text>
        {sessions.data?.map((session) => (
          <Card key={session.sessionId}>
            <Text variant="label">
              {session.deviceName ??
                session.platform ??
                t('settingsFlow.unknownDevice')}
            </Text>
            <Text color="textSupporting" variant="bodySmall">
              {session.current
                ? t('settingsFlow.currentSession')
                : new Date(session.lastRefreshedAt).toLocaleDateString()}
            </Text>
          </Card>
        ))}
        {sessions.data?.length ? undefined : (
          <Card>
            <Text color="textSupporting" variant="bodySmall">
              {t(
                sessions.isLoading
                  ? 'settingsFlow.loading'
                  : sessions.isError
                    ? 'settingsFlow.sessionsUnavailable'
                    : 'settingsFlow.noSessions',
              )}
            </Text>
            {sessions.isError ? (
              <Button
                label={t('settingsFlow.retry')}
                onPress={() => {
                  void sessions.refetch();
                }}
              />
            ) : undefined}
          </Card>
        )}
      </View>
      <InfoNote message={t('settingsFlow.securityTip')} />
    </ActivityScreen>
  );
}

function ProfileForm({
  gutters,
  layout,
  navigation,
  profile,
}: {
  readonly gutters: ReturnType<typeof useTheme>['gutters'];
  readonly layout: ReturnType<typeof useTheme>['layout'];
  readonly navigation: RootScreenProps<Paths.EditProfile>['navigation'];
  readonly profile: NonNullable<ReturnType<typeof useProfile>['data']>;
}) {
  const { t } = useTranslation();
  const { photo, update } = useProfileActions();
  const image = useProfilePhoto(profile.photoUpdatedAt);
  const [photoError, setPhotoError] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phoneNumber ?? '');
  const valid =
    name.trim().length >= 2 &&
    name.trim().length <= NAME_MAX_LENGTH &&
    /\p{L}/u.test(name) &&
    (!phone.trim() || /^\+[1-9]\d{6,14}$/.test(phone.trim()));
  const pickPhoto = async () => {
    setPhotoError(false);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      if (
        !asset?.uri ||
        !asset.type ||
        !['image/jpeg', 'image/png'].includes(asset.type) ||
        !asset.width ||
        !asset.height ||
        asset.width > PHOTO_MAX_DIMENSION ||
        asset.height > PHOTO_MAX_DIMENSION
      )
        throw new Error('Invalid photo');
      const stat = await FileSystem.stat(asset.uri);
      if (stat.size <= 0 || stat.size > PHOTO_MAX_BYTES)
        throw new Error('Invalid photo');
      const encoded = await FileSystem.readFile(asset.uri, 'base64');
      const bytes = Uint8Array.from(
        atob(encoded),
        (character) => character.codePointAt(0) ?? 0,
      );
      if (bytes.byteLength !== stat.size) throw new Error('Invalid photo');
      await photo.mutateAsync({ body: bytes.buffer, contentType: asset.type });
    } catch {
      setPhotoError(true);
    }
  };
  const handleBack = () => {
    navigation.goBack();
  };
  return (
    <ActivityScreen
      footer={
        <Button
          disabled={!valid || photo.isPending}
          fullWidth
          label={t('settingsFlow.save')}
          loading={update.isPending}
          onPress={() => {
            update.mutate(
              { name: name.trim(), phoneNumber: phone.trim() || null },
              {
                onSuccess: () => {
                  navigation.goBack();
                },
              },
            );
          }}
          shape="pill"
          size="lg"
        />
      }
      onBack={handleBack}
      title={t('settingsFlow.editProfile')}
    >
      <View
        style={[layout.itemsCenter, gutters.gap_12, gutters.paddingVertical_16]}
      >
        <Avatar
          initials={name.slice(0, 1).toUpperCase()}
          size="xl"
          source={image.data ? { uri: image.data } : undefined}
        />
        <Button
          disabled={update.isPending}
          label={t('settingsFlow.changePhoto')}
          loading={photo.isPending}
          onPress={() => {
            void pickPhoto();
          }}
          variant="tertiary"
        />
      </View>
      <Input
        label={t('settingsFlow.name')}
        onChangeText={setName}
        value={name}
      />
      <Input
        disabled
        helperMessage={
          profile.emailVerified
            ? t('settingsFlow.verified')
            : t('settingsFlow.unverified')
        }
        label={t('settingsFlow.email')}
        value={profile.email}
      />
      <Input
        error={!!phone && !/^\+[1-9]\d{6,14}$/.test(phone.trim())}
        errorMessage={t('settingsFlow.phoneError')}
        keyboardType="phone-pad"
        label={t('settingsFlow.phone')}
        onChangeText={setPhone}
        value={phone}
      />
      {update.isError || photoError ? (
        <Text color="errorForeground">
          {t(
            photoError
              ? 'settingsFlow.photoError'
              : 'settingsFlow.requestError',
          )}
        </Text>
      ) : undefined}
    </ActivityScreen>
  );
}
