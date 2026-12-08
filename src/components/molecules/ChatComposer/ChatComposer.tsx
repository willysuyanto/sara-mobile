import { TextInput, View } from 'react-native';

import { useTheme } from '@/theme';
import { textStyles } from '@/theme/tokens';

import { IconButton } from '@/components/atoms';

type Properties = {
  readonly onChangeText: (value: string) => void;
  readonly onSend: () => void;
  readonly placeholder: string;
  readonly value: string;
};

const INPUT_MIN_HEIGHT = 24;

function ChatComposer({
  onChangeText,
  onSend,
  placeholder,
  value,
}: Properties) {
  const { borders, colors, gutters, layout } = useTheme();
  const canSend = value.trim().length > 0;

  return (
    <View
      style={[
        borders.rounded_24,
        gutters.padding_12,
        gutters.gap_12,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderControl,
          borderWidth: 1,
        },
      ]}
    >
      <TextInput
        accessibilityLabel={placeholder}
        multiline
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textPlaceholder}
        selectionColor={colors.actionPrimary}
        style={[
          textStyles.body,
          {
            color: colors.textPrimary,
            minHeight: INPUT_MIN_HEIGHT,
            paddingHorizontal: 4,
            paddingVertical: 4,
            textAlignVertical: 'top',
          },
        ]}
        value={value}
      />

      <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
        <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
          <IconButton
            accessibilityLabel="Attach file"
            disabled
            icon="paperclip"
            variant="soft"
          />
          <IconButton
            accessibilityLabel="Add image"
            disabled
            icon="image"
            variant="soft"
          />
          <IconButton
            accessibilityLabel="Voice input"
            disabled
            icon="mic"
            variant="soft"
          />
        </View>

        <IconButton
          accessibilityLabel="Send plan"
          disabled={!canSend}
          icon="arrow-up"
          onPress={onSend}
          shape="circle"
          variant="primary"
        />
      </View>
    </View>
  );
}

export default ChatComposer;
