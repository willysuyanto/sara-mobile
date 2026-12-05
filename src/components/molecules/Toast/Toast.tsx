import { Lucide } from '@react-native-vector-icons/lucide/static';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import { Button, Text } from '@/components/atoms';

type Properties = {
  readonly actionLabel?: string;
  readonly message: string;
  readonly onAction?: () => void;
  readonly tone?: 'danger' | 'info' | 'success';
};

const ICONS = {
  danger: 'circle-alert',
  info: 'info',
  success: 'circle-check',
} as const;
const COLORS = {
  danger: 'statusDanger',
  info: 'statusInfo',
  success: 'statusSuccess',
} as const;

function Toast({
  actionLabel = undefined,
  message,
  onAction = undefined,
  tone = 'info',
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const color = colors[COLORS[tone]];

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.paddingHorizontal_16,
        gutters.paddingVertical_12,
        borders.rounded_12,
        {
          backgroundColor: colors.bgSurface,
          borderColor: color,
          borderWidth: 1,
        },
      ]}
    >
      <Lucide
        accessible={false}
        color={color}
        name={ICONS[tone]}
        size={sizes.iconMedium}
      />
      <Text style={layout.flex_1} variant="label">
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="tertiary" />
      ) : undefined}
    </View>
  );
}

export default Toast;
