import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@/hooks/domain/auth/schema';
import type { ForgotPasswordPayload } from '@/hooks/domain/auth/schema';
import { useZodForm } from '@/hooks/form';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { Button, Text } from '@/components/atoms';
import { FormInput, FormOtpInput } from '@/components/molecules';
import { AuthTemplate } from '@/components/templates';

const GENERIC_ERROR_MESSAGE = 'common_error';
const ONE_SECOND = 1000;
const RESEND_COOLDOWN_SECONDS = 60;
const EMPTY_PASSWORD_VALUES = {
  confirmPassword: '',
  email: '',
  newPassword: '',
  resetToken: '',
};

type RecoveryStep = 'code' | 'complete' | 'email' | 'password';

const toErrorMessage = (error: unknown, fallback: string) =>
  error instanceof AuthApiError &&
  error.message &&
  error.message !== GENERIC_ERROR_MESSAGE
    ? error.message
    : fallback;

function ForgotPassword({ navigation }: RootScreenProps<Paths.ForgotPassword>) {
  const { t } = useTranslation();
  const { useForgotPassword, useResetPassword, useVerifyResetOtp } = useAuth();
  const forgotPassword = useForgotPassword();
  const verifyResetOtp = useVerifyResetOtp();
  const resetPassword = useResetPassword();
  const [step, setStep] = useState<RecoveryStep>('email');
  const [errorMessage, setErrorMessage] = useState<string>();
  const [statusMessage, setStatusMessage] = useState<string>();
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const isPending =
    forgotPassword.isPending ||
    verifyResetOtp.isPending ||
    resetPassword.isPending;

  const { control, handleSubmit } = useZodForm(forgotPasswordSchema, {
    defaultValues: { email: '' },
  });
  const verificationForm = useZodForm(verifyEmailSchema, {
    defaultValues: { code: '', email: '' },
  });
  const passwordForm = useZodForm(resetPasswordSchema, {
    defaultValues: EMPTY_PASSWORD_VALUES,
  });

  useEffect(() => {
    if (secondsRemaining <= 0) return undefined;
    const timeout = setTimeout(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1));
    }, ONE_SECOND);
    return () => {
      clearTimeout(timeout);
    };
  }, [secondsRemaining]);

  const requestCode = (values: ForgotPasswordPayload) => {
    if (isPending) return;
    setErrorMessage(undefined);
    setStatusMessage(undefined);
    forgotPassword.mutate(values, {
      onError: (error) => {
        setErrorMessage(toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)));
      },
      onSuccess: (result) => {
        verificationForm.reset({ code: '', email: values.email });
        setStep('code');
        setSecondsRemaining(RESEND_COOLDOWN_SECONDS);
        setStatusMessage(
          result.message || t('screen_forgot_password.successFallback'),
        );
      },
    });
  };

  const verifyCode = verificationForm.handleSubmit((values) => {
    if (isPending) return;
    setErrorMessage(undefined);
    setStatusMessage(undefined);
    verifyResetOtp.mutate(values, {
      onError: (error) => {
        setErrorMessage(toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)));
      },
      onSuccess: ({ resetToken }) => {
        passwordForm.reset({
          confirmPassword: '',
          email: values.email,
          newPassword: '',
          resetToken,
        });
        setStep('password');
      },
    });
  });

  const submitPassword = passwordForm.handleSubmit((values) => {
    if (isPending) return;
    setErrorMessage(undefined);
    resetPassword.mutate(values, {
      onError: (error) => {
        setErrorMessage(toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)));
      },
      onSuccess: () => {
        passwordForm.reset(EMPTY_PASSWORD_VALUES);
        resetPassword.reset();
        verifyResetOtp.reset();
        verificationForm.reset({ code: '', email: values.email });
        setStatusMessage(t('screen_forgot_password.resetSuccess'));
        setStep('complete');
      },
    });
  });

  const onSubmit =
    step === 'email'
      ? handleSubmit(requestCode)
      : step === 'code'
        ? verifyCode
        : submitPassword;

  const backToLogin = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate(Paths.Login);
  }, [navigation]);

  const finishRecovery = () => {
    navigation.reset({
      index: 0,
      routes: [
        {
          name: Paths.Login,
          params: { email: verificationForm.getValues('email') },
        },
      ],
    });
  };

  const restartRecovery = () => {
    passwordForm.reset(EMPTY_PASSWORD_VALUES);
    resetPassword.reset();
    verifyResetOtp.reset();
    setErrorMessage(undefined);
    setStatusMessage(undefined);
    setStep('email');
  };

  const submitLabel =
    step === 'email'
      ? t('screen_forgot_password.submit')
      : step === 'code'
        ? t('screen_verify_email.submit')
        : step === 'password'
          ? t('screen_forgot_password.resetSubmit')
          : t('screen_forgot_password.backToLogin');
  const title =
    step === 'code'
      ? t('screen_verify_email.title')
      : step === 'password'
        ? t('screen_forgot_password.resetTitle')
        : step === 'complete'
          ? t('screen_forgot_password.completeTitle')
          : t('screen_forgot_password.title');
  const subtitle =
    step === 'code'
      ? t('screen_verify_email.sentTo', {
          email: verificationForm.getValues('email'),
        })
      : step === 'password'
        ? t('screen_forgot_password.resetSubtitle')
        : step === 'complete'
          ? t('screen_forgot_password.resetSuccess')
          : t('screen_forgot_password.subtitle');

  return (
    <AuthTemplate
      footer={
        <>
          <Button
            fullWidth
            label={submitLabel}
            loading={isPending}
            onPress={() => {
              if (step === 'complete') finishRecovery();
              else void onSubmit();
            }}
            shape="pill"
            size="lg"
            testID="forgot-password-submit"
            variant="primary"
          />

          {step === 'complete' ? undefined : (
            <Button
              disabled={isPending}
              fullWidth
              label={
                step === 'password'
                  ? t('screen_forgot_password.restart')
                  : t('screen_forgot_password.backToLogin')
              }
              onPress={step === 'password' ? restartRecovery : backToLogin}
              shape="pill"
              size="md"
              testID="forgot-password-back"
              variant="tertiary"
            />
          )}
        </>
      }
      onBack={step === 'complete' ? finishRecovery : backToLogin}
      subtitle={subtitle}
      title={title}
    >
      {step === 'email' ? (
        <>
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
        </>
      ) : undefined}

      {step === 'code' ? (
        <>
          <FormOtpInput
            accessibilityLabel={t('screen_verify_email.codeLabel')}
            control={verificationForm.control}
            name="code"
            testID="forgot-password-code"
          />
          <Button
            disabled={isPending || secondsRemaining > 0}
            label={
              secondsRemaining > 0
                ? t('screen_verify_email.resendCountdown', {
                    seconds: secondsRemaining,
                  })
                : t('screen_verify_email.resend')
            }
            onPress={() => {
              if (secondsRemaining === 0)
                requestCode({ email: verificationForm.getValues('email') });
            }}
            testID="forgot-password-resend"
            variant="tertiary"
          />
        </>
      ) : undefined}

      {step === 'password' ? (
        <>
          <FormInput
            autoComplete="new-password"
            control={passwordForm.control}
            label={t('screen_forgot_password.newPassword')}
            name="newPassword"
            password
            size="lg"
            testID="forgot-password-new-password"
          />
          <FormInput
            autoComplete="new-password"
            control={passwordForm.control}
            label={t('screen_forgot_password.confirmPassword')}
            name="confirmPassword"
            password
            size="lg"
            testID="forgot-password-confirm-password"
          />
        </>
      ) : undefined}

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

      {statusMessage && step !== 'complete' ? (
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
