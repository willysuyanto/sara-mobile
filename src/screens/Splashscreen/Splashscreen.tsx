import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { AssetByVariant, BrandLogo, Button, Text } from '@/components/atoms';

const TAGLINE_WIDTH = 342;
const WAVES_HEIGHT = 250;

function Splashscreen({
  failed,
  onRetry,
}: {
  readonly failed: boolean;
  readonly onRetry: () => void;
}) {
  const { backgrounds, colors, gutters, layout } = useTheme();
  const { t } = useTranslation();

  return (
    <SafeAreaView
      style={[layout.flex_1, backgrounds.brandBackground]}
      testID="splash-screen"
    >
      <StatusBar
        backgroundColor={colors.brandBackground}
        barStyle="light-content"
      />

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
        variantOverride="dark"
      />

      <View
        style={[
          layout.flex_1,
          layout.col,
          layout.itemsCenter,
          layout.justifyCenter,
          gutters.padding_24,
          gutters.gap_16,
        ]}
      >
        <BrandLogo size="lg" tone="reversed" />

        <Text
          color="brandReversed"
          style={{ textAlign: 'center', width: TAGLINE_WIDTH }}
          variant="body"
        >
          {t('screen_splash.tagline')}
        </Text>

        {failed ? (
          <View style={[layout.itemsCenter, gutters.gap_12]}>
            <Text accessibilityRole="alert" color="brandReversed">
              {t('common_auth.restoreError')}
            </Text>
            <Button
              label={t('common_auth.retry')}
              onPress={onRetry}
              shape="pill"
              variant="secondary"
            />
          </View>
        ) : (
          <ActivityIndicator color={colors.brandReversed} />
        )}
      </View>
    </SafeAreaView>
  );
}

export default Splashscreen;
