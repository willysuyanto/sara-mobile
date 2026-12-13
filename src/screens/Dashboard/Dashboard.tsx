import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { TFunction } from 'i18next';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';

import { useDashboard } from '@/hooks';
import { useSession } from '@/hooks/domain/auth/session';
import type {
  DashboardActivity,
  DashboardOverview,
} from '@/hooks/domain/dashboard/schema';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps, RootTabParamList } from '@/navigation/types';
import { useTheme } from '@/theme';

import { Button, Skeleton, Text } from '@/components/atoms';
import {
  BrandHeader,
  EmptyState,
  SaraSpotlightCard,
  UpcomingCarousel,
  WeeklyRhythmCard,
} from '@/components/molecules';
import type { UpcomingItem } from '@/components/molecules/UpcomingCarousel/UpcomingCarousel';
import type { WeeklyRhythm } from '@/components/molecules/WeeklyRhythmCard/WeeklyRhythmCard';
import { SafeScreen } from '@/components/templates';

import {
  formatDateKey,
  formatDateShort,
  formatLongDate,
  formatTimeShort,
  formatWeekdayShort,
  getDeviceTimeZone,
} from '@/utils/date';

type Properties = {
  readonly data?: DashboardOverview;
} & CompositeScreenProps<
  BottomTabScreenProps<RootTabParamList, Paths.Beranda>,
  RootScreenProps<Paths.Dashboard>
>;

const SUN_ICON_SIZE = 20;
const SHIELD_ICON_SIZE = 14;
const SKELETON_CAROUSEL_HEIGHT = 160;
const SKELETON_RHYTHM_HEIGHT = 220;
const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MORNING_START = 5;
const MIDDAY_START = 11;
const AFTERNOON_START = 15;
const NIGHT_START = 18;
const NOTIFICATION_BUTTON_SIZE = 44;
const BADGE_SIZE = 18;
const BADGE_MAXIMUM = 99;

type DashboardView = {
  readonly dateLabel: string;
  readonly rhythm: WeeklyRhythm;
  readonly upcoming: readonly UpcomingItem[];
};

export function greetingAt(hour: number) {
  if (hour >= MORNING_START && hour < MIDDAY_START)
    return { icon: 'sun' as const, key: 'morning' as const };
  if (hour >= MIDDAY_START && hour < AFTERNOON_START)
    return { icon: 'sun' as const, key: 'midday' as const };
  if (hour >= AFTERNOON_START && hour < NIGHT_START)
    return { icon: 'sunset' as const, key: 'afternoon' as const };
  return { icon: 'moon' as const, key: 'night' as const };
}

function buildDashboardView(
  overview: DashboardOverview,
  language: string,
  now: Date,
  t: TFunction,
): DashboardView {
  return {
    dateLabel: formatLongDate(new Date(`${overview.date}T12:00:00`), language),
    rhythm: buildRhythm(overview, language),
    upcoming: overview.upcomingActivities.map((activity, index) =>
      buildUpcomingItem(activity, index, overview, language, now, t),
    ),
  };
}

function buildRhythm(
  overview: DashboardOverview,
  language: string,
): WeeklyRhythm {
  return {
    completed: overview.weeklyRhythm.completed,
    days: overview.weeklyRhythm.days.map((day) => ({
      active: day.date === overview.date,
      date: Number(day.date.split('-')[2]),
      hasActivity: day.total > 0,
      id: day.date,
      label: formatWeekdayShort(day.date, language),
    })),
    productiveDays: overview.weeklyRhythm.days.filter(
      (day) => day.completed > 0,
    ).length,
    remaining: overview.weeklyRhythm.pending,
    total: overview.weeklyRhythm.total,
  };
}

function buildUpcomingItem(
  activity: DashboardActivity,
  index: number,
  overview: DashboardOverview,
  language: string,
  now: Date,
  t: TFunction,
): UpcomingItem {
  return {
    emphasized: index === 0,
    id: String(activity.idAktivitas),
    meta: formatActivityMeta(activity, overview, language, t),
    reminded: activity.hasReminder,
    status: formatRelativeStatus(activity.waktuMulai, now, t),
    subtitle:
      firstNonEmpty(activity.catatan, activity.kategori) ??
      t('main_flow.dashboard.activityFallback'),
    title: activity.namaAktivitas,
  };
}

function Dashboard({ data: injectedData = undefined, navigation }: Properties) {
  const { i18n, t } = useTranslation();
  const { backgrounds, borders, colors, gutters, layout } = useTheme();
  const [now, setNow] = useState(() => new Date());
  const timeZone = getDeviceTimeZone();
  const { useOverviewQuery } = useDashboard();
  const query = useOverviewQuery(timeZone, injectedData === undefined);
  const { data, isError, isRefetching, refetch } = query;
  const overview = injectedData ?? data;
  const user = useSession(({ session }) =>
    session.status === 'signedIn' ? session.user : undefined,
  );
  const name = user?.name ?? t('main_flow.settings.profileFallbackName');
  const greeting = greetingAt(now.getHours());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, MILLISECONDS_PER_MINUTE);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(new Date());
        void refetch();
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refetch]);
  const view = overview
    ? buildDashboardView(overview, i18n.language, now, t)
    : undefined;
  const dateLabel = view?.dateLabel ?? formatLongDate(now, i18n.language);

  const refresh = () => {
    void refetch();
  };

  return (
    <SafeScreen
      edges={['left', 'right', 'top']}
      style={backgrounds.backgroundPrimary}
    >
      <ScrollView
        contentContainerStyle={[
          gutters.paddingBottom_32,
          gutters.paddingTop_16,
          { gap: 24 },
        ]}
        refreshControl={
          <RefreshControl onRefresh={refresh} refreshing={isRefetching} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={gutters.paddingHorizontal_24}>
          <BrandHeader
            trailing={
              <Pressable
                accessibilityLabel={t('notifications.title')}
                accessibilityRole="button"
                onPress={() => {
                  navigation.navigate(Paths.Notifications);
                }}
                style={[
                  layout.itemsCenter,
                  layout.justifyCenter,
                  borders.rounded_1000,
                  {
                    backgroundColor: colors.bgSubtle,
                    height: NOTIFICATION_BUTTON_SIZE,
                    width: NOTIFICATION_BUTTON_SIZE,
                  },
                ]}
              >
                <Lucide
                  accessible={false}
                  color={colors.textPrimary}
                  name="bell"
                  size={SUN_ICON_SIZE}
                />
                {overview && overview.unreadNotificationCount > 0 ? (
                  <View
                    style={[
                      layout.itemsCenter,
                      layout.justifyCenter,
                      borders.rounded_1000,
                      {
                        backgroundColor: colors.statusDanger,
                        minHeight: BADGE_SIZE,
                        minWidth: BADGE_SIZE,
                        position: 'absolute',
                        right: -1,
                        top: -1,
                      },
                    ]}
                  >
                    <Text color="textOnDanger" variant="captionStrong">
                      {overview.unreadNotificationCount > BADGE_MAXIMUM
                        ? '99+'
                        : overview.unreadNotificationCount}
                    </Text>
                  </View>
                ) : undefined}
              </Pressable>
            }
          />
        </View>

        <View style={[gutters.paddingHorizontal_24, gutters.gap_4]}>
          <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
            <Lucide
              accessible={false}
              color={colors.actionPrimary}
              name={greeting.icon}
              size={SUN_ICON_SIZE}
            />
            <Text color="textSupporting" variant="bodySmall">
              {t(`notifications.greeting.${greeting.key}`)} · {dateLabel}
            </Text>
          </View>
          <Text accessibilityRole="header" variant="heading2">
            {name}
          </Text>
        </View>

        {view ? (
          <>
            <UpcomingCarousel
              items={view.upcoming}
              onPressItem={(item) => {
                navigation.navigate(Paths.ActivityDetail, {
                  id: Number(item.id),
                });
              }}
              onSeeAll={() => {
                navigation.navigate(Paths.Aktivitas);
              }}
            />

            <View style={gutters.paddingHorizontal_24}>
              <SaraSpotlightCard
                onPress={() => {
                  navigation.navigate(Paths.Sara);
                }}
              />
            </View>

            <View style={gutters.paddingHorizontal_24}>
              <WeeklyRhythmCard
                data={view.rhythm}
                onPress={() => {
                  navigation.navigate(Paths.Aktivitas);
                }}
              />
            </View>

            <View
              style={[
                layout.row,
                layout.itemsCenter,
                layout.justifyCenter,
                gutters.gap_8,
                gutters.paddingHorizontal_24,
              ]}
            >
              <Lucide
                accessible={false}
                color={colors.textMuted}
                name="shield-check"
                size={SHIELD_ICON_SIZE}
              />
              <Text color="textMuted" variant="caption">
                {t('main_flow.dashboard.privacyNote')}
              </Text>
            </View>
          </>
        ) : isError ? (
          <View style={gutters.paddingHorizontal_24}>
            <EmptyState
              action={
                <Button
                  fullWidth
                  label={t('main_flow.dashboard.retry')}
                  onPress={refresh}
                  shape="pill"
                  variant="primary"
                />
              }
              description={t('main_flow.dashboard.loadErrorBody')}
              icon="wifi-off"
              title={t('main_flow.dashboard.loadErrorTitle')}
            />
          </View>
        ) : (
          <View
            style={[gutters.paddingHorizontal_24, gutters.gap_12]}
            testID="dashboard-loading"
          >
            <Skeleton height={SKELETON_CAROUSEL_HEIGHT} loading width="100%" />
            <Skeleton height={SKELETON_RHYTHM_HEIGHT} loading width="100%" />
          </View>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

function firstNonEmpty(...values: readonly (null | string | undefined)[]) {
  return values.map((value) => value?.trim()).find(Boolean);
}

function formatActivityMeta(
  activity: DashboardActivity,
  overview: DashboardOverview,
  language: string,
  t: TFunction,
) {
  if (!activity.waktuMulai) {
    return t('main_flow.dashboard.unscheduled');
  }

  const start = new Date(activity.waktuMulai);
  if (Number.isNaN(start.getTime())) {
    return t('main_flow.dashboard.unscheduled');
  }

  const time = formatTimeShort(start, language);

  if (formatDateKey(start) === overview.date) {
    return `${t('main_flow.dashboard.today')} · ${time}`;
  }

  const date = formatDateShort(start, language);
  return `${date} · ${time}`;
}

function formatRelativeStatus(startAt: null | string, now: Date, t: TFunction) {
  if (!startAt) {
    return t('main_flow.dashboard.unscheduled');
  }

  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) {
    return t('main_flow.dashboard.unscheduled');
  }

  const difference = start.getTime() - now.getTime();
  if (difference < 0) {
    return t('main_flow.dashboard.overdue');
  }

  const minutes = Math.ceil(difference / MILLISECONDS_PER_MINUTE);
  if (minutes <= MINUTES_PER_HOUR) {
    return t('main_flow.dashboard.inMinutes', { count: minutes });
  }
  if (minutes <= MINUTES_PER_HOUR * HOURS_PER_DAY) {
    return t('main_flow.dashboard.inHours', {
      count: Math.ceil(minutes / MINUTES_PER_HOUR),
    });
  }
  return t('main_flow.dashboard.upcomingStatus');
}

export default Dashboard;
