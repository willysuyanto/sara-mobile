import type { ReactNode } from 'react';
import type { PressableProps } from 'react-native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Properties = {
  readonly alignTop?: boolean;
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly disabled?: boolean;
  readonly indeterminate?: boolean;
  readonly label: string;
  readonly labelNode?: ReactNode;
  readonly onChange?: (checked: boolean) => void;
} & Omit<
  PressableProps,
  'checked' | 'children' | 'disabled' | 'onPress' | 'style'
>;

const INDICATOR_SIZE = 24;
const CHECK_SIZE = 16;
const BORDER_WIDTH = 1.5;

function Checkbox({
  accessibilityLabel,
  alignTop = false,
  checked = undefined,
  defaultChecked = false,
  disabled = false,
  indeterminate = false,
  label,
  labelNode = undefined,
  onChange = undefined,
  ...props
}: Properties) {
  const { borders, colors, gutters } = useTheme();
  const [internalChecked, setInternalChecked] = useState(defaultChecked);

  const isControlled = checked !== undefined;
  const isChecked = isControlled ? checked : internalChecked;

  const handlePress = () => {
    const next = indeterminate || !isChecked;

    if (!isControlled) {
      setInternalChecked(next);
    }

    onChange?.(next);
  };

  return (
    <Pressable
      {...props}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="checkbox"
      accessibilityState={{
        checked: indeterminate ? 'mixed' : isChecked,
        disabled,
      }}
      disabled={disabled}
      onPress={handlePress}
      style={[
        gutters.gap_12,
        {
          alignItems: alignTop ? 'flex-start' : 'center',
          flexDirection: 'row',
          minHeight: 44,
        },
      ]}
    >
      <View
        style={[
          borders.rounded_4,
          {
            alignItems: 'center',
            backgroundColor: disabled
              ? colors.bgDisabled
              : isChecked || indeterminate
                ? colors.buttonPrimaryBackground
                : colors.surfacePrimary,
            borderColor: disabled
              ? colors.borderDisabled
              : isChecked || indeterminate
                ? colors.buttonPrimaryBackground
                : colors.borderControl,
            borderWidth: BORDER_WIDTH,
            height: INDICATOR_SIZE,
            justifyContent: 'center',
            width: INDICATOR_SIZE,
          },
        ]}
        testID="checkbox-indicator"
      >
        {isChecked || indeterminate ? (
          <Lucide
            color={disabled ? colors.textDisabled : colors.textOnPrimary}
            name={indeterminate ? 'minus' : 'check'}
            size={CHECK_SIZE}
          />
        ) : undefined}
      </View>

      {labelNode ?? (
        <Text color={disabled ? 'textDisabled' : 'textPrimary'} variant="label">
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export default Checkbox;
