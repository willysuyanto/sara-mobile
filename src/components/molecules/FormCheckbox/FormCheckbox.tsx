import type { ComponentProps } from 'react';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { useController } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';
import Checkbox from '@/components/molecules/Checkbox/Checkbox';

type Properties<TFieldValues extends FieldValues, TOutput> = {
  readonly control: Control<TFieldValues, unknown, TOutput>;
  readonly label: string;
  readonly name: FieldPath<TFieldValues>;
} & Omit<ComponentProps<typeof Checkbox>, 'checked' | 'label' | 'onChange'>;

const toBoolean = (value: unknown): boolean => value === true;

/**
 * Binds a react-hook-form field to the `Checkbox` molecule: checked state,
 * change events and validation messages are handled by the form.
 */
function FormCheckbox<
  TFieldValues extends FieldValues,
  TOutput = TFieldValues,
>({ control, label, name, ...props }: Properties<TFieldValues, TOutput>) {
  const { t } = useTranslation();
  const { gutters } = useTheme();
  const { field, fieldState } = useController({ control, name });
  const errorMessage = fieldState.error?.message
    ? t(fieldState.error.message)
    : undefined;

  return (
    <View style={gutters.gap_4}>
      <Checkbox
        {...props}
        checked={toBoolean(field.value)}
        label={label}
        onChange={(next) => {
          field.onChange(next);
        }}
      />

      {errorMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          color="statusDanger"
          variant="bodySmall"
        >
          {errorMessage}
        </Text>
      ) : undefined}
    </View>
  );
}

export default FormCheckbox;
