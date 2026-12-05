import type { LucideIconName } from '@react-native-vector-icons/lucide/static';
import type { PressableProps } from 'react-native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import Text from '@/components/atoms/Text/Text';

type Properties = {
  readonly disabled?: boolean;
  readonly icon?: LucideIconName;
  readonly label: string;
  readonly selected?: boolean;
} & Omit<PressableProps, 'children' | 'disabled' | 'style'>;

function Chip({
  disabled = false,
  icon = undefined,
  label,
  selected = false,
  ...props
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const color = disabled
    ? colors.textDisabled
    : selected
      ? colors.actionOnPrimary
      : colors.textPrimary;

  return (
    <Pressable
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      style={[layout.justifyCenter, { minHeight: sizes.touchTarget }]}
    >
      {({ pressed }) => (
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            gutters.gap_8,
            gutters.paddingHorizontal_16,
            borders.rounded_1000,
            {
              backgroundColor: disabled
                ? colors.bgDisabled
                : selected
                  ? colors.actionPrimary
                  : pressed
                    ? colors.bgSubtle
                    : colors.bgSurface,
              borderColor: disabled
                ? colors.borderDisabled
                : selected
                  ? colors.actionPrimary
                  : colors.borderStrong,
              borderWidth: 1,
              minHeight: sizes.controlSmall,
            },
          ]}
        >
          {icon ? (
            <Lucide
              accessible={false}
              color={color}
              name={icon}
              size={sizes.iconSmall}
            />
          ) : undefined}
          <Text color={color} variant="label">
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export default Chip;
