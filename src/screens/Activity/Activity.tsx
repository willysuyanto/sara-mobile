import type { ActivityFilter } from './viewModel';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import Toast from 'react-native-toast-message';

import type { Activity as ActivityData } from '@/hooks/domain/activity/schema';
import {
  useActivityList,
  useActivityStatus,
} from '@/hooks/domain/activity/useActivity';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps, RootTabParamList } from '@/navigation/types';
import { useTheme } from '@/theme';

import {
  AssetByVariant,
  Button,
  Chip,
  Skeleton,
  Text,
} from '@/components/atoms';
import {
  ActivityGroup,
  EmptyState,
  ScreenHeader,
  SectionHeader,
} from '@/components/molecules';
import { Dialog } from '@/components/organisms';
import { SafeScreen } from '@/components/templates';

import { formatDateKey, formatDateShort, formatTimeShort } from '@/utils/date';

import { activityCounts, activityGroup, GROUP_ORDER } from './viewModel';

type Properties = CompositeScreenProps<
  BottomTabScreenProps<RootTabParamList, Paths.Aktivitas>,
  RootScreenProps<Paths.Dashboard>
>;
const FILTERS: readonly ActivityFilter[] = ['all', 'today', 'upcoming', 'done'];
const EMPTY_HEIGHT = 144;
const EMPTY_WIDTH = 256;
const LOADING_HEIGHT = 160;
const FILTER_HEIGHT = 44;
const SECTION_HEADER_HEIGHT = 44;

function Activity({ navigation }: Properties) {
  const { i18n, t } = useTranslation();
  const { backgrounds, colors, gutters, layout } = useTheme();
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [reopen, setReopen] = useState<ActivityData>();
  const query = useActivityList();
  const status = useActivityStatus();
  const activities = query.data ?? [];
  const empty = query.data !== undefined && activities.length === 0;
  const today = formatDateKey(new Date());
  const counts = activityCounts(activities, today);
  const groups = GROUP_ORDER.map((name) => ({
    items: activities.filter(
      (activity) =>
        activityGroup(activity, today) === name &&
        (filter === 'all' || filter === name),
    ),
    name,
  })).filter((group) => group.items.length > 0);

  const toggle = (id: string) => {
    const activity = activities.find((item) => item.idAktivitas === Number(id));
    if (!activity || status.pendingIds.includes(activity.idAktivitas)) return;
    if (activity.status === 'DONE') {
      setReopen(activity);
      return;
    }
    complete(activity);
  };

  const complete = (activity: ActivityData) => {
    status.mutate(
      {
        id: activity.idAktivitas,
        status: activity.status === 'DONE' ? 'TO DO' : 'DONE',
      },
      {
        onError: () => {
          Toast.show({
            text1: t('activityFlow.statusFailed'),
            type: 'error',
          });
        },
      },
    );
  };

  const time = (activity: ActivityData) => {
    if (!activity.waktuMulai) return t('activityFlow.unscheduled');
    const start = new Date(activity.waktuMulai);
    const label = formatTimeShort(start, i18n.language);
    return formatDateKey(start) === today
      ? label
      : `${formatDateShort(start, i18n.language)} · ${label}`;
  };
  const add = () => {
    navigation.navigate(Paths.ActivityCreate);
  };

  return (
    <SafeScreen
      edges={['left', 'right', 'top']}
      style={backgrounds.backgroundPrimary}
    >
      <View
        style={[
          gutters.paddingHorizontal_24,
          gutters.paddingTop_12,
          gutters.paddingBottom_8,
        ]}
        testID="activity-header"
      >
        <ScreenHeader
          actionIcon="calendar"
          actionLabel={t('main_flow.common.addActivity')}
          onAction={add}
          title={t('main_flow.activity.title')}
        />
      </View>
      <ScrollView
        contentContainerStyle={[
          gutters.paddingHorizontal_24,
          gutters.paddingBottom_16,
          gutters.paddingTop_4,
          gutters.gap_12,
          { flexGrow: 1 },
        ]}
        refreshControl={
          <RefreshControl
            onRefresh={() => {
              void query.refetch();
            }}
            refreshing={query.isRefetching}
          />
        }
        testID="activity-content"
      >
        {query.isPending ? (
          <Skeleton height={LOADING_HEIGHT} loading width="100%" />
        ) : query.isError && !query.data ? (
          <EmptyState
            action={
              <Button
                label={t('activityFlow.retry')}
                onPress={() => {
                  void query.refetch();
                }}
                shape="pill"
              />
            }
            description={t('activityFlow.loadErrorBody')}
            icon="wifi-off"
            title={t('activityFlow.loadErrorTitle')}
          />
        ) : empty ? (
          <View
            style={[
              layout.flex_1,
              layout.justifyCenter,
              gutters.gap_20,
              gutters.paddingVertical_24,
            ]}
            testID="activity-empty"
          >
            <AssetByVariant
              accessible={false}
              path="activity-empty"
              resizeMode="contain"
              style={{
                alignSelf: 'center',
                height: EMPTY_HEIGHT,
                width: EMPTY_WIDTH,
              }}
            />
            <View style={gutters.gap_8}>
              <Text
                accessibilityRole="header"
                style={{ textAlign: 'center' }}
                variant="heading3"
              >
                {t('main_flow.empty.activityTitle')}
              </Text>
              <Text
                color="textSupporting"
                style={{ textAlign: 'center' }}
                variant="bodySmall"
              >
                {t('activityFlow.emptyBody')}
              </Text>
            </View>
            <View style={gutters.gap_12}>
              <Button
                fullWidth
                label={t('activityFlow.emptyManual')}
                leadingIcon={
                  <Lucide
                    accessible={false}
                    color={colors.actionOnPrimary}
                    name="plus"
                    size={20}
                  />
                }
                onPress={add}
                shape="pill"
                size="lg"
              />
              <Button
                fullWidth
                label={t('activityFlow.emptySara')}
                leadingIcon={
                  <Lucide
                    accessible={false}
                    color={colors.actionPrimary}
                    name="sparkles"
                    size={20}
                  />
                }
                onPress={() => {
                  navigation.navigate(Paths.Sara);
                }}
                shape="pill"
                size="lg"
                variant="secondary"
              />
            </View>
          </View>
        ) : (
          <>
            <Text color="textSupporting" variant="bodySmall">
              {t('main_flow.activity.summary', counts)}
            </Text>
            {query.isError ? (
              <Text
                accessibilityRole="alert"
                color="statusDanger"
                variant="bodySmall"
              >
                {t('activityFlow.refreshFailed')}
              </Text>
            ) : undefined}
            <ScrollView
              contentContainerStyle={[
                gutters.gap_4,
                {
                  alignItems: 'center',
                  flexDirection: 'row',
                  minHeight: FILTER_HEIGHT,
                },
              ]}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              testID="activity-filters"
            >
              {FILTERS.map((value) => (
                <Chip
                  key={value}
                  label={t(`main_flow.activity.filters.${value}`)}
                  onPress={() => {
                    setFilter(value);
                  }}
                  selected={filter === value}
                  testID={`activity-filter-${value}`}
                />
              ))}
            </ScrollView>
            {groups.length === 0 ? (
              <EmptyState
                description={t('main_flow.empty.activityBody')}
                illustration={
                  <AssetByVariant
                    accessible={false}
                    path="activity-empty"
                    resizeMode="contain"
                    style={{ height: EMPTY_HEIGHT, width: EMPTY_WIDTH }}
                  />
                }
                title={t('main_flow.empty.activityTitle')}
              />
            ) : (
              groups.map((group) => (
                <View key={group.name} style={gutters.gap_4}>
                  <View
                    style={{
                      justifyContent: 'center',
                      minHeight: SECTION_HEADER_HEIGHT,
                    }}
                    testID={`activity-section-${group.name}`}
                  >
                    <SectionHeader
                      title={t(`activityFlow.groups.${group.name}`)}
                    />
                  </View>
                  <ActivityGroup
                    items={group.items.map((item) => ({
                      done: item.status === 'DONE',
                      id: String(item.idAktivitas),
                      reminded: item.hasReminder,
                      time: time(item),
                      title: item.namaAktivitas,
                    }))}
                    onPress={(id) => {
                      navigation.navigate(Paths.ActivityDetail, {
                        id: Number(id),
                      });
                    }}
                    onToggle={group.name === 'cancelled' ? undefined : toggle}
                    pendingIds={status.pendingIds.map(String)}
                  />
                </View>
              ))
            )}
          </>
        )}
        {empty ? undefined : (
          <>
            <View style={{ flexGrow: 1 }} />
            <Button
              fullWidth
              label={t('main_flow.common.addActivity')}
              onPress={add}
              shape="pill"
              size="lg"
              variant="primary"
            />
          </>
        )}
      </ScrollView>
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.reopen')}
        description={t('activityFlow.reopenBody')}
        onClose={() => {
          setReopen(undefined);
        }}
        onConfirm={() => {
          const activity = reopen;
          setReopen(undefined);
          if (activity) complete(activity);
        }}
        title={t('activityFlow.reopenTitle')}
        visible={reopen !== undefined}
      />
    </SafeScreen>
  );
}

export default Activity;
