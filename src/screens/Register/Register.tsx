import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { registerSchema } from '@/hooks/domain/auth/schema';
import { useZodForm } from '@/hooks/form';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { Button, RichText, Text } from '@/components/atoms';
import { FormCheckbox, FormInput } from '@/components/molecules';
import { AuthTemplate } from '@/components/templates';

const ACCOUNT_CREATED_EMAIL_FAILED_STATUS = 503;
const GENERIC_ERROR_MESSAGE = 'common_error';
const INVALID_INPUT_STATUS = 422;

const toErrorMessage = (error: unknown, fallback: string) =>
  error instanceof AuthApiError &&
  error.message &&
  error.message !== GENERIC_ERROR_MESSAGE
    ? error.message
    : fallback;

function Register({ navigation }: RootScreenProps<Paths.Register>) {
  const { t } = useTranslation();
  const { useRegister } = useAuth();
  const register = useRegister();
  const [errorMessage, setErrorMessage] = useState<string>();

  const { control, handleSubmit } = useZodForm(registerSchema, {
    defaultValues: {
      acceptedTerms: false,
      email: '',
      fullName: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    setErrorMessage(undefined);
    register.mutate(values, {
      onError: (error) => {
        if (
          error instanceof AuthApiError &&
          error.status === ACCOUNT_CREATED_EMAIL_FAILED_STATUS
        ) {
          navigation.navigate(Paths.VerifyEmail, {
            email: values.email,
            message: toErrorMessage(
              error,
              t('screen_verify_email.registerEmailFailed'),
            ),
          });
          return;
        }
        setErrorMessage(
          error instanceof AuthApiError && error.status === INVALID_INPUT_STATUS
            ? t('screen_register.invalidDetails')
            : toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)),
        );
      },
      onSuccess: () => {
        navigation.navigate(Paths.VerifyEmail, { email: values.email });
      },
    });
  });

  const goBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate(Paths.Landing);
  }, [navigation]);

  return (
    <AuthTemplate
      footer={
        <Button
          fullWidth
          label={t('screen_register.submit')}
          loading={register.isPending}
          onPress={() => {
            void onSubmit();
          }}
          shape="pill"
          size="lg"
          testID="register-submit"
          variant="primary"
        />
      }
      onBack={goBack}
      subtitle={t('screen_register.subtitle')}
      title={t('screen_register.title')}
    >
      <FormInput
        control={control}
        label={t('screen_register.fullNameLabel')}
        name="fullName"
        placeholder={t('screen_register.fullNamePlaceholder')}
        size="lg"
        testID="register-full-name"
        textContentType="name"
      />

      <FormInput
        autoCapitalize="none"
        autoComplete="email"
        control={control}
        keyboardType="email-address"
        label={t('screen_register.emailLabel')}
        name="email"
        placeholder={t('screen_register.emailPlaceholder')}
        size="lg"
        testID="register-email"
        textContentType="emailAddress"
      />

      <FormInput
        autoComplete="new-password"
        control={control}
        label={t('screen_register.passwordLabel')}
        name="password"
        password
        placeholder={t('screen_register.passwordPlaceholder')}
        size="lg"
        testID="register-password"
      />

      <FormCheckbox
        alignTop
        control={control}
        label={t('screen_register.termsAccessible')}
        labelNode={
          <RichText
            color="textSupporting"
            segments={[
              { text: t('screen_register.termsPrefix') },
              {
                color: 'textPrimary',
                text: t('screen_register.termsConditions'),
                variant: 'label',
              },
              { text: t('screen_register.termsConjunction') },
              {
                color: 'textPrimary',
                text: t('screen_register.termsPrivacy'),
                variant: 'label',
              },
            ]}
            style={{ flexShrink: 1 }}
            variant="bodySmall"
          />
        }
        name="acceptedTerms"
        testID="register-terms"
      />

      {errorMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          color="statusDanger"
          testID="register-error"
          variant="bodySmall"
        >
          {errorMessage}
        </Text>
      ) : undefined}
    </AuthTemplate>
  );
}

export default Register;
