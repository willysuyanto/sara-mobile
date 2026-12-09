import type { PropsWithChildren, ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { useTheme } from '@/theme';

import { IconButton, Text } from '@/components/atoms';
import { SafeScreen } from '@/components/templates';

type Properties = PropsWithChildren<{
  readonly footer?: ReactNode;
  readonly onBack: () => void;
  readonly title: string;
}>;
const BACK_SIZE = 44;
const APP_BAR_HEIGHT = 56;

function ActivityScreen({
  children = undefined,
  footer = undefined,
  onBack,
  title,
}: Properties) {
  const { t } = useTranslation();
  const { backgrounds, gutters, layout } = useTheme();
  return (
    <SafeScreen style={backgrounds.backgroundPrimary}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={layout.flex_1}
      >
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            gutters.paddingHorizontal_8,
            gutters.gap_8,
            { minHeight: APP_BAR_HEIGHT, paddingVertical: 6 },
          ]}
        >
          <IconButton
            accessibilityLabel={t('common_back')}
            icon="chevron-left"
            onPress={onBack}
            variant="tertiary"
          />
          <Text
            accessibilityRole="header"
            style={[layout.flex_1, { textAlign: 'center' }]}
            variant="heading4"
          >
            {title}
          </Text>
          <View style={{ width: BACK_SIZE }} />
        </View>
        <ScrollView
          contentContainerStyle={[
            gutters.paddingHorizontal_24,
            gutters.paddingTop_8,
            gutters.paddingBottom_16,
            gutters.gap_16,
            { flexGrow: 1 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        {footer ? (
          <View
            style={[
              gutters.paddingHorizontal_24,
              gutters.paddingBottom_16,
              gutters.gap_12,
            ]}
          >
            {footer}
          </View>
        ) : undefined}
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

export default ActivityScreen;
