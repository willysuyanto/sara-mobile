import type { NavigationAction } from '@react-navigation/native';

import { usePreventRemove } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import type {
  Activity,
  ActivityFormValues,
  ActivityReminder,
  ReminderCommand,
} from '@/hooks/domain/activity/schema';
import {
  activeReminders,
  activityFormSchema,
  activityPayload,
  formValues,
  isTerminal,
  reminderCommands,
  reminderTrigger,
} from '@/hooks/domain/activity/schema';
import {
  useActivityActions,
  useActivityDetail,
  useActivityReminders,
} from '@/hooks/domain/activity/useActivity';
import { useZodForm } from '@/hooks/form';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { AssetByVariant, Button, Skeleton, Text } from '@/components/atoms';
import { FormInput, InfoNote } from '@/components/molecules';
import { Dialog } from '@/components/organisms';

import ActivityDateTime from './ActivityDateTime';
import ActivityError from './ActivityError';
import ActivityReminderFields from './ActivityReminderFields';
import ActivityScreen from './ActivityScreen';

type Properties = RootScreenProps<Paths.ActivityCreate | Paths.ActivityEdit>;
const LOADING_HEIGHT = 240;
const ILLUSTRATION_HEIGHT = 72;
const ILLUSTRATION_WIDTH = 96;

function ActivityEditor({ navigation, route }: Properties) {
  const { t } = useTranslation();
  const id = route.params?.id;
  const detail = useActivityDetail(id ?? 0, id !== undefined);
  const reminders = useActivityReminders(id ?? 0, id !== undefined);
  const title = t(
    id === undefined ? 'activityFlow.createTitle' : 'activityFlow.editTitle',
  );
  const back = () => {
    navigation.goBack();
  };
  if (id !== undefined && (detail.isError || reminders.isError))
    return (
      <ActivityScreen onBack={back} title={title}>
        <ActivityError error={detail.error ?? reminders.error} />
        <Button
          label={t('activityFlow.retry')}
          onPress={() => {
            void detail.refetch();
            void reminders.refetch();
          }}
        />
      </ActivityScreen>
    );
  if (id !== undefined && (!detail.data || !reminders.data))
    return (
      <ActivityScreen onBack={back} title={title}>
        <Skeleton height={LOADING_HEIGHT} loading width="100%" />
      </ActivityScreen>
    );
  return (
    <ActivityForm
      activity={id === undefined ? undefined : detail.data}
      navigation={navigation}
      reminders={reminders.data ?? []}
    />
  );
}

function ActivityForm({
  activity = undefined,
  navigation,
  reminders,
}: {
  readonly activity?: Activity;
  readonly navigation: Properties['navigation'];
  readonly reminders: readonly ActivityReminder[];
}) {
  const { t } = useTranslation();
  const active = activeReminders(reminders);
  const existing = active.at(0);
  const form = useZodForm(activityFormSchema, {
    defaultValues: formValues(activity, existing),
  });
  const initial =
    form.formState.defaultValues ?? formValues(activity, existing);
  const values = form.watch();
  const { create, reminder, update } = useActivityActions();
  const [confirmation, setConfirmation] = useState<ActivityFormValues>();
  const [remainingCommands, setRemainingCommands] = useState<ReminderCommand[]>(
    [],
  );
  const [saved, setSaved] = useState<Activity>();
  const [finished, setFinished] = useState(false);
  const [leaveAction, setLeaveAction] = useState<NavigationAction>();
  const saving = create.isPending || update.isPending || reminder.isPending;
  const locked = saving || saved !== undefined || finished;
  usePreventRemove(
    !finished && (form.formState.isDirty || saving || saved !== undefined),
    ({ data }) => {
      if (saving) return;
      setLeaveAction(data.action);
    },
  );

  useEffect(() => {
    if (!finished) return;
    Toast.show({ text1: t('activityFlow.savedBody'), type: 'success' });
    navigation.goBack();
  }, [finished, navigation, t]);

  const finish = () => {
    setFinished(true);
  };

  const runCommands = (commands: ReminderCommand[]) => {
    const command = commands.at(0);
    if (!command) {
      finish();
      return;
    }
    setRemainingCommands(commands);
    reminder.mutate(command, {
      onSuccess: () => {
        runCommands(commands.slice(1));
      },
    });
  };

  const save = (submitted: ActivityFormValues) => {
    setConfirmation(undefined);
    const payload = activityPayload(submitted, activity);
    const trigger = reminderTrigger(submitted);
    if (!activity) {
      create.mutate(
        {
          ...payload,
          ...(trigger
            ? { reminder: { triggerAt: trigger.toISOString() } }
            : {}),
        },
        { onSuccess: finish },
      );
      return;
    }
    const reminderChanged =
      submitted.reminderEnabled !== initial.reminderEnabled ||
      (submitted.reminderEnabled &&
        submitted.reminderMinutes !== initial.reminderMinutes);
    update.mutate(
      { id: activity.idAktivitas, payload },
      {
        onSuccess: (result) => {
          setSaved(result);
          runCommands(
            reminderChanged
              ? reminderCommands(result.idAktivitas, trigger, existing)
              : [],
          );
        },
      },
    );
  };

  const submit = form.handleSubmit((submitted) => {
    const trigger = reminderTrigger(submitted);
    const changed =
      !activity ||
      submitted.reminderEnabled !== initial.reminderEnabled ||
      submitted.reminderMinutes !== initial.reminderMinutes ||
      submitted.startsAt?.getTime() !== initial.startsAt?.getTime();
    if (
      !activity &&
      (!submitted.startsAt || submitted.startsAt <= new Date())
    ) {
      form.setError('startsAt', { message: 'activityFlow.validation.future' });
      return;
    }
    if (trigger && changed && trigger <= new Date()) {
      form.setError('reminderMinutes', {
        message: 'activityFlow.validation.reminderFuture',
      });
      return;
    }
    if (activity) setConfirmation(submitted);
    else save(submitted);
  });

  const error = create.error ?? update.error ?? reminder.error;
  return (
    <ActivityScreen
      footer={
        <Button
          fullWidth
          label={t(
            saved
              ? 'activityFlow.retryReminder'
              : activity
                ? 'activityFlow.saveChanges'
                : 'activityFlow.saveActivity',
          )}
          loading={saving}
          onPress={() => {
            if (saving || finished) return;
            if (saved) runCommands(remainingCommands);
            else void submit();
          }}
          shape="pill"
          size="lg"
        />
      }
      onBack={() => {
        navigation.goBack();
      }}
      title={t(
        activity ? 'activityFlow.editTitle' : 'activityFlow.createTitle',
      )}
    >
      <FormInput
        control={form.control}
        disabled={locked}
        label={t('activityFlow.name')}
        name="name"
        placeholder={t('activityFlow.namePlaceholder')}
        testID="activity-name"
      />
      <ActivityDateTime
        disabled={locked}
        onChange={(value) => {
          form.setValue('startsAt', value, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }}
        value={values.startsAt}
      />
      {form.formState.errors.startsAt?.message ? (
        <Text
          accessibilityRole="alert"
          color="statusDanger"
          variant="bodySmall"
        >
          {t(form.formState.errors.startsAt.message)}
        </Text>
      ) : undefined}
      {activity ? undefined : (
        <FormInput
          control={form.control}
          disabled={locked}
          label={t('activityFlow.notes')}
          multiline
          name="notes"
          testID="activity-notes"
        />
      )}
      <ActivityReminderFields
        disabled={locked || (activity !== undefined && isTerminal(activity))}
        form={form}
      />
      {activity ? (
        <FormInput
          control={form.control}
          disabled={locked}
          label={t('activityFlow.notes')}
          multiline
          name="notes"
          testID="activity-notes"
        />
      ) : undefined}
      {form.formState.errors.reminderMinutes?.message ? (
        <Text
          accessibilityRole="alert"
          color="statusDanger"
          variant="bodySmall"
        >
          {t(form.formState.errors.reminderMinutes.message)}
        </Text>
      ) : undefined}
      {active.length > 1 ? (
        <InfoNote message={t('activityFlow.otherReminders')} />
      ) : undefined}
      {saved ? (
        <InfoNote
          icon="triangle-alert"
          message={t('activityFlow.partialSaved')}
        />
      ) : undefined}
      <ActivityError error={error} />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.save')}
        description={t('activityFlow.updateBody', { name: values.name })}
        onClose={() => {
          setConfirmation(undefined);
        }}
        onConfirm={() => {
          if (confirmation) save(confirmation);
        }}
        title={t('activityFlow.updateTitle')}
        visible={confirmation !== undefined}
      />
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t('activityFlow.leave')}
        description={t(
          saved ? 'activityFlow.partialSaved' : 'activityFlow.discardBody',
        )}
        illustration={
          <AssetByVariant
            accessible={false}
            path="dialog-warning"
            resizeMode="contain"
            style={{ height: ILLUSTRATION_HEIGHT, width: ILLUSTRATION_WIDTH }}
            testID="dialog-warning-illustration"
          />
        }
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
    </ActivityScreen>
  );
}

export default ActivityEditor;
