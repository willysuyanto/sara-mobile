import type { ImageSourcePropType } from 'react-native';

import { Image, View } from 'react-native';

import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import Text from '@/components/atoms/Text/Text';

type Properties = {
  readonly accessibilityLabel?: string;
  readonly initials: string;
  readonly size?: 'lg' | 'md' | 'sm' | 'xl';
  readonly source?: ImageSourcePropType;
};

const SIZES = {
  lg: sizes.avatarLarge,
  md: sizes.avatarMedium,
  sm: sizes.avatarSmall,
  xl: sizes.avatarXLarge,
};

function Avatar({
  accessibilityLabel = undefined,
  initials,
  size = 'md',
  source = undefined,
}: Properties) {
  const { borders, colors, layout } = useTheme();
  const style = {
    ...borders.rounded_1000,
    height: SIZES[size],
    width: SIZES[size],
  };

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? initials}
      accessible
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        style,
        { backgroundColor: colors.actionPrimary, overflow: 'hidden' },
      ]}
    >
      {source ? (
        <Image source={source} style={style} />
      ) : (
        <Text color="actionOnPrimary" variant="label">
          {initials}
        </Text>
      )}
    </View>
  );
}

export default Avatar;
