import type { PropsWithChildren, ReactNode } from 'react';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, ScrollView, View } from 'react-native';

import { useTheme } from '@/theme';

import {
  AssetByVariant,
  BrandLogo,
  IconButton,
  Text,
} from '@/components/atoms';
import { SafeScreen } from '@/components/templates';

type Properties = PropsWithChildren<{
  readonly footer?: ReactNode;
  readonly illustration?: ReactNode;
  readonly onBack?: () => void;
  readonly subtitle: string;
  readonly title: string;
}>;

const BACK_SLOT = 48;
const NAV_HEIGHT = 56;
const SPACER_HEIGHT = 32;
const WAVES_HEIGHT = 250;

function AuthTemplate({
  children = undefined,
  footer = undefined,
  illustration = undefined,
  onBack = undefined,
  subtitle,
  title,
}: Properties) {
  const { t } = useTranslation();
  const { backgrounds, gutters, layout } = useTheme();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return (
    <SafeScreen style={backgrounds.backgroundPrimary}>
      <View style={layout.flex_1}>
        <AssetByVariant
          accessible={false}
          path="botanical-waves"
          resizeMode="cover"
          style={{
            bottom: 0,
            height: WAVES_HEIGHT,
            left: 0,
            position: 'absolute',
            width: '100%',
          }}
        />

        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardHeight }}
          keyboardShouldPersistTaps="always"
        >
          <View
            style={[
              layout.row,
              layout.itemsCenter,
              gutters.paddingHorizontal_16,
              { height: NAV_HEIGHT },
            ]}
          >
            <View style={[layout.itemsStart, { width: BACK_SLOT }]}>
              {onBack ? (
                <IconButton
                  accessibilityLabel={t('common_back')}
                  icon="chevron-left"
                  onPress={onBack}
                  shape="circle"
                  testID="auth-back"
                  variant="soft"
                />
              ) : undefined}
            </View>

            <View style={[layout.flex_1, layout.itemsCenter]}>
              <BrandLogo size="sm" />
            </View>

            <View style={{ width: BACK_SLOT }} />
          </View>

          {illustration ? (
            <View style={[layout.itemsCenter, gutters.paddingVertical_4]}>
              {illustration}
            </View>
          ) : undefined}

          <View
            style={[
              gutters.paddingHorizontal_28,
              gutters.paddingBottom_16,
              gutters.paddingTop_24,
              gutters.gap_12,
            ]}
          >
            <Text accessibilityRole="header" variant="heading1">
              {title}
            </Text>
            <Text color="textSupporting" variant="body">
              {subtitle}
            </Text>
          </View>

          <View
            style={[
              gutters.paddingHorizontal_28,
              gutters.paddingTop_8,
              gutters.gap_16,
            ]}
          >
            {children}
          </View>

          <View style={{ flexGrow: 1, minHeight: SPACER_HEIGHT }} />

          {footer ? (
            <View
              style={[
                gutters.paddingHorizontal_28,
                gutters.paddingBottom_32,
                gutters.gap_4,
              ]}
              testID="auth-footer"
            >
              {footer}
            </View>
          ) : undefined}
        </ScrollView>
      </View>
    </SafeScreen>
  );
}

export default AuthTemplate;
