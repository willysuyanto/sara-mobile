import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { useSession } from '@/hooks/domain/auth/session';
import { ConversationV2 } from '@/hooks/domain/planner/conversationV2';
import type { ConversationThread } from '@/hooks/domain/planner/conversationV2';
import { readPending } from '@/hooks/domain/planner/pendingTurn';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import { Button, IconButton, Text } from '@/components/atoms';
import { SearchInput } from '@/components/molecules';
import { Dialog } from '@/components/organisms';
import { SafeScreen } from '@/components/templates';

import { formatDateKey, formatDateShort, formatTimeShort } from '@/utils/date';

const HEADER_HEIGHT = 64;
const CARD_HEIGHT = 80;
const ICON_CONTAINER_SIZE = 40;
const NOT_FOUND = 404;

export default function PlannerConversationsScreen({
  navigation,
}: RootScreenProps<Paths.PlannerConversations>) {
  const { i18n, t } = useTranslation();
  const { backgrounds, borders, colors, components, gutters, layout } =
    useTheme();
  const account = useSession((state) =>
    state.session.status === 'signedIn' ? state.session.user.id : undefined,
  );
  const [threads, setThreads] = useState<ConversationThread[]>([]);
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ConversationThread>();
  const [deleting, setDeleting] = useState(false);
  const [deleteFailure, setDeleteFailure] = useState<'failed' | 'pending'>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const controller = useRef<AbortController | undefined>(undefined);
  const load = useCallback(
    async (offset: number) => {
      controller.current?.abort();
      const next = new AbortController();
      controller.current = next;
      setLoading(true);
      setFailed(false);
      if (offset === 0) setThreads([]);
      try {
        const result = await ConversationV2.list(offset, next.signal);
        const session = useSession.getState().session;
        if (
          next.signal.aborted ||
          session.status !== 'signedIn' ||
          session.user.id !== account
        )
          return;
        setThreads((previous) =>
          offset === 0 ? result.data : [...previous, ...result.data],
        );
        setMore(result.pagination.count === result.pagination.limit);
      } catch {
        if (!next.signal.aborted) setFailed(true);
      } finally {
        if (!next.signal.aborted) setLoading(false);
      }
    },
    [account],
  );
  useFocusEffect(
    useCallback(() => {
      setDeleteTarget(undefined);
      setDeleteFailure(undefined);
      if (account !== undefined) void load(0);
      return () => {
        controller.current?.abort();
      };
    }, [account, load]),
  );
  const remove = async () => {
    if (account === undefined || !deleteTarget || deleting) return;
    const session = useSession.getState().session;
    if (session.status !== 'signedIn' || session.user.id !== account) return;
    setDeleting(true);
    setDeleteFailure(undefined);
    try {
      const pending = await readPending(account);
      if (useSession.getState().session !== session) return;
      if (
        pending &&
        (!pending.conversationId ||
          pending.conversationId === deleteTarget.idConversation)
      ) {
        setDeleteFailure('pending');
        return;
      }
      try {
        await ConversationV2.delete(deleteTarget.idConversation);
      } catch (error) {
        if (
          !(error instanceof AuthApiError) ||
          error.status !== NOT_FOUND ||
          error.code !== 'CONVERSATION_NOT_FOUND'
        )
          throw error;
      }
      if (useSession.getState().session !== session) return;
      setDeleteTarget(undefined);
      await load(0);
    } catch {
      if (useSession.getState().session === session) setDeleteFailure('failed');
    } finally {
      setDeleting(false);
    }
  };
  const visible = threads.filter((thread) =>
    thread.title
      .toLocaleLowerCase(i18n.language)
      .includes(query.trim().toLocaleLowerCase(i18n.language)),
  );
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const todayKey = formatDateKey(now);
  const yesterdayKey = formatDateKey(yesterday);
  let previousDay = '';
  return (
    <SafeScreen style={backgrounds.backgroundPrimary}>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          gutters.paddingHorizontal_8,
          { minHeight: HEADER_HEIGHT },
        ]}
      >
        <IconButton
          accessibilityLabel={t('common_back')}
          disabled={deleting}
          icon="chevron-left"
          onPress={() => {
            navigation.goBack();
          }}
          variant="tertiary"
        />
        <Text
          accessibilityRole="header"
          style={[layout.flex_1, { textAlign: 'center' }]}
          variant="heading4"
        >
          {t('planning.conversations.title')}
        </Text>
        <View style={{ width: 44 }} />
      </View>
      <View
        style={[layout.flex_1, gutters.paddingHorizontal_24, gutters.gap_12]}
      >
        <SearchInput
          accessibilityHint={t('planning.conversations.searchHint')}
          accessibilityLabel={t('planning.conversations.search')}
          onChangeText={setQuery}
          placeholder={t('planning.conversations.search')}
          value={query}
        />
        {query.trim() && more ? (
          <Text color="textSupporting" variant="caption">
            {t('planning.conversations.searchHint')}
          </Text>
        ) : undefined}
        <ScrollView
          contentContainerStyle={[gutters.gap_8, gutters.paddingBottom_16]}
          keyboardShouldPersistTaps="handled"
          style={layout.flex_1}
        >
          {visible.map((thread) => {
            const date = new Date(thread.updatedAt);
            const day = formatDateKey(date);
            const heading = day !== previousDay;
            previousDay = day;
            const shortDate = formatDateShort(date, i18n.language);
            const dateLabel =
              date.getFullYear() === now.getFullYear()
                ? shortDate
                : `${shortDate} ${date.getFullYear()}`;
            const group =
              day === todayKey
                ? `${t('planning.conversations.today')} · ${dateLabel}`
                : day === yesterdayKey
                  ? `${t('planning.conversations.yesterday')} · ${dateLabel}`
                  : dateLabel;
            return (
              <View key={thread.idConversation} style={gutters.gap_8}>
                {heading ? (
                  <Text accessibilityRole="header" variant="heading4">
                    {group}
                  </Text>
                ) : undefined}
                <View
                  style={[
                    layout.row,
                    layout.itemsCenter,
                    borders.rounded_16,
                    gutters.padding_12,
                    gutters.gap_8,
                    components.elevation1,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderSubtle,
                      borderWidth: 1,
                      minHeight: CARD_HEIGHT,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityLabel={thread.title}
                    accessibilityRole="button"
                    disabled={deleting}
                    onPress={() => {
                      navigation.push(Paths.PlannerChat, {
                        conversationId: thread.idConversation,
                      });
                    }}
                    style={[
                      layout.flex_1,
                      layout.row,
                      layout.itemsCenter,
                      gutters.gap_12,
                    ]}
                  >
                    <View
                      style={[
                        layout.itemsCenter,
                        layout.justifyCenter,
                        borders.rounded_12,
                        {
                          backgroundColor: colors.bgSubtle,
                          height: ICON_CONTAINER_SIZE,
                          width: ICON_CONTAINER_SIZE,
                        },
                      ]}
                    >
                      <Lucide
                        accessible={false}
                        color={colors.actionPrimary}
                        name="message-circle"
                        size={sizes.iconMedium}
                      />
                    </View>
                    <View style={[layout.flex_1, gutters.gap_4]}>
                      <Text numberOfLines={2} variant="label">
                        {thread.title}
                      </Text>
                      <Text color="textSupporting" variant="caption">
                        {formatTimeShort(date, i18n.language)}
                      </Text>
                    </View>
                  </Pressable>
                  <IconButton
                    accessibilityLabel={`${t('planning.conversations.delete')}: ${thread.title}`}
                    disabled={loading || deleting}
                    icon="trash-2"
                    onPress={() => {
                      setDeleteFailure(undefined);
                      setDeleteTarget(thread);
                    }}
                    variant="tertiary"
                  />
                </View>
              </View>
            );
          })}
          {!loading && !failed && visible.length === 0 ? (
            <Text color="textSupporting" variant="bodySmall">
              {t('planning.conversations.empty')}
            </Text>
          ) : undefined}
          {failed ? (
            <Button
              label={t('planning.retry')}
              onPress={() => {
                void load(threads.length);
              }}
              variant="secondary"
            />
          ) : undefined}
          {loading ? (
            <ActivityIndicator color={colors.actionPrimary} />
          ) : undefined}
          {more && !loading ? (
            <Button
              label={t('planning.conversations.more')}
              onPress={() => {
                void load(threads.length);
              }}
              variant="secondary"
            />
          ) : undefined}
        </ScrollView>
        <Button
          disabled={deleting}
          fullWidth
          label={t('planning.conversations.new')}
          leadingIcon={
            <Lucide
              accessible={false}
              color={colors.actionOnPrimary}
              name="plus"
              size={sizes.iconMedium}
            />
          }
          onPress={() => {
            navigation.push(Paths.PlannerChat, {});
          }}
          shape="pill"
          size="lg"
        />
        <View style={gutters.paddingBottom_12} />
      </View>
      <Dialog
        cancelLabel={t('planning.conversations.deleteCancel')}
        confirmLabel={t('planning.conversations.delete')}
        description={t(
          deleteFailure === 'pending'
            ? 'planning.conversations.deletePending'
            : deleteFailure === 'failed'
              ? 'planning.conversations.deleteFailed'
              : 'planning.conversations.deleteBody',
          { title: deleteTarget?.title ?? '' },
        )}
        loading={deleting}
        onClose={() => {
          if (!deleting) setDeleteTarget(undefined);
        }}
        onConfirm={() => {
          void remove();
        }}
        title={t('planning.conversations.deleteTitle')}
        tone="destructive"
        visible={deleteTarget !== undefined}
      />
    </SafeScreen>
  );
}
