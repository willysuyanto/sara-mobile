import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { activeReminders } from '@/hooks/domain/activity/schema';
import type { ActivityReminder } from '@/hooks/domain/activity/schema';
import {
  useActivityActions,
  useActivityDetail,
  useActivityReminders,
  useActivityStatus,
} from '@/hooks/domain/activity/useActivity';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import {
  AssetByVariant,
  Badge,
  Button,
  Skeleton,
  Text,
} from '@/components/atoms';
import { Card } from '@/components/molecules';
import { Dialog } from '@/components/organisms';

import {
  formatActivityDate,
  formatDateShort,
  formatTimeShort,
  getDeviceTimeZone,
} from '@/utils/date';

import ActivityError from './ActivityError';
import ActivityScreen from './ActivityScreen';

const LOADING_HEIGHT = 240;
const WAVE_HEIGHT = 140;
const MINUTE_MILLISECONDS = 60_000;
const REMINDER_BADGE_SIZE = 40;

function ActivityDetail({
  navigation,
  route,
}: RootScreenProps<Paths.ActivityDetail>) {
  const { i18n, t } = useTranslation();
  const { colors, gutters, layout } = useTheme();
  const { id } = route.params;
  const query = useActivityDetail(id);
  const reminders = useActivityReminders(id);
  const { remove } = useActivityActions();
  const status = useActivityStatus();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(false);
  const activity = query.data;
  const busy = remove.isPending || status.pendingIds.includes(id);
  const back = () => {
    navigation.goBack();
  };
  const edit = () => {
    navigation.navigate(Paths.ActivityEdit, { id });
  };
  if (!activity)
    return (
      <ActivityScreen onBack={back} title={t('activityFlow.detailTitle')}>
        {query.isError ? (
          <>
            <ActivityError error={query.error} />
            <Button
              label={t('activityFlow.retry')}
              onPress={() => {
                void query.refetch();
              }}
            />
          </>
        ) : (
          <Skeleton height={LOADING_HEIGHT} loading width="100%" />
        )}
      </ActivityScreen>
    );
  const scheduled = activity.waktuMulai
    ? new Date(activity.waktuMulai)
    : undefined;
  const active = activeReminders(reminders.data ?? []);
  const nextReminder = active.at(0);
  const zone =
    new Intl.DateTimeFormat(i18n.language, { timeZoneName: 'short' })
      .formatToParts(scheduled ?? new Date())
      .find((part) => part.type === 'timeZoneName')?.value ??
    getDeviceTimeZone();
  const reminderText = (item: ActivityReminder, summary = false) => {
    const trigger = new Date(item.triggerAt);
    const minutes = scheduled
      ? Math.round(
          (scheduled.getTime() - trigger.getTime()) / MINUTE_MILLISECONDS,
        )
      : 0;
    const time = `${formatTimeShort(trigger, i18n.language)} ${zone}`;
    return minutes > 0
      ? t(
          summary
            ? 'activityFlow.reminderSummary'
            : 'activityFlow.reminderOffset',
          { minutes, time },
        )
      : `${formatDateShort(trigger, i18n.language)} · ${time}`;
  };
  const complete = () => {
    status.mutate(
      { id, status: activity.status === 'DONE' ? 'TO DO' : 'DONE' },
      {
        onError: () => {
          Toast.show({ text1: t('activityFlow.statusFailed'), type: 'error' });
        },
      },
    );
  };
  const toggle = () => {
    if (activity.status === 'DONE') setConfirmReopen(true);
    else complete();
  };
  return (
    <ActivityScreen
      footer={
        <>
          <Button
            disabled={busy || activity.status === 'CANCELLED'}
            fullWidth
            label={t(
              activity.status === 'DONE'
                ? 'activityFlow.reopen'
                : 'activityFlow.markDone',
            )}
            leadingIcon={
              <Lucide
                accessible={false}
                color={colors.actionOnPrimary}
                name="check"
                size={20}
              />
            }
            onPress={toggle}
            shape="pill"
            size="lg"
          />
          <View style={[layout.row, gutters.gap_12]}>
            <View style={layout.flex_1}>
              <Button
                disabled={busy}
                fullWidth
                label={t('activityFlow.editTitle')}
                leadingIcon={
                  <Lucide
                    accessible={false}
                    color={colors.actionPrimary}
                    name="pencil"
                    size={20}
                  />
                }
                onPress={edit}
                shape="pill"
                variant="secondary"
              />
            </View>
            <View style={layout.flex_1}>
              <Button
                disabled={busy}
                fullWidth
                label={t('activityFlow.delete')}
                leadingIcon={
                  <Lucide
                    accessible={false}
                    color={colors.actionOnPrimary}
                    name="trash-2"
                    size={20}
                  />
                }
                onPress={() => {
                  setConfirmDelete(true);
                }}
                shape="pill"
                variant="destructive"
              />
            </View>
          </View>
        </>
      }
      onBack={back}
      title={t('activityFlow.detailTitle')}
    >
      <Card
        style={{
          backgroundColor: colors.bgSubtle,
          gap: 0,
          overflow: 'hidden',
          padding: 0,
        }}
        testID="activity-meta-card"
        tone="accent"
      >
        <AssetByVariant
          accessible={false}
          path="botanical-waves"
          resizeMode="stretch"
          style={{
            bottom: 0,
            height: WAVE_HEIGHT,
            left: 0,
            opacity: 0.55,
            position: 'absolute',
            width: '100%',
          }}
          testID="activity-detail-waves"
        />
        <AssetByVariant
          accessible={false}
          path="botanical-accent"
          resizeMode="contain"
          style={{
            bottom: 0,
            height: 64,
            opacity: 0.4,
            position: 'absolute',
            right: 0,
            width: 84,
          }}
          testID="activity-detail-accent"
        />
        <View style={[gutters.padding_20, gutters.gap_12]}>
          <Badge
            label={t(
              activity.status === 'DONE'
                ? 'activityFlow.completed'
                : activity.status === 'CANCELLED'
                  ? 'activityFlow.cancelled'
                  : 'activityFlow.scheduled',
            )}
          />
          <Text accessibilityRole="header" variant="heading2">
            {activity.namaAktivitas}
          </Text>
          <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
            <Lucide
              accessible={false}
              color={colors.textSupporting}
              name="calendar"
              size={20}
            />
            <Text
              color="textSupporting"
              style={layout.flex_1}
              variant="bodySmall"
            >
              {scheduled
                ? `${formatActivityDate(scheduled, i18n.language)} · ${formatTimeShort(scheduled, i18n.language)} ${zone}`
                : t('activityFlow.unscheduled')}
            </Text>
          </View>
          {nextReminder ? (
            <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
              <Lucide
                accessible={false}
                color={colors.actionPrimary}
                name="bell-ring"
                size={20}
              />
              <Text color="actionPrimary" style={layout.flex_1} variant="label">
                {reminderText(nextReminder, true)}
              </Text>
            </View>
          ) : undefined}
        </View>
      </Card>
      <Card style={gutters.padding_16}>
        <Text variant="label">{t('activityFlow.notes')}</Text>
        <Text color="textSupporting" variant="bodySmall">
          {activity.catatan ?? t('activityFlow.noNotes')}
        </Text>
      </Card>
      {reminders.isPending ? (
        <Skeleton height={LOADING_HEIGHT} loading width="100%" />
      ) : reminders.isError ? (
        <>
          <ActivityError error={reminders.error} />
          <Button
            label={t('activityFlow.retry')}
            onPress={() => {
              void reminders.refetch();
            }}
            variant="tertiary"
          />
        </>
      ) : (
        <Card
          style={[
            layout.row,
            layout.itemsCenter,
            gutters.padding_16,
            gutters.gap_12,
          ]}
          testID="activity-reminder-card"
        >
          <View
            style={[
              layout.itemsCenter,
              layout.justifyCenter,
              {
                backgroundColor: colors.bgSubtle,
                borderRadius: 12,
                height: REMINDER_BADGE_SIZE,
                width: REMINDER_BADGE_SIZE,
              },
            ]}
          >
            <Lucide
              accessible={false}
              color={colors.actionPrimary}
              name="bell-ring"
              size={20}
            />
          </View>
          <View style={[layout.flex_1, gutters.gap_4]}>
            <Text variant="label">{t('activityFlow.activeReminder')}</Text>
            {active.length === 0 ? (
              <Text color="textSupporting" variant="bodySmall">
                {t('activityFlow.noReminder')}
              </Text>
            ) : (
              active.map((item) => (
                <Text
                  color="textSupporting"
                  key={item.idReminder}
                  variant="caption"
                >
                  {reminderText(item)}
                </Text>
              ))
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            hitSlop={8}
            onPress={edit}
            style={{ justifyContent: 'center', minHeight: REMINDER_BADGE_SIZE }}
          >
            <Text color="actionPrimary" variant="label">
              {t('activityFlow.change')}
            </Text>
          </Pressable>
        </Card>
      )}
      <ActivityError error={remove.error} />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.delete')}
        description={t('activityFlow.deleteBody', {
          name: activity.namaAktivitas,
        })}
        loading={remove.isPending}
        onClose={() => {
          if (!remove.isPending) setConfirmDelete(false);
        }}
        onConfirm={() => {
          remove.mutate(id, {
            onError: () => {
              setConfirmDelete(false);
            },
            onSuccess: back,
          });
        }}
        title={t('activityFlow.deleteTitle')}
        tone="destructive"
        visible={confirmDelete}
      />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.reopen')}
        description={t('activityFlow.reopenBody')}
        onClose={() => {
          setConfirmReopen(false);
        }}
        onConfirm={() => {
          setConfirmReopen(false);
          complete();
        }}
        title={t('activityFlow.reopenTitle')}
        visible={confirmReopen}
      />
    </ActivityScreen>
  );
}

export default ActivityDetail;
