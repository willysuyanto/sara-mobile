import type { QuickReply } from './components/QuickReplies';
import type { DemoTurn, PlannerScenario } from './demo';
import type { NavigationAction } from '@react-navigation/native';

import { usePreventRemove } from '@react-navigation/native';
import { useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import { IconButton, Text } from '@/components/atoms';
import { ChatComposer, Toast } from '@/components/molecules';
import { Dialog } from '@/components/organisms';
import { SafeScreen } from '@/components/templates';

import Message from './components/Message';
import MultiDraftCard from './components/MultiDraftCard';
import PlanCard from './components/PlanCard';
import QuickReplies from './components/QuickReplies';
import { createDemoState, plannerDemoReducer, reminderClock } from './demo';
import PlannerMediaOverlays from './PlannerMediaOverlays';
import PlannerPreviewMenu from './PlannerPreviewMenu';
import usePlannerMedia from './usePlannerMedia';

const AGENT_INDENT = 36;
const ACTION_SIZE = 44;
const APP_BAR_HEIGHT = 56;
const REVISED_REMINDER = 30;

function PlannerPreviewScreen({
  navigation,
  route,
}: RootScreenProps<Paths.PlannerPreview>) {
  const { t } = useTranslation();
  const { backgrounds, colors, gutters, layout } = useTheme();
  const [state, dispatch] = useReducer(
    plannerDemoReducer,
    route.params,
    (parameters) =>
      createDemoState(
        parameters.scenario,
        parameters.message,
        parameters.attachment,
        parameters.scenario === 'voice'
          ? t('planning.voiceTranscript')
          : undefined,
      ),
  );
  const [review, setReview] = useState(false);
  const media = usePlannerMedia(navigation);
  const [leaveAction, setLeaveAction] = useState<NavigationAction>();
  const scroll = useRef<ScrollView>(null);
  usePreventRemove(
    state.scenario !== 'saved' ||
      state.input.trim().length > 0 ||
      !!media.asset ||
      media.recording ||
      media.busy,
    ({ data }) => {
      setLeaveAction(data.action);
    },
  );

  const chooseScenario = (scenario: PlannerScenario) => {
    Keyboard.dismiss();
    if (scenario === 'landing') navigation.goBack();
    else
      dispatch({
        scenario,
        transcript:
          scenario === 'voice' ? t('planning.voiceTranscript') : undefined,
        type: 'reset',
      });
  };
  const save = () => {
    Keyboard.dismiss();
    dispatch({
      text: t(
        state.plans.length > 1
          ? 'planning.saveAllReply'
          : 'planning.messages.saved.user',
      ),
      type: 'save',
    });
  };
  const revise = (time?: string, reminder?: number) => {
    dispatch({
      reminder,
      text: t(time ? 'planning.timeRevision' : 'planning.reminderRevision', {
        minutes: reminder,
        time,
      }),
      time,
      type: 'revise',
    });
  };
  const voice = () => {
    Keyboard.dismiss();
    if (state.listening) dispatch({ type: 'stopListening' });
    else void media.voice();
  };
  const send = () => {
    Keyboard.dismiss();
    if (media.asset) media.showPending();
    else dispatch({ type: 'send' });
  };
  const viewActivities = () => {
    navigation.popTo(Paths.Dashboard, { screen: Paths.Aktivitas });
  };
  const manual = () => {
    navigation.navigate(Paths.ActivityCreate);
  };

  const replies: QuickReply[] = [];
  if (state.scenario === 'clarifying') {
    for (const time of ['10.00', '19.00'])
      replies.push({
        id: `time-${time}`,
        label: t('planning.quickTime', { time }),
        onPress: () => {
          dispatch({
            text: t('planning.quickTime', { time }),
            time,
            type: 'clarify',
          });
        },
      });
    replies.push({
      id: 'clarify-reminder',
      label: t('planning.quickReminder'),
      onPress: () => {
        dispatch({ text: t('planning.quickReminder'), type: 'clarify' });
      },
    });
  } else if (state.scenario === 'conflict') {
    for (const time of ['14.30', '17.00'])
      replies.push({
        id: `move-${time}`,
        label: t('planning.moveTo', { time }),
        onPress: () => {
          revise(time);
        },
      });
    replies.push({ id: 'keep', label: t('planning.keep'), onPress: save });
  } else if (['draft', 'photo', 'revised'].includes(state.scenario)) {
    replies.push({
      disabled: state.selected.length === 0,
      id: 'save',
      label: t(
        state.plans.length > 1
          ? 'planning.saveAllReply'
          : 'planning.confirmReply',
      ),
      onPress: save,
      selected: true,
    });
    if (state.plans.length > 1)
      replies.push({
        id: 'revise-first',
        label: t('planning.reviseFirst'),
        onPress: () => {
          revise('19.00');
        },
      });
    else if (state.scenario === 'revised')
      replies.push({
        id: 'notes',
        label: t('planning.changeNotes'),
        onPress: () => {
          dispatch({ text: t('planning.notesRevision'), type: 'notes' });
        },
      });
    else {
      replies.push(
        {
          id: 'time',
          label: t('planning.changeTime'),
          onPress: () => {
            revise('19.00');
          },
        },
        {
          id: 'reminder',
          label: t('planning.changeReminder'),
          onPress: () => {
            revise(undefined, REVISED_REMINDER);
          },
        },
      );
    }
  }

  const renderTurn = (turn: DemoTurn, current = false) => (
    <>
      <Message
        attachment={turn.attachment}
        sender="user"
        text={turn.userText ?? t(`planning.messages.${turn.scenario}.user`)}
      />
      {turn.scenario === 'error' && current ? (
        <Message
          sender="error"
          text={t('planning.errorBody')}
          title={t('planning.errorTitle')}
        >
          <QuickReplies
            indented={false}
            replies={[
              {
                filled: true,
                id: 'retry',
                label: t('planning.retry'),
                onPress: () => {
                  dispatch({
                    text: turn.userText ?? t('planning.messages.error.user'),
                    type: 'clarify',
                  });
                },
              },
              { id: 'manual', label: t('planning.manual'), onPress: manual },
            ]}
          />
        </Message>
      ) : (
        <Message
          sender={turn.scenario === 'voice' && current ? 'thinking' : 'sara'}
          text={
            turn.scenario === 'saved' && current && state.plans.length > 1
              ? t('planning.savedBatchReply', { count: state.plans.length })
              : t(`planning.messages.${turn.scenario}.assistant`)
          }
        />
      )}
    </>
  );

  const hasCards = ['conflict', 'draft', 'photo', 'revised', 'saved'].includes(
    state.scenario,
  );
  const cardStatus =
    state.scenario === 'saved'
      ? 'saved'
      : state.scenario === 'conflict'
        ? 'conflict'
        : state.scenario === 'revised'
          ? 'revised'
          : 'draft';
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
            accessibilityHint={__DEV__ ? t('planning.review.hint') : undefined}
            onLongPress={
              __DEV__
                ? () => {
                    Keyboard.dismiss();
                    setReview(true);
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
          {['clarifying', 'error', 'voice'].includes(state.scenario) &&
          state.history.length === 0 ? (
            <View
              style={[
                gutters.paddingHorizontal_12,
                gutters.paddingVertical_4,
                {
                  alignSelf: 'center',
                  backgroundColor: colors.bgSubtle,
                  borderRadius: 1000,
                },
              ]}
            >
              <Text color="textSupporting" variant="caption">
                {t('planning.datePill')}
              </Text>
            </View>
          ) : undefined}
          {state.history.map((turn) => (
            <View key={turn.id} style={gutters.gap_12}>
              {renderTurn(turn)}
            </View>
          ))}
          {renderTurn(state, true)}
          {hasCards ? (
            <View style={[gutters.gap_12, { marginLeft: AGENT_INDENT }]}>
              {state.plans.length > 1 && state.scenario !== 'saved' ? (
                <MultiDraftCard
                  onSave={save}
                  onSelect={(id) => {
                    dispatch({ id, type: 'select' });
                  }}
                  plans={state.plans.map((plan) => ({
                    id: plan.id,
                    meta: `${t(`planning.shortDays.${plan.day}`)} · ${plan.time} · ${t('planning.shortReminder', { minutes: plan.reminder })}`,
                    title: t(`planning.plans.${plan.name}`),
                  }))}
                  selected={state.selected}
                />
              ) : (
                state.plans.map((plan) => (
                  <PlanCard
                    conflictText={t('planning.conflictWith')}
                    key={plan.id}
                    onSave={save}
                    onView={viewActivities}
                    plan={{
                      id: plan.id,
                      notes:
                        plan.notes ??
                        (plan.name === 'algorithms'
                          ? t('planning.graphNotes')
                          : undefined),
                      reminder: t('planning.reminder', {
                        minutes: plan.reminder,
                        time: reminderClock(plan),
                      }),
                      schedule: `${t(`planning.days.${plan.day}`)} · ${plan.time} WIB`,
                      title: t(`planning.plans.${plan.name}`),
                    }}
                    status={cardStatus}
                  />
                ))
              )}
            </View>
          ) : undefined}
          {replies.length > 0 ? <QuickReplies replies={replies} /> : undefined}
        </ScrollView>
        <View
          style={[
            gutters.paddingHorizontal_24,
            gutters.paddingVertical_12,
            gutters.gap_12,
          ]}
          testID="planner-chat-footer"
        >
          {state.scenario === 'saved' ? (
            <Toast message={t('planning.savedToast')} tone="success" />
          ) : undefined}
          <ChatComposer
            {...media.composer}
            disabled={!__DEV__ || media.busy}
            listening={state.listening || media.recording}
            onAttach={() => {
              media.openSheet();
            }}
            onChangeText={(text) => {
              dispatch({ text, type: 'input' });
            }}
            onImage={() => {
              media.openSheet();
            }}
            onRemoveAttachment={() => {
              media.remove();
            }}
            onSend={send}
            onVoice={voice}
            placeholder={t(`planning.messages.${state.scenario}.placeholder`)}
            value={state.input}
            variant="chat"
          />
        </View>
      </KeyboardAvoidingView>
      <PlannerPreviewMenu
        onClose={() => {
          setReview(false);
        }}
        onSelect={chooseScenario}
        visible={review}
      />
      <PlannerMediaOverlays media={media} preview />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.leave')}
        description={t('planning.leaveBody')}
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

export default PlannerPreviewScreen;
