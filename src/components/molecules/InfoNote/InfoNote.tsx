import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Properties = {
  readonly emphasis?: boolean;
  readonly icon?: LucideIconName;
  readonly message: string;
};

function InfoNote({
  emphasis = false,
  icon = 'shield-check',
  message,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        borders.rounded_16,
        gutters.padding_16,
        gutters.gap_12,
        { backgroundColor: colors.bgSubtle },
      ]}
    >
      <Lucide
        accessible={false}
        color={colors.actionPrimary}
        name={icon}
        size={20}
      />
      <Text
        color={emphasis ? 'actionPrimary' : 'textSupporting'}
        style={layout.flex_1}
        variant={emphasis ? 'label' : 'bodySmall'}
      >
        {message}
      </Text>
    </View>
  );
}

export default InfoNote;
