import type { PropsWithChildren } from 'react';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '@/theme';

import { BrandSymbol, Text } from '@/components/atoms';

type Properties = PropsWithChildren<{
  readonly attachment?: 'audio' | 'document' | 'image';
  readonly attachmentName?: string;
  readonly sender: 'error' | 'sara' | 'thinking' | 'user';
  readonly text: string;
  readonly title?: string;
}>;
const AVATAR_SIZE = 28;
const MARK_SIZE = 18;
const ICON_SIZE = 16;
const BUBBLE_RADIUS = 20;

function Message({
  attachment = undefined,
  attachmentName = undefined,
  children = undefined,
  sender,
  text,
  title = undefined,
}: Properties) {
  const { colors, components, gutters, layout } = useTheme();
  const user = sender === 'user';
  const error = sender === 'error';
  return (
    <View
      accessibilityLiveRegion={user ? undefined : 'polite'}
      style={[
        layout.row,
        gutters.gap_8,
        {
          alignItems: 'flex-start',
          justifyContent: user ? 'flex-end' : 'flex-start',
        },
      ]}
      testID={`planner-message-${sender}`}
    >
      {user ? undefined : (
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            {
              backgroundColor: error
                ? colors.statusDangerSurface
                : colors.bgSubtle,
              borderRadius: 1000,
              height: AVATAR_SIZE,
              width: AVATAR_SIZE,
            },
          ]}
        >
          {error ? (
            <Lucide
              accessible={false}
              color={colors.statusDanger}
              name="circle-alert"
              size={ICON_SIZE}
            />
          ) : (
            <BrandSymbol accessible={false} size={MARK_SIZE} />
          )}
        </View>
      )}
      <View
        style={[
          gutters.paddingHorizontal_16,
          error ? gutters.paddingVertical_16 : gutters.paddingVertical_12,
          error ? gutters.gap_12 : gutters.gap_8,
          !user && components.elevation1,
          {
            backgroundColor: user
              ? colors.actionPrimary
              : error
                ? colors.statusDangerSurface
                : colors.bgSurface,
            borderBottomLeftRadius: BUBBLE_RADIUS,
            borderBottomRightRadius: user ? 4 : BUBBLE_RADIUS,
            borderColor: error
              ? colors.statusDangerBorder
              : colors.borderSubtle,
            borderTopLeftRadius: user ? BUBBLE_RADIUS : 4,
            borderTopRightRadius: BUBBLE_RADIUS,
            borderWidth: user ? 0 : 1,
            flex: user ? undefined : 1,
            width: user ? '78%' : undefined,
          },
        ]}
      >
        {attachment ? (
          <View
            style={[
              layout.row,
              layout.itemsCenter,
              gutters.gap_8,
              gutters.padding_8,
              {
                backgroundColor: colors.actionPrimaryPressed,
                borderRadius: 12,
              },
            ]}
          >
            <Lucide
              accessible={false}
              color={colors.actionOnPrimary}
              name={
                attachment === 'image'
                  ? 'image'
                  : attachment === 'audio'
                    ? 'mic'
                    : 'file-text'
              }
              size={ICON_SIZE}
            />
            <Text
              color="actionOnPrimary"
              style={layout.flex_1}
              variant="caption"
            >
              {attachmentName ??
                (attachment === 'image'
                  ? 'foto-catatan-kuliah.jpg'
                  : 'jadwal-kuliah.pdf')}
            </Text>
          </View>
        ) : undefined}
        {title ? (
          <Text color={error ? 'statusDanger' : 'textPrimary'} variant="label">
            {title}
          </Text>
        ) : undefined}
        <View
          accessibilityLabel={sender === 'thinking' ? text : undefined}
          accessibilityRole={sender === 'thinking' ? 'progressbar' : undefined}
          style={[layout.row, layout.itemsCenter, gutters.gap_8]}
        >
          {sender === 'thinking' ? (
            <ActivityIndicator
              accessible={false}
              color={colors.actionPrimary}
              size="small"
            />
          ) : undefined}
          <Text
            color={user ? 'actionOnPrimary' : 'textPrimary'}
            style={layout.flex_1}
            variant="bodySmall"
          >
            {text}
          </Text>
        </View>
        {children}
      </View>
    </View>
  );
}

export default Message;
