import type { TextInputProps } from 'react-native';

import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/theme';
import { textStyles } from '@/theme/tokens';

import { Text } from '@/components/atoms';

type Properties = {
  readonly disabled?: boolean;
  readonly error?: boolean;
  readonly helperMessage?: string;
  readonly label?: string;
  readonly onChangeText: (value: string) => void;
  readonly value: string;
} & Omit<
  TextInputProps,
  | 'children'
  | 'editable'
  | 'maxLength'
  | 'multiline'
  | 'onChangeText'
  | 'style'
  | 'value'
>;

const DIGITS = [0, 1, 2, 3, 4, 5] as const;
const CELL_HEIGHT = 60;
const INPUT_OPACITY = 0.01;

function OtpInput({
  disabled = false,
  error = false,
  helperMessage = undefined,
  label = undefined,
  onBlur = undefined,
  onChangeText,
  onFocus = undefined,
  testID = undefined,
  value,
  ...props
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={gutters.gap_8}>
      {label ? (
        <Text color="textLabel" variant="label">
          {label}
        </Text>
      ) : undefined}
      <View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[layout.row, gutters.gap_8]}
        >
          {DIGITS.map((index) => (
            <View
              key={index}
              style={[
                layout.flex_1,
                layout.itemsCenter,
                layout.justifyCenter,
                borders.rounded_12,
                {
                  backgroundColor: disabled
                    ? colors.bgDisabled
                    : colors.bgSurface,
                  borderColor: disabled
                    ? colors.borderDisabled
                    : error
                      ? colors.statusDanger
                      : focused &&
                          index === Math.min(value.length, DIGITS.length - 1)
                        ? colors.focusRing
                        : colors.borderControl,
                  borderWidth: 1,
                  minHeight: CELL_HEIGHT,
                },
              ]}
            >
              <Text
                color={
                  disabled
                    ? 'textDisabled'
                    : error
                      ? 'statusDanger'
                      : 'textPrimary'
                }
                variant="codeInput"
              >
                {value.charAt(index)}
              </Text>
            </View>
          ))}
        </View>
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          accessibilityState={{ disabled }}
          autoComplete="one-time-code"
          caretHidden
          editable={!disabled}
          keyboardType="number-pad"
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onChangeText={(text) => {
            onChangeText(text.replaceAll(/\D/g, '').slice(0, DIGITS.length));
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          style={[
            StyleSheet.absoluteFill,
            textStyles.codeInput,
            { opacity: INPUT_OPACITY },
          ]}
          testID={testID}
          textContentType="oneTimeCode"
          value={value}
        />
      </View>
      {helperMessage ? (
        <Text
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          color={error ? 'statusDanger' : 'textSupporting'}
          variant="bodySmall"
        >
          {helperMessage}
        </Text>
      ) : undefined}
    </View>
  );
}

export default OtpInput;
