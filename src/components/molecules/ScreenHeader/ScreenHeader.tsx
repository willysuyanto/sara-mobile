import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import { View } from 'react-native';

import { useTheme } from '@/theme';

import { IconButton, Text } from '@/components/atoms';

type Properties = {
  readonly actionIcon?: LucideIconName;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly title: string;
};

function ScreenHeader({
  actionIcon = undefined,
  actionLabel = undefined,
  onAction = undefined,
  title,
}: Properties) {
  const { layout } = useTheme();

  return (
    <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
      <Text accessibilityRole="header" variant="heading1">
        {title}
      </Text>
      {actionIcon && onAction ? (
        <IconButton
          accessibilityLabel={actionLabel ?? title}
          icon={actionIcon}
          onPress={onAction}
          shape="circle"
          variant="soft"
        />
      ) : undefined}
    </View>
  );
}

export default ScreenHeader;
