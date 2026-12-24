import { useTranslation } from 'react-i18next';
import { Image, TextInput, View } from 'react-native';

import { useTheme } from '@/theme';
import { textStyles } from '@/theme/tokens';

import { IconButton, Text } from '@/components/atoms';

type Properties = {
  readonly attachment?: { name: string; previewUri?: string };
  readonly disabled?: boolean;
  readonly listening?: boolean;
  readonly listeningText?: string;
  readonly onAttach?: () => void;
  readonly onChangeText: (value: string) => void;
  readonly onImage?: () => void;
  readonly onRemoveAttachment?: () => void;
  readonly onSend: () => void;
  readonly onVoice?: () => void;
  readonly placeholder: string;
  readonly value: string;
  readonly variant?: 'chat' | 'landing';
};
const INPUT_MIN_HEIGHT = 24;
const INPUT_MAX_HEIGHT = 144;
const MAX_MESSAGE_LENGTH = 4096;
const THUMBNAIL_SIZE = 40;

function ChatComposer({
  attachment = undefined,
  disabled = false,
  listening = false,
  listeningText = undefined,
  onAttach = undefined,
  onChangeText,
  onImage = undefined,
  onRemoveAttachment = undefined,
  onSend,
  onVoice = undefined,
  placeholder,
  value,
  variant = 'landing',
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, components, gutters, layout } = useTheme();
  return (
    <View
      style={[
        borders.rounded_24,
        gutters.paddingHorizontal_16,
        gutters.paddingTop_16,
        gutters.paddingBottom_12,
        gutters.gap_12,
        components.elevation1,
        {
          backgroundColor: colors.bgSurface,
          borderColor: listening
            ? colors.actionPrimary
            : variant === 'chat'
              ? colors.borderSubtle
              : colors.borderControl,
          borderWidth: 1,
        },
      ]}
      testID="planner-composer"
    >
      {attachment ? (
        <View
          style={[layout.row, layout.itemsCenter, gutters.gap_8]}
          testID="planner-selected-media"
        >
          {attachment.previewUri ? (
            <Image
              accessible={false}
              source={{ uri: attachment.previewUri }}
              style={{
                borderRadius: 8,
                height: THUMBNAIL_SIZE,
                width: THUMBNAIL_SIZE,
              }}
            />
          ) : undefined}
          <Text numberOfLines={2} style={layout.flex_1} variant="caption">
            {attachment.name}
          </Text>
          <IconButton
            accessibilityLabel={t('planning.media.remove')}
            disabled={disabled || listening}
            icon="x"
            onPress={onRemoveAttachment}
            size="sm"
            variant="tertiary"
          />
        </View>
      ) : undefined}
      <View>
        {!value && !listening ? (
          <View
            pointerEvents="none"
            style={{ left: 0, position: 'absolute', right: 0, top: 0 }}
          >
            <Text
              accessible={false}
              color={variant === 'chat' ? 'textMuted' : 'textPlaceholder'}
              numberOfLines={1}
              testID="planner-placeholder"
              variant="body"
            >
              {placeholder}
            </Text>
          </View>
        ) : undefined}
        <TextInput
          accessibilityLabel={placeholder}
          editable={!disabled && !listening}
          maxLength={MAX_MESSAGE_LENGTH}
          multiline
          onChangeText={onChangeText}
          selectionColor={colors.actionPrimary}
          style={[
            textStyles.body,
            {
              color: colors.textPrimary,
              maxHeight: INPUT_MAX_HEIGHT,
              minHeight: INPUT_MIN_HEIGHT,
              padding: 0,
              textAlignVertical: 'top',
            },
          ]}
          testID="planner-input"
          value={
            listening
              ? (listeningText ??
                t('planning.composer.listening', { text: value }))
              : value
          }
        />
      </View>
      <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
        <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
          <IconButton
            accessibilityLabel={t('planning.composer.attach')}
            disabled={disabled || listening || !onAttach}
            icon="paperclip"
            onPress={onAttach}
            shape="circle"
            size="sm"
            variant="soft"
          />
          <IconButton
            accessibilityLabel={t('planning.composer.image')}
            disabled={disabled || listening || !onImage}
            icon="image"
            onPress={onImage}
            shape="circle"
            size="sm"
            variant="soft"
          />
          <IconButton
            accessibilityLabel={t(
              listening ? 'planning.composer.stop' : 'planning.composer.voice',
            )}
            disabled={disabled || !onVoice}
            icon={listening ? 'square' : 'mic'}
            onPress={onVoice}
            shape="circle"
            size="sm"
            variant={listening ? 'primary' : 'soft'}
          />
        </View>
        <IconButton
          accessibilityLabel={t('planning.composer.send')}
          disabled={disabled || listening || (!value.trim() && !attachment)}
          icon="arrow-up"
          onPress={onSend}
          shape="circle"
          size="sm"
          variant="primary"
        />
      </View>
    </View>
  );
}

export default ChatComposer;
