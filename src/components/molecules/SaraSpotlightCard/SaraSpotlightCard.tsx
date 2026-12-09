import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Button, Text } from '@/components/atoms';

type Properties = {
  readonly onPress: () => void;
};

const SPOT_SIZE = 96;
const EYEBROW_PADDING_HORIZONTAL = 12;
const EYEBROW_PADDING_VERTICAL = 4;

function SaraSpotlightCard({ onPress }: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View
      style={[
        borders.rounded_24,
        {
          backgroundColor: colors.actionPrimary,
          overflow: 'hidden',
        },
      ]}
      testID="sara-spotlight-card"
    >
      <AssetByVariant
        accessible={false}
        path="botanical-waves"
        resizeMode="cover"
        style={{
          bottom: 0,
          height: 160,
          left: 0,
          opacity: 0.4,
          position: 'absolute',
          width: '100%',
        }}
        testID="sara-spotlight-background"
        variantOverride="dark"
      />

      <View
        style={[gutters.padding_20, gutters.gap_16]}
        testID="sara-spotlight-content"
      >
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyBetween,
            gutters.gap_12,
          ]}
        >
          <View style={[layout.flex_1, gutters.gap_8]}>
            <View
              style={[
                layout.row,
                layout.itemsCenter,
                borders.rounded_1000,
                {
                  alignSelf: 'flex-start',
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  paddingHorizontal: EYEBROW_PADDING_HORIZONTAL,
                  paddingVertical: EYEBROW_PADDING_VERTICAL,
                },
              ]}
            >
              <Text color="brandFold" variant="caption">
                {t('main_flow.dashboard.spotlightEyebrow')}
              </Text>
            </View>

            <Text color="actionOnPrimary" variant="heading2">
              {t('main_flow.dashboard.spotlightTitle')}
            </Text>

            <Text color="brandFold" variant="bodySmall">
              {t('main_flow.dashboard.spotlightBody')}
            </Text>
          </View>

          <AssetByVariant
            accessible={false}
            path="planner-spot"
            resizeMode="contain"
            style={{ height: SPOT_SIZE, width: SPOT_SIZE }}
          />
        </View>

        <Button
          fullWidth
          label={t('main_flow.dashboard.spotlightCta')}
          leadingIcon={
            <Lucide
              accessible={false}
              color={colors.actionPrimary}
              name="sparkles"
              size={20}
            />
          }
          onPress={onPress}
          shape="pill"
          variant="secondary"
        />
      </View>
    </View>
  );
}

export default SaraSpotlightCard;
