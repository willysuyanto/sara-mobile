import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useHistoryTimeline } from '@/hooks';
import type {
  HistoryEvent,
  HistoryFilter,
} from '@/hooks/domain/history/schema';
import { useTheme } from '@/theme';

import {
  AssetByVariant,
  Button,
  Chip,
  Skeleton,
  Text,
} from '@/components/atoms';
import {
  AuditLogRow,
  Card,
  EmptyState,
  InfoNote,
  ScreenHeader,
  SectionHeader,
} from '@/components/molecules';
import { SafeScreen } from '@/components/templates';

import { buildHistory } from './viewModel';

type Properties = {
  readonly data?: readonly HistoryEvent[];
};

const FILTERS: readonly HistoryFilter[] = ['all', 'user', 'sara'];
const SKELETON_ROWS = [0, 1, 2, 3] as const;
const EMPTY_HEIGHT = 124;
const EMPTY_WIDTH = 200;
const SKELETON_ROW_HEIGHT = 64;

function HistoryScreen({ data: injectedData = undefined }: Properties) {
  const { i18n, t } = useTranslation();
  const { backgrounds, gutters } = useTheme();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const query = useHistoryTimeline(injectedData === undefined);
  const events = injectedData ?? query.data;
  const groups = events
    ? buildHistory(events, filter, i18n.language, new Date(), t)
    : undefined;

  const refresh = () => {
    void query.refetch();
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
        refreshControl={
          <RefreshControl onRefresh={refresh} refreshing={query.isRefetching} />
        }
      >
        <ScreenHeader title={t('main_flow.history.title')} />

        <Text color="textSupporting" variant="bodySmall">
          {t('main_flow.history.summary')}
        </Text>

        <ScrollView
          contentContainerStyle={[
            gutters.gap_4,
            { alignItems: 'center', flexDirection: 'row' },
          ]}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          testID="history-filters"
        >
          {FILTERS.map((value) => (
            <Chip
              key={value}
              label={t(`main_flow.history.filters.${value}`)}
              onPress={() => {
                setFilter(value);
              }}
              selected={filter === value}
              testID={`history-filter-${value}`}
            />
          ))}
        </ScrollView>

        {groups ? (
          groups.length === 0 ? (
            <EmptyState
              description={t('main_flow.empty.historyBody')}
              illustration={
                <AssetByVariant
                  accessible={false}
                  path="calm-timeline"
                  resizeMode="contain"
                  style={{ height: EMPTY_HEIGHT, width: EMPTY_WIDTH }}
                />
              }
              title={t('main_flow.empty.historyTitle')}
            />
          ) : (
            groups.map((group) => (
              <View key={group.id} style={gutters.gap_4}>
                <SectionHeader title={group.label} />
                <Card style={{ gap: 0, padding: 16 }}>
                  {group.entries.map((entry, index) => (
                    <AuditLogRow
                      action={entry.action}
                      actor={entry.actor}
                      connectsToNext={index < group.entries.length - 1}
                      key={entry.id}
                      time={entry.time}
                      title={entry.title}
                    />
                  ))}
                </Card>
              </View>
            ))
          )
        ) : query.isError ? (
          <EmptyState
            action={
              <Button
                fullWidth
                label={t('main_flow.history.retry')}
                onPress={refresh}
                shape="pill"
                variant="primary"
              />
            }
            description={t('main_flow.history.loadErrorBody')}
            icon="wifi-off"
            title={t('main_flow.history.loadErrorTitle')}
          />
        ) : (
          <View style={gutters.gap_12} testID="history-loading">
            {SKELETON_ROWS.map((row) => (
              <Skeleton height={SKELETON_ROW_HEIGHT} key={row} loading />
            ))}
          </View>
        )}

        <View style={{ flexGrow: 1 }} />
        <InfoNote icon="shield-check" message={t('main_flow.settings.info')} />
      </ScrollView>
    </SafeScreen>
  );
}

export default HistoryScreen;
