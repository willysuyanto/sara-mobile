import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useAuth } from '@/hooks';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { verifyEmailSchema } from '@/hooks/domain/auth/schema';
import { useZodForm } from '@/hooks/form';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import { AssetByVariant, Button, Text } from '@/components/atoms';
import { FormOtpInput } from '@/components/molecules';
import { AuthTemplate } from '@/components/templates';

const EMAIL_PILL_HEIGHT = 40;
const ILLUSTRATION_HEIGHT = 180;
const ILLUSTRATION_WIDTH = 224;
const ONE_SECOND = 1000;
const RESEND_COOLDOWN_SECONDS = 60;
const RESEND_HIT_SLOP = 8;
const GENERIC_ERROR_MESSAGE = 'common_error';

const toErrorMessage = (error: unknown, fallback: string) =>
  error instanceof AuthApiError &&
  error.message &&
  error.message !== GENERIC_ERROR_MESSAGE
    ? error.message
    : fallback;

function VerifyEmail({
  navigation,
  route,
}: RootScreenProps<Paths.VerifyEmail>) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();
  const { useResendOtp, useVerifyEmail } = useAuth();
  const verifyEmail = useVerifyEmail();
  const resendOtp = useResendOtp();
  const { email, message } = route.params;
  const [errorMessage, setErrorMessage] = useState<string>();
  const [statusMessage, setStatusMessage] = useState<string | undefined>(
    message,
  );
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const isPending = verifyEmail.isPending || resendOtp.isPending;
  const isResendDisabled = isPending || secondsRemaining > 0;

  useEffect(() => {
    if (secondsRemaining <= 0) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1));
    }, ONE_SECOND);
    return () => {
      clearTimeout(timeout);
    };
  }, [secondsRemaining]);

  const { control, handleSubmit } = useZodForm(verifyEmailSchema, {
    defaultValues: { code: '', email },
  });

  const onSubmit = handleSubmit((values) => {
    setErrorMessage(undefined);
    setStatusMessage(undefined);
    verifyEmail.mutate(values, {
      onError: (error) => {
        setErrorMessage(toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)));
      },
      onSuccess: () => {
        navigation.reset({
          index: 0,
          routes: [{ name: Paths.Login, params: { email: values.email } }],
        });
      },
    });
  });

  const onResend = () => {
    if (isResendDisabled) {
      return;
    }
    setErrorMessage(undefined);
    setStatusMessage(undefined);
    resendOtp.mutate(
      { email },
      {
        onError: (error) => {
          setErrorMessage(toErrorMessage(error, t(GENERIC_ERROR_MESSAGE)));
        },
        onSuccess: (result) => {
          setStatusMessage(
            result.message || t('screen_verify_email.resendFallback'),
          );
          setSecondsRemaining(RESEND_COOLDOWN_SECONDS);
        },
      },
    );
  };

  const goBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate(Paths.Login, { email });
  }, [email, navigation]);

  const resendLabel =
    secondsRemaining > 0
      ? t('screen_verify_email.resendCountdown', {
          seconds: secondsRemaining,
        })
      : t('screen_verify_email.resend');

  return (
    <AuthTemplate
      footer={
        <Button
          disabled={resendOtp.isPending}
          fullWidth
          label={t('screen_verify_email.submit')}
          loading={verifyEmail.isPending}
          onPress={() => {
            void onSubmit();
          }}
          shape="pill"
          size="lg"
          testID="verify-email-submit"
          variant="primary"
        />
      }
      illustration={
        <AssetByVariant
          accessible={false}
          path="email-verification"
          resizeMode="contain"
          style={{
            height: ILLUSTRATION_HEIGHT,
            width: ILLUSTRATION_WIDTH,
          }}
        />
      }
      onBack={goBack}
      subtitle={t('screen_verify_email.subtitle')}
      title={t('screen_verify_email.title')}
    >
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          borders.rounded_1000,
          {
            backgroundColor: colors.bgSubtle,
            minHeight: EMAIL_PILL_HEIGHT,
          },
        ]}
      >
        <Text
          color="textPrimary"
          style={{ textAlign: 'center' }}
          testID="verify-email-target"
          variant="heading4"
        >
          {email}
        </Text>
      </View>

      <FormOtpInput
        accessibilityLabel={t('screen_verify_email.codeLabel')}
        control={control}
        name="code"
        testID="verify-email-code"
      />

      <View style={[layout.itemsCenter, gutters.gap_4]}>
        <Text color="textSupporting" variant="bodySmall">
          {t('screen_verify_email.resendPrompt')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isResendDisabled }}
          disabled={isResendDisabled}
          hitSlop={RESEND_HIT_SLOP}
          onPress={onResend}
          testID="verify-email-resend"
        >
          <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
            <Text
              color={isResendDisabled ? 'textMuted' : 'actionPrimary'}
              variant="label"
            >
              {resendLabel}
            </Text>
          </View>
        </Pressable>
      </View>

      {errorMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          color="statusDanger"
          testID="verify-email-error"
          variant="bodySmall"
        >
          {errorMessage}
        </Text>
      ) : undefined}

      {statusMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          color="textSupporting"
          testID="verify-email-status"
          variant="bodySmall"
        >
          {statusMessage}
        </Text>
      ) : undefined}
    </AuthTemplate>
  );
}

export default VerifyEmail;
