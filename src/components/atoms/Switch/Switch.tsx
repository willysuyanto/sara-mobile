import type { PressableProps } from 'react-native';

import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Properties = {
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly description?: string;
  readonly disabled?: boolean;
  readonly label?: string;
  readonly onChange?: (checked: boolean) => void;
} & Omit<
  PressableProps,
  'checked' | 'children' | 'disabled' | 'onPress' | 'style'
>;

const TRACK_WIDTH = 52;
const TRACK_HEIGHT = 32;
const TRACK_PADDING = 1;
const THUMB_SIZE = 28;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE - (TRACK_PADDING + 1) * 2;
const DURATION = 160;

function Switch({
  accessibilityLabel,
  checked = undefined,
  defaultChecked = false,
  description = undefined,
  disabled = false,
  label = undefined,
  onChange = undefined,
  ...props
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const [internalChecked, setInternalChecked] = useState(defaultChecked);

  const isControlled = checked !== undefined;
  const isChecked = isControlled ? checked : internalChecked;

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming(isChecked ? THUMB_TRAVEL : 0, {
          duration: DURATION,
        }),
      },
    ],
  }));

  const handlePress = () => {
    const next = !isChecked;

    if (!isControlled) {
      setInternalChecked(next);
    }

    onChange?.(next);
  };

  return (
    <Pressable
      {...props}
      accessibilityHint={props.accessibilityHint ?? description}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="switch"
      accessibilityState={{ checked: isChecked, disabled }}
      disabled={disabled}
      onPress={handlePress}
      style={[
        gutters.gap_16,
        { alignItems: 'center', flexDirection: 'row', minHeight: 44 },
      ]}
    >
      {label ? (
        <View style={[layout.flex_1, gutters.gap_4]}>
          <Text
            color={disabled ? 'textDisabled' : 'textPrimary'}
            variant="label"
          >
            {label}
          </Text>
          {description ? (
            <Text
              color={disabled ? 'textDisabled' : 'textSupporting'}
              variant="body"
            >
              {description}
            </Text>
          ) : undefined}
        </View>
      ) : undefined}
      <View
        style={[
          borders.rounded_1000,
          {
            backgroundColor: disabled
              ? colors.bgDisabled
              : isChecked
                ? colors.buttonPrimaryBackground
                : colors.bgSubtle,
            borderColor: disabled
              ? colors.borderDisabled
              : isChecked
                ? colors.actionPrimary
                : colors.borderStrong,
            borderWidth: 1,
            height: TRACK_HEIGHT,
            padding: TRACK_PADDING,
            width: TRACK_WIDTH,
          },
        ]}
        testID="switch-track"
      >
        <Animated.View
          style={[
            thumbStyle,
            borders.rounded_1000,
            {
              backgroundColor: disabled
                ? colors.textDisabled
                : isChecked
                  ? colors.actionOnPrimary
                  : colors.brandReversed,
              height: THUMB_SIZE,
              width: THUMB_SIZE,
            },
          ]}
          testID="switch-thumb"
        />
      </View>
    </Pressable>
  );
}

export default Switch;
