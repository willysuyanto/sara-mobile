import type { TextInputProps } from 'react-native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';

import { useTheme } from '@/theme';
import { textStyles } from '@/theme/tokens';
import type { Colors } from '@/theme/types/colors';

type Palette = {
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly iconColor: string;
  readonly placeholderColor: string;
  readonly valueColor: string;
};

type Properties = {
  readonly disabled?: boolean;
  readonly placeholder?: string;
} & Omit<TextInputProps, 'children' | 'editable' | 'multiline' | 'style'>;

const FIELD_HEIGHT = 48;
const ICON_SIZE = 20;

const resolvePalette = (colors: Colors, disabled: boolean): Palette => {
  if (disabled) {
    return {
      backgroundColor: colors.surfaceNeutral,
      borderColor: colors.borderControl,
      iconColor: colors.iconDisabled,
      placeholderColor: colors.textDisabled,
      valueColor: colors.textDisabled,
    };
  }

  return {
    backgroundColor: colors.bgSubtle,
    borderColor: 'transparent',
    iconColor: colors.iconSecondary,
    placeholderColor: colors.textSecondary,
    valueColor: colors.textPrimary,
  };
};

function SearchInput({
  disabled = false,
  onBlur = undefined,
  onFocus = undefined,
  placeholder = undefined,
  testID = undefined,
  ...props
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();
  const [focused, setFocused] = useState(false);

  const palette = resolvePalette(colors, disabled);

  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.paddingHorizontal_16,
        borders.rounded_1000,
        {
          backgroundColor:
            focused && !disabled ? colors.bgSurface : palette.backgroundColor,
          borderColor:
            focused && !disabled ? colors.focusRing : palette.borderColor,
          borderWidth: borders.w_1.borderWidth,
          height: FIELD_HEIGHT,
        },
      ]}
      testID={testID ? `${testID}-field` : undefined}
    >
      <Lucide color={palette.iconColor} name="search" size={ICON_SIZE} />

      <TextInput
        {...props}
        accessibilityState={{ disabled }}
        cursorColor={colors.primary}
        editable={!disabled}
        focusable={!disabled}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        placeholder={placeholder ?? t('common_searchPlaceholder')}
        placeholderTextColor={palette.placeholderColor}
        returnKeyType="search"
        style={[
          textStyles.body,
          {
            color: palette.valueColor,
            flex: 1,
            paddingHorizontal: 0,
            paddingVertical: 0,
            textAlignVertical: 'center',
          },
        ]}
        testID={testID}
      />
    </View>
  );
}

export default SearchInput;
