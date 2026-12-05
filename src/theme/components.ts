import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import type { ComponentTheme } from '@/theme/types/theme';

type AllStyle = {} & Record<string, ImageStyle | TextStyle | ViewStyle>;

const generateComponentStyles = ({
  backgrounds,
  colors,
  fonts,
  layout,
}: ComponentTheme) => {
  return {
    buttonCircle: {
      ...layout.justifyCenter,
      ...layout.itemsCenter,
      ...backgrounds.surfaceSecondary,
      ...fonts.textSecondary,
      borderRadius: 35,
      height: 64,
      width: 64,
    },
    circle250: {
      borderRadius: 140,
      height: 250,
      width: 250,
    },
    elevation1: {
      boxShadow: [
        { blurRadius: 12, color: '#10182010', offsetX: 0, offsetY: 4 },
      ],
    },
    elevation2: {
      boxShadow: [
        { blurRadius: 28, color: colors.shadow, offsetX: 0, offsetY: 10 },
      ],
    },
    elevation3: {},
  } as const satisfies AllStyle;
};

export default generateComponentStyles;
