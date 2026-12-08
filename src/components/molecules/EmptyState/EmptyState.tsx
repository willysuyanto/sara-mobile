import type { LucideIconName } from '@react-native-vector-icons/lucide/static';
import type { ReactNode } from 'react';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import { Text } from '@/components/atoms';

type Properties = {
  readonly action?: ReactNode;
  readonly description: string;
  readonly icon?: LucideIconName;
  readonly illustration?: ReactNode;
  readonly title: string;
};

const MARK_SIZE = 64;

function EmptyState({
  action = undefined,
  description,
  icon = 'calendar-plus',
  illustration = undefined,
  title,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View style={[layout.itemsCenter, gutters.padding_24, gutters.gap_12]}>
      {illustration ?? (
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            borders.rounded_1000,
            {
              backgroundColor: colors.bgSubtle,
              height: MARK_SIZE,
              width: MARK_SIZE,
            },
          ]}
        >
          <Lucide
            accessible={false}
            color={colors.actionPrimary}
            name={icon}
            size={sizes.iconLarge}
          />
        </View>
      )}
      <Text
        accessibilityRole="header"
        style={{ textAlign: 'center' }}
        variant="heading4"
      >
        {title}
      </Text>
      <Text
        color="textSupporting"
        style={{ textAlign: 'center' }}
        variant="body"
      >
        {description}
      </Text>
      {action}
    </View>
  );
}

export default EmptyState;
