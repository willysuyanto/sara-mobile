import { Lucide } from '@react-native-vector-icons/lucide/static';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

type Properties = {
  readonly busy?: boolean;
  readonly done?: boolean;
  readonly onPress?: () => void;
  readonly onToggle?: () => void;
  readonly reminded?: boolean;
  readonly time: string;
  readonly title: string;
};

const CHECKBOX_SIZE = 24;
const CHECK_SIZE = 14;
const META_ICON_SIZE = 16;
const CHECKBOX_BORDER = 1.5;
const TOGGLE_HIT_SLOP = 8;
const CHEVRON_SIZE = 20;

function ActivityCard({
  busy = false,
  done = false,
  onPress = undefined,
  onToggle = undefined,
  reminded = false,
  time,
  title,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole={onPress === undefined ? undefined : 'button'}
      onPress={onPress}
      style={({ pressed }) => [
        layout.row,
        layout.itemsCenter,
        gutters.gap_12,
        gutters.padding_16,
        {
          backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
          minHeight: 80,
        },
      ]}
    >
      <Pressable
        accessibilityLabel={title}
        accessibilityRole="checkbox"
        accessibilityState={{
          busy,
          checked: done,
          disabled: busy || onToggle === undefined,
        }}
        disabled={busy || onToggle === undefined}
        hitSlop={TOGGLE_HIT_SLOP}
        onPress={(event?: GestureResponderEvent) => {
          event?.stopPropagation();
          onToggle?.();
        }}
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          borders.rounded_8,
          {
            backgroundColor: done ? colors.actionPrimary : colors.bgSurface,
            borderColor: done ? colors.actionPrimary : colors.borderControl,
            borderWidth: CHECKBOX_BORDER,
            height: CHECKBOX_SIZE,
            width: CHECKBOX_SIZE,
          },
        ]}
        testID="activity-checkbox"
      >
        {done ? (
          <Lucide
            accessible={false}
            color={colors.actionOnPrimary}
            name="check"
            size={CHECK_SIZE}
          />
        ) : undefined}
      </Pressable>

      <View style={[layout.flex_1, gutters.gap_4]}>
        <Text
          color={done ? 'textMuted' : 'textPrimary'}
          variant={done ? 'completedItem' : 'heading4'}
        >
          {title}
        </Text>
        <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
          <Text color="textSupporting" variant="bodySmall">
            {time}
          </Text>
          {reminded ? (
            <Lucide
              accessible={false}
              color={colors.textSupporting}
              name="bell"
              size={META_ICON_SIZE}
            />
          ) : undefined}
        </View>
      </View>

      <Lucide
        accessible={false}
        color={colors.textMuted}
        name="chevron-right"
        size={CHEVRON_SIZE}
      />
    </Pressable>
  );
}

export default ActivityCard;
import type { GestureResponderEvent } from 'react-native';
