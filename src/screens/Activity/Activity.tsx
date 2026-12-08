import type { ActivityGroup as ActivityGroupData } from '@/mocks/mainFlow';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Button, Chip, Text } from '@/components/atoms';
import {
  ActivityGroup,
  EmptyState,
  ScreenHeader,
  SectionHeader,
} from '@/components/molecules';
import { SafeScreen } from '@/components/templates';

import { activityGroups } from '@/mocks/mainFlow';

type Filter = 'all' | 'done' | 'today' | 'upcoming';

type Properties = {
  readonly data?: readonly ActivityGroupData[];
};

const FILTERS: readonly Filter[] = ['all', 'today', 'upcoming', 'done'];
const EMPTY_HEIGHT = 144;
const EMPTY_WIDTH = 256;

function Activity({ data = activityGroups }: Properties) {
  const { t } = useTranslation();
  const { backgrounds, gutters } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const [completed, setCompleted] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const isDone = (item: ActivityGroupData['items'][number]) =>
    item.done || completed.has(item.id);

  const todayCount =
    data
      .find((group) => group.id === 'today')
      ?.items.filter((item) => !isDone(item)).length ?? 0;
  const upcomingCount =
    data
      .find((group) => group.id === 'upcoming')
      ?.items.filter((item) => !isDone(item)).length ?? 0;

  const visibleGroups = data
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (filter === 'all') return true;
        if (filter === 'done') return isDone(item);
        if (filter === 'today') {
          return group.id === 'today' && !isDone(item);
        }
        return group.id === 'upcoming' && !isDone(item);
      }),
    }))
    .filter((group) => group.items.length > 0);

  const handleUnavailable = () => {
    Alert.alert(t('main_flow.common.unavailable'));
  };

  const toggle = (id: string) => {
    setCompleted((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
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
        <ScreenHeader
          actionIcon="calendar-plus"
          actionLabel={t('main_flow.common.addActivity')}
          onAction={handleUnavailable}
          title={t('main_flow.activity.title')}
        />

        <Text color="textSupporting" variant="bodySmall">
          {t('main_flow.activity.summary', {
            today: todayCount,
            upcoming: upcomingCount,
          })}
        </Text>

        <ScrollView
          contentContainerStyle={[gutters.gap_4, { flexDirection: 'row' }]}
          horizontal
          showsHorizontalScrollIndicator={false}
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

        {visibleGroups.length === 0 ? (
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
          visibleGroups.map((group) => (
            <View key={group.id} style={gutters.gap_4}>
              <SectionHeader
                title={t(`main_flow.activity.groups.${group.id}`)}
              />
              <ActivityGroup
                items={group.items.map((item) => ({
                  done: isDone(item),
                  id: item.id,
                  reminded: item.reminded,
                  time: t(`main_flow.activity.items.${item.id}.meta`),
                  title: t(`main_flow.activity.items.${item.id}.title`),
                }))}
                onToggle={toggle}
              />
            </View>
          ))
        )}

        <View style={{ flexGrow: 1 }} />

        <Button
          fullWidth
          label={t('main_flow.common.addActivity')}
          onPress={handleUnavailable}
          shape="pill"
          size="lg"
          variant="primary"
        />
      </ScrollView>
    </SafeScreen>
  );
}

export default Activity;
