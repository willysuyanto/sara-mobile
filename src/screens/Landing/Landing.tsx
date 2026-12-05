import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import { AssetByVariant, BrandLogo, Button, Text } from '@/components/atoms';
import { SafeScreen } from '@/components/templates';

const ILLUSTRATION_HEIGHT = 360;
const ILLUSTRATION_WIDTH = 390;
const SPACER_HEIGHT = 22;

function Landing({ navigation }: RootScreenProps<Paths.Landing>) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { backgrounds, gutters, layout } = useTheme();
  const illustrationHeight = (width * ILLUSTRATION_HEIGHT) / ILLUSTRATION_WIDTH;

  return (
    <SafeScreen style={backgrounds.backgroundPrimary}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View
          style={[
            layout.row,
            gutters.paddingHorizontal_24,
            gutters.paddingTop_16,
          ]}
        >
          <BrandLogo size="sm" />
        </View>

        <AssetByVariant
          accessible={false}
          path="landing-illustration"
          resizeMode="cover"
          style={{
            height: illustrationHeight,
            width: '100%',
          }}
        />

        <View
          style={[
            layout.flex_1,
            gutters.paddingHorizontal_28,
            gutters.paddingTop_24,
            gutters.paddingBottom_16,
            gutters.gap_12,
          ]}
        >
          <Text accessibilityRole="header" variant="display">
            {t('screen_landing.heading')}
          </Text>

          <Text color="textSupporting" variant="body">
            {t('screen_landing.body')}
          </Text>

          <View style={{ flexGrow: 1, minHeight: SPACER_HEIGHT }} />

          <Button
            fullWidth
            label={t('screen_landing.register')}
            onPress={() => {
              navigation.navigate(Paths.Register);
            }}
            shape="pill"
            size="lg"
            testID="landing-register"
            variant="primary"
          />

          <Button
            fullWidth
            label={t('screen_landing.login')}
            onPress={() => {
              navigation.navigate(Paths.Login);
            }}
            shape="pill"
            size="md"
            testID="landing-login"
            variant="secondary"
          />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

export default Landing;
