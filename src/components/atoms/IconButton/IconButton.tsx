import type { LucideIconName } from '@react-native-vector-icons/lucide/static';
import type { PressableProps } from 'react-native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { ActivityIndicator, Pressable } from 'react-native';

import { useTheme } from '@/theme';
import { type ActionTone, getActionPalette } from '@/theme/actions';
import { sizes } from '@/theme/tokens';

export type IconButtonVariant = Exclude<ActionTone, 'destructive'>;

type Properties = {
  readonly disabled?: boolean;
  readonly icon: LucideIconName;
  readonly loading?: boolean;
  readonly shape?: 'circle' | 'rounded';
  readonly variant?: IconButtonVariant;
} & Omit<PressableProps, 'children' | 'disabled' | 'style'>;

function IconButton({
  accessibilityLabel,
  disabled = false,
  icon,
  loading = false,
  shape = 'rounded',
  variant = 'primary',
  ...props
}: Properties) {
  const { borders, colors, layout } = useTheme();
  const palette = (pressed: boolean) =>
    getActionPalette(colors, variant, disabled, pressed && !loading);

  return (
    <Pressable
      {...props}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        layout.itemsCenter,
        layout.justifyCenter,
        shape === 'circle' ? borders.rounded_1000 : borders.rounded_12,
        {
          backgroundColor:
            variant === 'soft' && shape === 'rounded' && !disabled && !pressed
              ? colors.bgSurface
              : palette(pressed).backgroundColor,
          borderColor: palette(pressed).borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          height: sizes.controlMedium,
          width: sizes.controlMedium,
        },
      ]}
    >
      {({ pressed }) =>
        loading ? (
          <ActivityIndicator color={palette(pressed).color} />
        ) : (
          <Lucide
            color={palette(pressed).color}
            name={icon}
            size={sizes.iconLarge}
          />
        )
      }
    </Pressable>
  );
}

export default IconButton;
