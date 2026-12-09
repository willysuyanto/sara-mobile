import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '@/components/atoms';

export type QuickReply = {
  disabled?: boolean;
  filled?: boolean;
  id: string;
  label: string;
  onPress: () => void;
  selected?: boolean;
};
type Properties = {
  readonly indented?: boolean;
  readonly replies: readonly QuickReply[];
};
const AGENT_INDENT = 36;
const DISABLED_OPACITY = 0.5;

function QuickReplies({ indented = true, replies }: Properties) {
  const { colors, components, gutters, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        gutters.gap_8,
        { flexWrap: 'wrap', paddingLeft: indented ? AGENT_INDENT : 0 },
      ]}
      testID="planner-quick-replies"
    >
      {replies.map((reply) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: reply.disabled ?? false }}
          disabled={reply.disabled}
          hitSlop={5}
          key={reply.id}
          onPress={() => {
            reply.onPress();
          }}
          style={[
            components.elevation1,
            gutters.paddingHorizontal_12,
            gutters.paddingVertical_8,
            {
              backgroundColor: reply.filled
                ? colors.actionPrimary
                : reply.selected
                  ? colors.bgSubtle
                  : colors.bgSurface,
              borderColor:
                reply.filled || reply.selected
                  ? colors.actionPrimary
                  : colors.borderControl,
              borderRadius: 1000,
              borderWidth: 1,
              opacity: reply.disabled ? DISABLED_OPACITY : 1,
            },
          ]}
          testID={`planner-reply-${reply.id}`}
        >
          <Text
            color={
              reply.filled
                ? 'actionOnPrimary'
                : reply.selected
                  ? 'actionPrimary'
                  : 'textPrimary'
            }
            variant="caption"
          >
            {reply.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default QuickReplies;
