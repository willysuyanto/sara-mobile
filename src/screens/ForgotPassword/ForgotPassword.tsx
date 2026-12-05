import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { forgotPasswordSchema } from '@/hooks/domain/auth/schema';
import { useZodForm } from '@/hooks/form';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { Button, Text } from '@/components/atoms';
import { FormInput } from '@/components/molecules';
import { AuthTemplate } from '@/components/templates';

const GENERIC_ERROR_MESSAGE = 'common_error';

const toErrorMessage = (error: unknown, fallback: string) =>
  error instanceof AuthApiError &&
  error.message &&
  error.message !== GENERIC_ERROR_MESSAGE
    ? error.message
    : fallback;

function ForgotPassword({ navigation }: RootScreenProps<Paths.ForgotPassword>) {
  const { t } = useTranslation();
  const { useForgotPassword } = useAuth();
  const forgotPassword = useForgotPassword();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [statusMessage, setStatusMessage] = useState<string>();

  const { control, handleSubmit } = useZodForm(forgotPasswordSchema, {
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit((values) => {
    setErrorMessage(undefined);
    setStatusMessage(undefined);
    forgotPassword.mutate(values, {
      onError: (error) => {
        setErrorMessage(toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)));
      },
      onSuccess: (result) => {
        setStatusMessage(
          result.message || t('screen_forgot_password.successFallback'),
        );
      },
    });
  });

  const backToLogin = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate(Paths.Login);
  }, [navigation]);

  return (
    <AuthTemplate
      footer={
        <>
          <Button
            fullWidth
            label={t('screen_forgot_password.submit')}
            loading={forgotPassword.isPending}
            onPress={() => {
              void onSubmit();
            }}
            shape="pill"
            size="lg"
            testID="forgot-password-submit"
            variant="primary"
          />

          <Button
            fullWidth
            label={t('screen_forgot_password.backToLogin')}
            onPress={backToLogin}
            shape="pill"
            size="md"
            testID="forgot-password-back"
            variant="tertiary"
          />
        </>
      }
      onBack={backToLogin}
      subtitle={t('screen_forgot_password.subtitle')}
      title={t('screen_forgot_password.title')}
    >
      <FormInput
        autoCapitalize="none"
        autoComplete="email"
        control={control}
        keyboardType="email-address"
        label={t('screen_forgot_password.emailLabel')}
        name="email"
        placeholder={t('screen_forgot_password.emailPlaceholder')}
        size="lg"
        testID="forgot-password-email"
        textContentType="emailAddress"
      />

      <Text color="textSupporting" variant="bodySmall">
        {t('screen_forgot_password.hint')}
      </Text>

      {errorMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          color="statusDanger"
          testID="forgot-password-error"
          variant="bodySmall"
        >
          {errorMessage}
        </Text>
      ) : undefined}

      {statusMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          color="textSupporting"
          testID="forgot-password-status"
          variant="bodySmall"
        >
          {statusMessage}
        </Text>
      ) : undefined}
    </AuthTemplate>
  );
}

export default ForgotPassword;
