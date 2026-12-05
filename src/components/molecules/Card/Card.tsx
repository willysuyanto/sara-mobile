import type { ViewProps } from 'react-native';

import { View } from 'react-native';

import { useTheme } from '@/theme';

type Properties = { readonly tone?: 'accent' | 'default' } & ViewProps;

function Card({
  children = undefined,
  style = undefined,
  tone = 'default',
  ...props
}: Properties) {
  const { borders, colors, gutters } = useTheme();

  return (
    <View
      {...props}
      style={[
        borders.rounded_16,
        gutters.padding_20,
        gutters.gap_8,
        {
          backgroundColor:
            tone === 'accent' ? colors.bgSubtle : colors.bgSurface,
          borderColor: colors.borderSubtle,
          borderWidth: tone === 'accent' ? 0 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export default Card;
