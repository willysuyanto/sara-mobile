import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Option<T extends string> = {
  readonly label: string;
  readonly value: T;
};

type Properties<T extends string> = {
  readonly detail: string;
  readonly icon: LucideIconName;
  readonly onChange: (value: T) => void;
  readonly options: readonly Option<T>[];
  readonly title: string;
  readonly value: T;
};

const ICON_BADGE_SIZE = 40;
const SEGMENT_PADDING_HORIZONTAL = 12;
const SEGMENT_PADDING_VERTICAL = 6;

function InlineToggleRow<T extends string>({
  detail,
  icon,
  onChange,
  options,
  title,
  value,
}: Properties<T>) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.padding_16,
        { minHeight: 80 },
      ]}
    >
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          borders.rounded_12,
          {
            backgroundColor: colors.bgSubtle,
            height: ICON_BADGE_SIZE,
            width: ICON_BADGE_SIZE,
          },
        ]}
      >
        <Lucide
          accessible={false}
          color={colors.actionPrimary}
          name={icon}
          size={20}
        />
      </View>

      <View style={[layout.flex_1, gutters.gap_4]}>
        <Text variant="label">{title}</Text>
        <Text color="textSupporting" variant="bodySmall">
          {detail}
        </Text>
      </View>

      <View
        style={[
          layout.row,
          layout.itemsCenter,
          borders.rounded_1000,
          gutters.padding_2,
          { backgroundColor: colors.bgSubtle },
        ]}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={option.value}
              onPress={() => {
                onChange(option.value);
              }}
              style={[
                borders.rounded_1000,
                {
                  backgroundColor: selected
                    ? colors.actionPrimary
                    : 'transparent',
                  paddingHorizontal: SEGMENT_PADDING_HORIZONTAL,
                  paddingVertical: SEGMENT_PADDING_VERTICAL,
                },
              ]}
            >
              <Text
                color={selected ? 'actionOnPrimary' : 'textSupporting'}
                variant="caption"
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default InlineToggleRow;
