import type { LucideIconName } from '@react-native-vector-icons/lucide/static';
import type { PressableProps } from 'react-native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import { Text } from '@/components/atoms';

type Properties = {
  readonly done?: boolean;
  readonly icon?: LucideIconName;
  readonly meta?: string;
  readonly subtitle?: string;
  readonly title: string;
} & Omit<PressableProps, 'children' | 'style'>;

function ListItem({
  disabled = false,
  done = false,
  icon = undefined,
  meta = undefined,
  subtitle = undefined,
  title,
  ...props
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <Pressable
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? title}
      accessibilityRole={props.onPress ? 'button' : undefined}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed }) => [
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.paddingHorizontal_16,
        gutters.paddingVertical_12,
        borders.rounded_16,
        {
          backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
          borderColor: colors.borderSubtle,
          borderWidth: 1,
        },
      ]}
    >
      {icon ? (
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            borders.rounded_1000,
            {
              backgroundColor: colors.bgSubtle,
              height: sizes.avatarMedium,
              width: sizes.avatarMedium,
            },
          ]}
        >
          <Lucide
            accessible={false}
            color={colors.actionPrimary}
            name={icon}
            size={sizes.iconMedium}
          />
        </View>
      ) : undefined}
      <View style={[layout.flex_1, gutters.gap_4]}>
        <Text
          color={disabled || done ? 'textMuted' : 'textHeading'}
          variant={done ? 'completedItem' : 'heading4'}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text color="textSupporting" variant="bodySmall">
            {subtitle}
          </Text>
        ) : undefined}
      </View>
      {meta ? (
        <Text color="textMuted" variant="caption">
          {meta}
        </Text>
      ) : undefined}
      {props.onPress ? (
        <Lucide
          accessible={false}
          color={colors.textMuted}
          name="chevron-right"
          size={sizes.iconMedium}
        />
      ) : undefined}
    </Pressable>
  );
}

export default ListItem;
