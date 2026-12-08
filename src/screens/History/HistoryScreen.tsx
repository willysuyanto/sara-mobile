import type { AuditActor, AuditGroup } from '@/mocks/mainFlow';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Chip, Text } from '@/components/atoms';
import {
  AuditLogRow,
  Card,
  EmptyState,
  InfoNote,
  ScreenHeader,
  SectionHeader,
} from '@/components/molecules';
import { SafeScreen } from '@/components/templates';

import { auditGroups } from '@/mocks/mainFlow';

type Filter = 'all' | AuditActor;
type Properties = {
  readonly data?: readonly AuditGroup[];
};

const FILTERS: readonly Filter[] = ['all', 'user', 'sara'];
const EMPTY_HEIGHT = 124;
const EMPTY_WIDTH = 200;

function HistoryScreen({ data = auditGroups }: Properties) {
  const { t } = useTranslation();
  const { backgrounds, gutters } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');

  const groups = data
    .map((group) => ({
      ...group,
      entries:
        filter === 'all'
          ? group.entries
          : group.entries.filter((entry) => entry.actor === filter),
    }))
    .filter((group) => group.entries.length > 0);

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
        <ScreenHeader title={t('main_flow.history.title')} />

        <Text color="textSupporting" variant="bodySmall">
          {t('main_flow.history.summary')}
        </Text>

        <View style={[gutters.gap_4, { flexDirection: 'row' }]}>
          {FILTERS.map((value) => (
            <Chip
              key={value}
              label={t(
                value === 'all'
                  ? 'main_flow.history.filters.all'
                  : `main_flow.history.filters.${value}`,
              )}
              onPress={() => {
                setFilter(value);
              }}
              selected={filter === value}
              testID={`history-filter-${value}`}
            />
          ))}
        </View>

        {groups.length === 0 ? (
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
              <SectionHeader
                title={t(`main_flow.history.groups.${group.id}`)}
              />
              <Card style={{ gap: 0, padding: 16 }}>
                {group.entries.map((entry, index) => (
                  <AuditLogRow
                    connectsToNext={index < group.entries.length - 1}
                    entry={entry}
                    key={entry.id}
                  />
                ))}
              </Card>
            </View>
          ))
        )}

        <View style={{ flexGrow: 1 }} />
        <InfoNote icon="shield-check" message={t('main_flow.settings.info')} />
      </ScrollView>
    </SafeScreen>
  );
}

export default HistoryScreen;
