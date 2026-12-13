import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import Toast from 'react-native-toast-message';

import type {
  InboxFilter,
  InboxItem,
} from '@/hooks/domain/notifications/schema';
import {
  useNotificationActions,
  useNotificationInbox,
} from '@/hooks/domain/notifications/useNotifications';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import { Button, Chip, IconButton, Text } from '@/components/atoms';
import { SafeScreen } from '@/components/templates';

import { formatDateKey, formatDateShort, formatTimeShort } from '@/utils/date';

const HEADER_HEIGHT = 64;
const ICON_CONTAINER = 40;
const DOT_SIZE = 8;
export default function NotificationsScreen({
  navigation,
}: RootScreenProps<Paths.Notifications>) {
  const { i18n, t } = useTranslation();
  const { backgrounds, borders, colors, components, gutters, layout } =
    useTheme();
  const [filter, setFilter] = useState<InboxFilter>('all');
  const all = useNotificationInbox('all');
  const unread = useNotificationInbox('unread', filter === 'unread');
  const current = filter === 'all' ? all : unread;
  const actions = useNotificationActions();
  const pages = current.data?.pages;
  const items = pages?.flatMap((page) => page.data) ?? [];
  const unreadCount = all.data?.pages[0]?.unreadCount;
  const total = all.data?.pages[0]?.pagination.total;
  const busy = actions.markRead.isPending || actions.markAllRead.isPending;
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const open = async (item: InboxItem) => {
    try {
      if (!item.readAt) await actions.markRead.mutateAsync(item.idInbox);
      if (item.idAktivitas > 0)
        navigation.navigate(Paths.ActivityDetail, { id: item.idAktivitas });
      else
        Toast.show({
          text1: t('notifications.activityUnavailable'),
          type: 'info',
        });
    } catch {
      Toast.show({ text1: t('notifications.readError'), type: 'error' });
    }
  };
  return (
    <SafeScreen style={backgrounds.backgroundPrimary}>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          gutters.paddingHorizontal_8,
          { minHeight: HEADER_HEIGHT },
        ]}
      >
        <IconButton
          accessibilityLabel={t('common_back')}
          icon="chevron-left"
          onPress={() => {
            navigation.goBack();
          }}
          variant="tertiary"
        />
        <Text
          accessibilityRole="header"
          style={[layout.flex_1, { textAlign: 'center' }]}
          variant="heading4"
        >
          {t('notifications.title')}
        </Text>
        <View style={{ width: sizes.touchTarget }} />
      </View>
      <View
        style={[layout.flex_1, gutters.paddingHorizontal_24, gutters.gap_12]}
      >
        <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
          <Text color="textSupporting" variant="bodySmall">
            {unreadCount === undefined
              ? ''
              : t('notifications.unreadCount', { count: unreadCount })}
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy || !unreadCount}
            onPress={() => {
              actions.markAllRead.mutate(undefined, {
                onError: () => {
                  Toast.show({
                    text1: t('notifications.readError'),
                    type: 'error',
                  });
                },
              });
            }}
          >
            <Text
              color={busy || !unreadCount ? 'textDisabled' : 'actionPrimary'}
              variant="label"
            >
              {t('notifications.markAll')}
            </Text>
          </Pressable>
        </View>
        <View style={[layout.row, gutters.gap_8]}>
          <Chip
            label={
              total === undefined
                ? t('notifications.all')
                : t('notifications.allCount', { count: total })
            }
            onPress={() => {
              setFilter('all');
            }}
            selected={filter === 'all'}
          />
          <Chip
            label={
              unreadCount === undefined
                ? t('notifications.unread')
                : t('notifications.unreadFilter', { count: unreadCount })
            }
            onPress={() => {
              setFilter('unread');
            }}
            selected={filter === 'unread'}
          />
        </View>
        <ScrollView
          contentContainerStyle={[gutters.gap_8, gutters.paddingBottom_24]}
          refreshControl={
            <RefreshControl
              onRefresh={() => {
                void Promise.all([
                  all.refetch(),
                  ...(filter === 'unread' ? [unread.refetch()] : []),
                ]);
              }}
              refreshing={
                current.isRefetching ? !current.isFetchingNextPage : false
              }
            />
          }
          style={layout.flex_1}
        >
          {items.map((item, index) => {
            const occurred = new Date(item.occurredAt);
            const key = formatDateKey(occurred);
            const heading =
              index === 0 ||
              key !== formatDateKey(new Date(items[index - 1].occurredAt));
            const prefix =
              key === formatDateKey(now)
                ? t('notifications.today')
                : key === formatDateKey(yesterday)
                  ? t('notifications.yesterday')
                  : undefined;
            return (
              <View key={item.idInbox} style={gutters.gap_8}>
                {heading ? (
                  <Text accessibilityRole="header" variant="heading4">
                    {prefix ? `${prefix} · ` : ''}
                    {formatDateShort(occurred, i18n.language)}
                  </Text>
                ) : undefined}
                <Pressable
                  accessibilityLabel={item.title}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => {
                    void open(item);
                  }}
                  style={[
                    layout.row,
                    gutters.gap_12,
                    gutters.padding_16,
                    borders.rounded_16,
                    components.elevation1,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: item.readAt
                        ? colors.borderSubtle
                        : colors.borderControl,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      layout.itemsCenter,
                      layout.justifyCenter,
                      borders.rounded_1000,
                      {
                        backgroundColor: colors.bgSubtle,
                        height: ICON_CONTAINER,
                        width: ICON_CONTAINER,
                      },
                    ]}
                  >
                    <Lucide
                      accessible={false}
                      color={
                        item.readAt
                          ? colors.textSupporting
                          : colors.actionPrimary
                      }
                      name="alarm-clock"
                      size={sizes.iconMedium}
                    />
                  </View>
                  <View style={[layout.flex_1, gutters.gap_4]}>
                    <View
                      style={[
                        layout.row,
                        layout.itemsCenter,
                        layout.justifyBetween,
                      ]}
                    >
                      <Text
                        color={item.readAt ? 'textSupporting' : 'actionPrimary'}
                        variant="captionStrong"
                      >
                        {t('notifications.reminder')}
                      </Text>
                      <View
                        style={[layout.row, layout.itemsCenter, gutters.gap_8]}
                      >
                        <Text color="textSupporting" variant="caption">
                          {formatTimeShort(occurred, i18n.language)}
                        </Text>
                        {item.readAt ? undefined : (
                          <View
                            style={[
                              borders.rounded_1000,
                              {
                                backgroundColor: colors.actionPrimary,
                                height: DOT_SIZE,
                                width: DOT_SIZE,
                              },
                            ]}
                          />
                        )}
                      </View>
                    </View>
                    <Text
                      color={item.readAt ? 'textSupporting' : 'textPrimary'}
                      variant="label"
                    >
                      {item.title}
                    </Text>
                    <Text color="textSupporting" variant="bodySmall">
                      {t('notifications.reminderAt', {
                        date: formatDateShort(
                          new Date(item.triggerAt),
                          i18n.language,
                        ),
                        time: formatTimeShort(
                          new Date(item.triggerAt),
                          i18n.language,
                        ),
                      })}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          })}
          {current.isPending ? (
            <ActivityIndicator color={colors.actionPrimary} />
          ) : undefined}
          {current.isError ? (
            <Button
              label={t('notifications.retry')}
              onPress={() => {
                void current.refetch();
              }}
              variant="secondary"
            />
          ) : undefined}
          {!current.isPending && !current.isError && items.length === 0 ? (
            <Text color="textSupporting" variant="bodySmall">
              {t('notifications.empty')}
            </Text>
          ) : undefined}
          {current.hasNextPage ? (
            <Button
              label={t('notifications.more')}
              loading={current.isFetchingNextPage}
              onPress={() => {
                void current.fetchNextPage();
              }}
              variant="secondary"
            />
          ) : undefined}
        </ScrollView>
      </View>
    </SafeScreen>
  );
}
