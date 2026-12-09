import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Properties = {
  readonly disabled?: boolean;
  readonly icon: LucideIconName;
  readonly label: string;
  readonly onPress: () => void;
};

const ICON_BADGE_SIZE = 32;

function PromptSuggestionPill({
  disabled = false,
  icon,
  label,
  onPress,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.padding_12,
        borders.rounded_16,
        {
          backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
          borderColor: colors.borderSubtle,
          borderWidth: 1,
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

      <Text style={layout.flex_1} variant="bodySmall">
        {label}
      </Text>

      <Lucide
        accessible={false}
        color={colors.textMuted}
        name="arrow-right"
        size={20}
      />
    </Pressable>
  );
}

export default PromptSuggestionPill;
