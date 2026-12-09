import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Text } from '@/components/atoms';

type Properties = {
  readonly emphasized?: boolean;
  readonly fullWidth?: boolean;
  readonly meta: string;
  readonly onPress?: () => void;
  readonly reminded?: boolean;
  readonly status: string;
  readonly subtitle: string;
  readonly title: string;
};

const CARD_WIDTH = 276;
const ICON_SIZE = 16;
const PRESSED_OPACITY = 0.9;
const STATUS_PADDING_HORIZONTAL = 12;
const STATUS_PADDING_VERTICAL = 4;

function UpcomingCard({
  emphasized = false,
  fullWidth = false,
  meta,
  onPress = undefined,
  reminded = false,
  status,
  subtitle,
  title,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole={onPress === undefined ? undefined : 'button'}
      onPress={onPress}
      style={({ pressed }) => [
        borders.rounded_24,
        {
          backgroundColor: emphasized ? colors.bgSubtle : colors.bgSurface,
          borderColor: colors.borderSubtle,
          borderWidth: emphasized ? 0 : 1,
          minHeight: 160,
          opacity: pressed ? PRESSED_OPACITY : 1,
          overflow: 'hidden',
          width: fullWidth ? '100%' : CARD_WIDTH,
        },
      ]}
    >
      {emphasized ? (
        <AssetByVariant
          accessible={false}
          path="botanical-waves"
          resizeMode="stretch"
          style={{
            bottom: 0,
            height: 132,
            left: 0,
            opacity: 0.45,
            position: 'absolute',
            width: '100%',
          }}
          testID="upcoming-card-waves"
        />
      ) : (
        <AssetByVariant
          accessible={false}
          path="botanical-accent"
          resizeMode="contain"
          style={{
            bottom: 4,
            height: 64,
            opacity: 0.55,
            position: 'absolute',
            right: 4,
            width: 84,
          }}
        />
      )}

      <View style={[gutters.padding_20, gutters.gap_12]}>
        <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
          <View
            style={[
              borders.rounded_1000,
              {
                backgroundColor: colors.bgSurface,
                paddingHorizontal: STATUS_PADDING_HORIZONTAL,
                paddingVertical: STATUS_PADDING_VERTICAL,
              },
            ]}
          >
            <Text color="actionPrimary" variant="caption">
              {status}
            </Text>
          </View>

          {reminded ? (
            <View
              style={[
                layout.itemsCenter,
                layout.justifyCenter,
                borders.rounded_1000,
                {
                  backgroundColor: colors.bgSurface,
                  height: 28,
                  width: 28,
                },
              ]}
            >
              <Lucide
                accessible={false}
                color={colors.actionPrimary}
                name="bell"
                size={ICON_SIZE}
              />
            </View>
          ) : undefined}
        </View>

        <View style={gutters.gap_4}>
          <Text variant="heading3">{title}</Text>
          <Text color="textSupporting" numberOfLines={2} variant="bodySmall">
            {subtitle}
          </Text>
        </View>

        <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
          <Lucide
            accessible={false}
            color={emphasized ? colors.actionPrimary : colors.textSecondary}
            name="clock"
            size={ICON_SIZE}
          />
          <Text
            color={emphasized ? 'actionPrimary' : 'textSecondary'}
            variant="caption"
          >
            {meta}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default UpcomingCard;
