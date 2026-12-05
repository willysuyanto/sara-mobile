import type { ReactNode } from 'react';
import type { PressableProps } from 'react-native';

import { ActivityIndicator, Pressable } from 'react-native';

import { useTheme } from '@/theme';
import { type ActionTone, getActionPalette } from '@/theme/actions';
import { sizes } from '@/theme/tokens';

import Text from '@/components/atoms/Text/Text';

export type ButtonSize = 'lg' | 'md' | 'sm';
export type ButtonVariant = Exclude<ActionTone, 'soft'>;

type Properties = {
  readonly disabled?: boolean;
  readonly fullWidth?: boolean;
  readonly label: string;
  readonly leadingIcon?: ReactNode;
  readonly loading?: boolean;
  readonly shape?: 'pill' | 'rounded';
  readonly size?: ButtonSize;
  readonly trailingIcon?: ReactNode;
  readonly variant?: ButtonVariant;
} & Omit<PressableProps, 'children' | 'disabled' | 'style'>;

const HEIGHTS = {
  lg: sizes.controlLarge,
  md: sizes.controlMedium,
  sm: sizes.controlSmall,
};

function Button({
  accessibilityLabel,
  disabled = false,
  fullWidth = false,
  label,
  leadingIcon = undefined,
  loading = false,
  shape = 'rounded',
  size = 'md',
  trailingIcon = undefined,
  variant = 'primary',
  ...props
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const palette = (pressed: boolean) => {
    const resolved = getActionPalette(
      colors,
      variant,
      disabled,
      pressed && !loading,
    );
    if (variant !== 'secondary' || disabled) {
      return resolved;
    }
    return {
      ...resolved,
      borderColor: colors.borderControl,
      color: colors.actionPrimary,
    };
  };

  return (
    <Pressable
      {...props}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
      disabled={disabled || loading}
      hitSlop={props.hitSlop ?? (size === 'sm' ? 2 : 0)}
      style={({ pressed }) => [
        layout.row,
        layout.itemsCenter,
        layout.justifyCenter,
        gutters.gap_8,
        size === 'lg'
          ? gutters.paddingHorizontal_24
          : gutters.paddingHorizontal_20,
        shape === 'pill' ? borders.rounded_1000 : borders.rounded_12,
        {
          backgroundColor: palette(pressed).backgroundColor,
          borderColor: palette(pressed).borderColor,
          borderWidth: 1,
          minHeight: HEIGHTS[size],
        },
        fullWidth && layout.fullWidth,
      ]}
    >
      {({ pressed }) =>
        loading ? (
          <ActivityIndicator color={palette(pressed).color} />
        ) : (
          <>
            {leadingIcon}
            <Text
              color={palette(pressed).color}
              style={{ flexShrink: 1, textAlign: 'center' }}
              variant="button"
            >
              {label}
            </Text>
            {trailingIcon}
          </>
        )
      }
    </Pressable>
  );
}

export default Button;
