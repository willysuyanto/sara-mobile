import type { ComponentProps } from 'react';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { useController } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import OtpInput from '@/components/molecules/OtpInput/OtpInput';

type Properties<TFieldValues extends FieldValues, TOutput> = {
  readonly control: Control<TFieldValues, unknown, TOutput>;
  readonly name: FieldPath<TFieldValues>;
} & Omit<
  ComponentProps<typeof OtpInput>,
  'error' | 'helperMessage' | 'onBlur' | 'onChangeText' | 'value'
>;

const toTextValue = (value: unknown): string =>
  typeof value === 'string' ? value : '';

function FormOtpInput<
  TFieldValues extends FieldValues,
  TOutput = TFieldValues,
>({ control, name, ...props }: Properties<TFieldValues, TOutput>) {
  const { t } = useTranslation();
  const { field, fieldState } = useController({ control, name });

  const handleBlur = () => {
    field.onBlur();
  };

  const handleChangeText = (value: string) => {
    field.onChange(value);
  };

  return (
    <OtpInput
      {...props}
      error={fieldState.invalid}
      helperMessage={
        fieldState.error?.message ? t(fieldState.error.message) : undefined
      }
      onBlur={handleBlur}
      onChangeText={handleChangeText}
      value={toTextValue(field.value)}
    />
  );
}

export default FormOtpInput;
