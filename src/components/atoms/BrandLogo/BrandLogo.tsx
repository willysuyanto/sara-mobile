import { View } from 'react-native';

import { useTheme } from '@/theme';

import BrandSymbol from '@/components/atoms/BrandSymbol/BrandSymbol';
import Text from '@/components/atoms/Text/Text';

type Properties = {
  readonly size?: 'lg' | 'md' | 'sm';
  readonly tone?: 'monochrome' | 'primary' | 'reversed';
};

const SIZES = { lg: 56, md: 36, sm: 28 } as const;
const TYPE_SIZES = { lg: 44, md: 32, sm: 24 } as const;
const LINE_HEIGHTS = { lg: 48, md: 36, sm: 28 } as const;
const TRACKING = 0.02;

function BrandLogo({ size = 'md', tone = 'primary' }: Properties) {
  const { gutters, layout } = useTheme();
  const color =
    tone === 'reversed'
      ? 'brandReversed'
      : tone === 'monochrome'
        ? 'brandMonochrome'
        : 'actionPrimary';

  return (
    <View
      accessibilityLabel="SARA"
      accessible
      style={[
        layout.row,
        layout.itemsCenter,
        size === 'lg'
          ? gutters.gap_16
          : size === 'sm'
            ? gutters.gap_8
            : gutters.gap_12,
      ]}
    >
      <BrandSymbol size={SIZES[size]} tone={tone} />
      <Text
        color={color}
        style={{
          fontSize: TYPE_SIZES[size],
          letterSpacing: TYPE_SIZES[size] * TRACKING,
          lineHeight: LINE_HEIGHTS[size],
        }}
        variant="wordmark"
      >
        SARA
      </Text>
    </View>
  );
}

export default BrandLogo;
