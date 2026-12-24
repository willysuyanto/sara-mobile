/* eslint-disable unicorn/no-null -- API draft fields use null for absent values. */
import type { NavigationAction } from '@react-navigation/native';

import { usePreventRemove } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import Toast from 'react-native-toast-message';

import usePlanningAgent from '@/hooks/domain/planner/usePlanningAgent';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import { IconButton, Text } from '@/components/atoms';
import { ChatComposer } from '@/components/molecules';
import { Dialog } from '@/components/organisms';
import { SafeScreen } from '@/components/templates';

import Message from './components/Message';
import MultiDraftCard from './components/MultiDraftCard';
import PlanCard from './components/PlanCard';
import QuickReplies from './components/QuickReplies';
import { formatPlan, formatPlannerTime } from './formatPlan';
import { localizeAssistantMessage } from './localizeAssistantMessage';
import { plannerErrorKey } from './plannerError';
import PlannerMediaOverlays from './PlannerMediaOverlays';
import PlannerMediaReview from './PlannerMediaReview';
import PlannerPreviewMenu from './PlannerPreviewMenu';
import usePlannerMedia from './usePlannerMedia';

const AGENT_INDENT = 36;
const ACTION_SIZE = 44;
const APP_BAR_HEIGHT = 56;
const SAVE_TOAST_DURATION = 3000;

export default function PlannerChatScreen({
  navigation,
  route,
}: RootScreenProps<Paths.PlannerChat>) {
  const { i18n, t } = useTranslation();
  const { backgrounds, gutters, layout } = useTheme();
  const agent = usePlanningAgent({
    conversationId: route.params?.conversationId,
    message: route.params?.message,
    source: route.params?.media,
  });
  const media = usePlannerMedia(navigation, route.params?.media);
  const selectedMediaUri = media.asset?.uri;
  const removeAttachment = media.remove;

  useEffect(() => {
    if (agent.acceptedMediaUri && selectedMediaUri === agent.acceptedMediaUri)
      removeAttachment();
  }, [agent.acceptedMediaUri, selectedMediaUri, removeAttachment]);
  const [reviewMenu, setReviewMenu] = useState(false);
  const [leaveAction, setLeaveAction] = useState<NavigationAction>();
  const [waitForSave, setWaitForSave] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const shownSaveNotice = useRef(0);
  useEffect(() => {
    if (agent.savedNotice > shownSaveNotice.current) {
      shownSaveNotice.current = agent.savedNotice;
      Toast.show({
        autoHide: true,
        text1: t('planning.savedToast'),
        type: 'success',
        visibilityTime: SAVE_TOAST_DURATION,
      });
    }
  }, [agent.savedNotice, t]);
  const confirming =
    agent.working === 'confirm' || agent.working === 'confirmBatch';
  const busy = !!agent.working || media.busy;
  usePreventRemove(
    agent.hasPendingDraft ||
      !!agent.input.trim() ||
      !!media.asset ||
      busy ||
      media.recording ||
      agent.confirmationPending,
    ({ data }) => {
      Keyboard.dismiss();
      if (confirming) setWaitForSave(true);
      else setLeaveAction(data.action);
    },
  );
  const send = () => {
    Keyboard.dismiss();
    if (media.asset) agent.extract(media.asset);
    else agent.send(agent.input);
  };
  const workspace = agent.workspace;
  const zone =
    workspace?.kind === 'single'
      ? workspace.timeZone
      : workspace?.batch.timeZone;
  const preview = workspace?.kind === 'single' ? workspace.preview : undefined;
  const batch = workspace?.kind === 'batch' ? workspace.batch : undefined;
  const conflicts = preview?.conflicts ?? [];
  const hasConflict = conflicts.length > 0 && !agent.chosen;
  const stale =
    agent.expired || agent.state === 'EXPIRED' || agent.state === 'SUPERSEDED';
  const locale = i18n.language;
  const card =
    preview && zone
      ? formatPlan(
          preview.id,
          { ...preview.structuredDraft, ...agent.chosen },
          zone,
          locale,
          t,
        )
      : undefined;
  const canReviewText = !busy && !agent.composerBlocked;
  const canRetryAttachment =
    !!media.asset && !busy && !agent.composerBlocked && !agent.retryBlocked;

  return (
    <SafeScreen style={backgrounds.backgroundPrimary}>
      <KeyboardAvoidingView
        behavior="padding"
        style={layout.flex_1}
        testID="planner-chat-keyboard-view"
      >
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            gutters.paddingHorizontal_8,
            gutters.gap_8,
            { minHeight: APP_BAR_HEIGHT, paddingVertical: 6 },
          ]}
        >
          <IconButton
            accessibilityLabel={t('common_back')}
            icon="chevron-left"
            onPress={() => {
              Keyboard.dismiss();
              navigation.goBack();
            }}
            variant="tertiary"
          />
          <Pressable
            onLongPress={
              __DEV__
                ? () => {
                    Keyboard.dismiss();
                    setReviewMenu(true);
                  }
                : undefined
            }
            style={[layout.flex_1, layout.itemsCenter]}
            testID="planner-review-trigger"
          >
            <Text accessibilityRole="header" variant="heading4">
              {t('main_flow.planner.role')}
            </Text>
          </Pressable>
          <View style={{ width: ACTION_SIZE }} />
        </View>
        <ScrollView
          contentContainerStyle={[
            gutters.paddingHorizontal_24,
            gutters.paddingTop_8,
            gutters.paddingBottom_12,
            gutters.gap_12,
          ]}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            scroll.current?.scrollToEnd({ animated: false });
          }}
          ref={scroll}
          style={layout.flex_1}
          testID="planner-chat-stream"
        >
          {agent.messages.length === 0 ? (
            <Message sender="sara" text={t('planning.api.intro')} />
          ) : undefined}
          {agent.messages.map((message) => (
            <Message
              attachment={message.attachment}
              attachmentName={message.attachmentName}
              key={message.id}
              sender={message.sender}
              text={
                message.sender === 'sara'
                  ? localizeAssistantMessage(message.text, locale)
                  : message.text
              }
            />
          ))}
          {agent.historyLimited ? (
            <Message
              sender="error"
              text={t('planning.conversations.historyLimited')}
            />
          ) : undefined}
          {agent.pendingOther ? (
            <Message
              sender="error"
              text={t('planning.conversations.pendingOther')}
            />
          ) : undefined}
          {agent.working ? (
            <Message
              sender="thinking"
              text={t(
                agent.working === 'extract'
                  ? 'planning.api.extracting'
                  : confirming
                    ? 'planning.api.confirming'
                    : 'planning.api.parsing',
              )}
            />
          ) : undefined}
          {stale ? (
            <Message sender="error" text={t('planning.api.errors.expired')} />
          ) : undefined}
          {card &&
          agent.saved.length === 0 &&
          preview?.state !== 'NEEDS_CLARIFICATION' ? (
            <View style={{ marginLeft: AGENT_INDENT }}>
              <PlanCard
                badge={
                  stale
                    ? t('planning.api.expiredBadge')
                    : agent.chosen
                      ? t('planning.api.chosenBadge')
                      : undefined
                }
                conflictText={t('planning.api.conflicts', {
                  names: conflicts.map((item) => item.namaAktivitas).join(', '),
                })}
                disabled={busy || stale || (!!agent.error && !hasConflict)}
                loading={confirming}
                onSave={() => {
                  Keyboard.dismiss();
                  agent.confirm();
                }}
                onView={() => {}}
                plan={card}
                status={hasConflict ? 'conflict' : 'draft'}
              />
            </View>
          ) : undefined}
          {batch && agent.saved.length === 0 ? (
            <View style={{ marginLeft: AGENT_INDENT }}>
              <MultiDraftCard
                disabled={busy || stale || agent.confirmationPending}
                loading={confirming}
                onSave={() => {
                  Keyboard.dismiss();
                  agent.confirm();
                }}
                onSelect={(id) => {
                  agent.toggle(id);
                }}
                plans={batch.activities.map((item) => ({
                  disabled: item.state !== 'READY',
                  id: item.itemId,
                  issue:
                    item.state === 'READY'
                      ? item.conflicts.length > 0
                        ? t('planning.api.errors.conflict')
                        : item.conflictingItemIds.some((id) =>
                              agent.selection.includes(id),
                            ) && agent.selection.includes(item.itemId)
                          ? t('planning.api.errors.conflict')
                          : undefined
                      : t('planning.api.errors.incomplete'),
                  meta: item.structuredDraft.waktuMulai
                    ? formatPlannerTime(
                        item.structuredDraft.waktuMulai,
                        batch.timeZone,
                        locale,
                        true,
                      )
                    : t('planning.api.unscheduled'),
                  title: item.structuredDraft.namaAktivitas,
                }))}
                saveDisabled={!agent.canConfirm}
                selected={agent.selection}
              />
              {agent.selectedConflict ? (
                <Text color="statusWarningText" variant="caption">
                  {t('planning.api.selectionConflict')}
                </Text>
              ) : undefined}
            </View>
          ) : undefined}
          {agent.options.length > 0 && zone && agent.saved.length === 0 ? (
            <QuickReplies
              replies={agent.options.map((option) => ({
                disabled: busy || agent.confirmationPending || stale,
                id: option.waktuMulai,
                label: formatPlannerTime(option.waktuMulai, zone, locale, true),
                onPress: () => {
                  agent.choose(option);
                },
                selected: agent.chosen?.waktuMulai === option.waktuMulai,
              }))}
            />
          ) : undefined}
          {agent.chosen ? (
            <Text
              color="textSupporting"
              style={{ marginLeft: AGENT_INDENT }}
              variant="caption"
            >
              {t('planning.api.advisory')}
            </Text>
          ) : undefined}
          {agent.canConfirm ? (
            <QuickReplies
              replies={[
                {
                  id: 'save',
                  label: t('planning.confirmReply'),
                  onPress: () => {
                    Keyboard.dismiss();
                    agent.confirm();
                  },
                  selected: true,
                },
              ]}
            />
          ) : undefined}
          {agent.saved.length > 0 && zone ? (
            <View style={[gutters.gap_12, { marginLeft: AGENT_INDENT }]}>
              {agent.saved.map((plan) => (
                <PlanCard
                  key={plan.activity.idAktivitas}
                  onSave={() => {}}
                  onView={() => {
                    navigation.navigate(Paths.ActivityDetail, {
                      id: plan.activity.idAktivitas,
                    });
                  }}
                  plan={formatPlan(
                    String(plan.activity.idAktivitas),
                    {
                      ...plan.activity,
                      idKegiatan: null,
                      reminderTriggerAt: plan.reminder?.triggerAt ?? null,
                    },
                    zone,
                    locale,
                    t,
                  )}
                  status="saved"
                />
              ))}
            </View>
          ) : undefined}
          {agent.error ? (
            <Message
              sender="error"
              text={t(plannerErrorKey(agent.error))}
              title={t('planning.api.errorTitle')}
            >
              {agent.error.retryAt ? (
                <Text color="textSupporting" variant="caption">
                  {t('planning.api.retryAt', {
                    time: new Date(agent.error.retryAt).toLocaleTimeString(
                      locale,
                    ),
                  })}
                </Text>
              ) : undefined}
              <QuickReplies
                indented={false}
                replies={[
                  {
                    disabled: !agent.canRetry && !canRetryAttachment,
                    id: 'retry',
                    label: t('planning.retry'),
                    onPress: () => {
                      if (agent.canRetry) agent.retry();
                      else if (canRetryAttachment && media.asset)
                        agent.extract(media.asset);
                    },
                  },
                  {
                    disabled: !!agent.working,
                    id: 'manual',
                    label: t('planning.manual'),
                    onPress: () => {
                      navigation.navigate(Paths.ActivityCreate);
                    },
                  },
                  ...(!agent.canRetry &&
                  !agent.confirmationPending &&
                  !agent.retryBlocked
                    ? [
                        {
                          id: 'dismiss',
                          label: t('planning.media.ok'),
                          onPress: () => {
                            agent.clearError();
                          },
                        },
                      ]
                    : []),
                ]}
              />
            </Message>
          ) : undefined}
        </ScrollView>
        <View
          style={[
            gutters.paddingHorizontal_24,
            gutters.paddingVertical_12,
            gutters.gap_12,
          ]}
          testID="planner-chat-footer"
        >
          <ChatComposer
            {...media.composer}
            disabled={busy || agent.composerBlocked}
            onAttach={() => {
              media.openSheet();
            }}
            onChangeText={(text) => {
              agent.setInput(text);
            }}
            onImage={() => {
              media.openSheet();
            }}
            onRemoveAttachment={() => {
              agent.discardReview();
              media.remove();
            }}
            onSend={send}
            onVoice={() => {
              void media.voice();
            }}
            placeholder={t(
              agent.saved.length > 0
                ? 'planning.messages.saved.placeholder'
                : 'planning.messages.draft.placeholder',
            )}
            value={agent.input}
            variant="chat"
          />
        </View>
      </KeyboardAvoidingView>
      <PlannerMediaOverlays media={media} />
      <PlannerMediaReview
        busy={!canReviewText}
        onClose={() => {
          agent.closeReview();
        }}
        onSubmit={() => {
          agent.submitReview();
        }}
        onText={(text) => {
          agent.setReview(text);
        }}
        text={agent.reviewOpen ? agent.review : undefined}
      />
      <PlannerPreviewMenu
        onClose={() => {
          setReviewMenu(false);
        }}
        onSelect={(scenario) => {
          if (scenario !== 'landing')
            navigation.navigate(Paths.PlannerPreview, { scenario });
        }}
        visible={reviewMenu}
      />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('planning.media.ok')}
        description={
          agent.limitation
            ? t(`planning.api.limitations.${agent.limitation}`)
            : ''
        }
        onClose={() => {
          agent.clearLimitation();
        }}
        onConfirm={() => {
          agent.clearLimitation();
        }}
        title={t('planning.api.limitationTitle')}
        visible={agent.limitation !== undefined}
      />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('planning.media.ok')}
        description={t('planning.api.waitForSave')}
        onClose={() => {
          setWaitForSave(false);
        }}
        onConfirm={() => {
          setWaitForSave(false);
        }}
        title={t('planning.api.confirming')}
        visible={waitForSave}
      />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.leave')}
        description={t(
          agent.confirmationPending
            ? 'planning.api.unknownSave'
            : 'planning.api.leaveBody',
        )}
        onClose={() => {
          setLeaveAction(undefined);
        }}
        onConfirm={() => {
          const action = leaveAction;
          setLeaveAction(undefined);
          if (action) navigation.dispatch(action);
        }}
        title={t('activityFlow.discardTitle')}
        tone="destructive"
        visible={leaveAction !== undefined}
      />
    </SafeScreen>
  );
}
