import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';

export type WeeklyRhythm = {
  readonly completed: number;
  readonly days: readonly WeeklyRhythmDay[];
  readonly productiveDays: number;
  readonly remaining: number;
  readonly total: number;
};

export type WeeklyRhythmDay = {
  readonly active: boolean;
  readonly date: number;
  readonly hasActivity: boolean;
  readonly id: string;
  readonly label: string;
};

type Properties = {
  readonly data: WeeklyRhythm;
  readonly onPress: () => void;
};

const DOT_SIZE = 4;
const PROGRESS_HEIGHT = 6;
const PERCENT = 100;

function WeeklyRhythmCard({ data, onPress }: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();
  const progress = data.total === 0 ? 0 : data.completed / data.total;

  if (data.total === 0) {
    return (
      <View
        style={[
          borders.rounded_24,
          gutters.padding_20,
          {
            backgroundColor: colors.bgSurface,
            borderColor: colors.borderSubtle,
            borderWidth: 1,
          },
        ]}
      >
        <EmptyState
          description={t('main_flow.empty.rhythmBody')}
          icon="activity"
          title={t('main_flow.empty.rhythmTitle')}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        borders.rounded_24,
        gutters.padding_20,
        gutters.gap_16,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderSubtle,
          borderWidth: 1,
        },
      ]}
    >
      <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
        <Text variant="heading4">{t('main_flow.dashboard.rhythmTitle')}</Text>
        <View
          style={[
            borders.rounded_1000,
            gutters.paddingHorizontal_12,
            {
              backgroundColor: colors.bgSubtle,
              paddingVertical: 4,
            },
          ]}
        >
          <Text color="actionPrimary" variant="caption">
            {t('main_flow.dashboard.rhythmProgress', {
              done: data.completed,
              total: data.total,
            })}
          </Text>
        </View>
      </View>

      <View style={[layout.row, layout.justifyBetween, gutters.gap_4]}>
        {data.days.map((day) => (
          <View
            key={day.id}
            style={[
              layout.flex_1,
              layout.itemsCenter,
              gutters.gap_4,
              borders.rounded_12,
              {
                backgroundColor: day.active
                  ? colors.actionPrimary
                  : 'transparent',
                paddingVertical: 8,
              },
            ]}
          >
            <Text
              color={day.active ? 'brandFold' : 'textSupporting'}
              variant="caption"
            >
              {day.label}
            </Text>
            <Text
              color={day.active ? 'actionOnPrimary' : 'textPrimary'}
              variant="label"
            >
              {day.date}
            </Text>
            <View
              style={[
                borders.rounded_1000,
                {
                  backgroundColor: day.hasActivity
                    ? day.active
                      ? colors.actionOnPrimary
                      : colors.actionPrimary
                    : 'transparent',
                  height: DOT_SIZE,
                  width: DOT_SIZE,
                },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={[{ backgroundColor: colors.borderSubtle }, { height: 1 }]} />

      <View style={gutters.gap_8}>
        <View
          style={[
            borders.rounded_1000,
            {
              backgroundColor: colors.bgSubtle,
              height: PROGRESS_HEIGHT,
              overflow: 'hidden',
            },
          ]}
        >
          <View
            style={[
              borders.rounded_1000,
              {
                backgroundColor: colors.actionPrimary,
                height: PROGRESS_HEIGHT,
                width: `${Math.round(progress * PERCENT)}%`,
              },
            ]}
          />
        </View>

        <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
          <Text color="textSupporting" variant="caption">
            {t('main_flow.dashboard.rhythmSummary', {
              done: data.productiveDays,
              remaining: data.remaining,
            })}
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress}>
            <Text color="actionPrimary" variant="label">
              {t('main_flow.common.openActivity')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default WeeklyRhythmCard;
