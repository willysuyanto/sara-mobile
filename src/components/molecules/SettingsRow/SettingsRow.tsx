import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Properties = {
  readonly busy?: boolean;
  readonly detail: string;
  readonly icon: LucideIconName;
  readonly onPress?: () => void;
  readonly title: string;
};

const ICON_BADGE_SIZE = 40;
const CHEVRON_SIZE = 20;

function SettingsRow({
  busy = false,
  detail,
  icon,
  onPress = undefined,
  title,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const disabled = busy || onPress === undefined;

  return (
    <Pressable
      accessibilityLabel={`${title}. ${detail}`}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.padding_16,
        {
          backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
          minHeight: 80,
        },
      ]}
    >
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          borders.rounded_12,
          {
            backgroundColor: colors.bgSubtle,
            height: ICON_BADGE_SIZE,
            width: ICON_BADGE_SIZE,
          },
        ]}
      >
        <Lucide
          accessible={false}
          color={colors.actionPrimary}
          name={icon}
          size={20}
        />
      </View>

      <View style={[layout.flex_1, gutters.gap_4]}>
        <Text variant="label">{title}</Text>
        <Text color="textSupporting" variant="bodySmall">
          {detail}
        </Text>
      </View>

      {onPress ? (
        <Lucide
          accessible={false}
          color={colors.textMuted}
          name="chevron-right"
          size={CHEVRON_SIZE}
        />
      ) : undefined}
    </Pressable>
  );
}

export default SettingsRow;
