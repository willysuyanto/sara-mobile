import { useTranslation } from 'react-i18next';

import { AuthApiError } from '@/hooks/domain/auth/authService';

import { Text } from '@/components/atoms';

function ActivityError({ error }: { readonly error: unknown }) {
  const { t } = useTranslation();
  if (!error) return undefined;
  return (
    <Text
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      color="statusDanger"
      variant="bodySmall"
    >
      {error instanceof AuthApiError && error.message !== 'common_error'
        ? error.message
        : t('common_error')}
    </Text>
  );
}

export default ActivityError;
