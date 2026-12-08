import { View } from 'react-native';

import { useTheme } from '@/theme';

type Properties = {
  readonly active: number;
  readonly count: number;
};

const DOT_SIZE = 6;
const ACTIVE_WIDTH = 20;

function CarouselIndicator({ active, count }: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View
      accessibilityLabel={`${active + 1} / ${count}`}
      style={[
        layout.row,
        layout.itemsCenter,
        layout.justifyCenter,
        gutters.gap_8,
      ]}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={String(index)}
          style={[
            borders.rounded_1000,
            {
              backgroundColor:
                index === active ? colors.actionPrimary : colors.borderControl,
              height: DOT_SIZE,
              width: index === active ? ACTIVE_WIDTH : DOT_SIZE,
            },
          ]}
        />
      ))}
    </View>
  );
}

export default CarouselIndicator;
