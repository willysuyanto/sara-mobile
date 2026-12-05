import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import Text from '@/components/atoms/Text/Text';

export type BadgeTone = 'danger' | 'info' | 'neutral' | 'success' | 'warning';

type Properties = {
  readonly icon?: LucideIconName;
  readonly label: string;
  readonly tone?: BadgeTone;
};

const COLORS = {
  danger: 'statusDanger',
  info: 'statusInfo',
  neutral: 'textSecondary',
  success: 'statusSuccess',
  warning: 'statusWarningText',
} as const;

function Badge({ icon = undefined, label, tone = 'neutral' }: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const color = colors[COLORS[tone]];

  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        gutters.gap_4,
        gutters.paddingHorizontal_8,
        borders.rounded_1000,
        {
          alignSelf: 'flex-start',
          backgroundColor: colors.bgSurface,
          borderColor: color,
          borderWidth: 1,
          minHeight: sizes.iconLarge,
        },
      ]}
    >
      {icon ? (
        <Lucide
          accessible={false}
          color={color}
          name={icon}
          size={sizes.iconSmall}
        />
      ) : undefined}
      <Text color={color} variant="caption">
        {label}
      </Text>
    </View>
  );
}

export default Badge;
