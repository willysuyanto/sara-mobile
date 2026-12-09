import type { UseFormReturn } from 'react-hook-form';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ActivityFormValues } from '@/hooks/domain/activity/schema';
import { reminderTrigger } from '@/hooks/domain/activity/schema';
import { useTheme } from '@/theme';

import { Chip, Switch } from '@/components/atoms';
import { Card, FormInput, InfoNote } from '@/components/molecules';

import { formatTimeShort } from '@/utils/date';

type Properties = {
  readonly disabled: boolean;
  readonly form: UseFormReturn<ActivityFormValues>;
};
const PRESETS = ['5', '15', '30', '60'];

function ActivityReminderFields({ disabled, form }: Properties) {
  const { i18n, t } = useTranslation();
  const { gutters, layout } = useTheme();
  const values = form.watch();
  const [custom, setCustom] = useState(
    !PRESETS.includes(values.reminderMinutes),
  );
  const trigger = reminderTrigger(values);
  return (
    <Card>
      <Switch
        checked={values.reminderEnabled}
        description={t('activityFlow.reminderDescription')}
        disabled={disabled}
        label={t('activityFlow.reminder')}
        onChange={(enabled) => {
          form.setValue('reminderEnabled', enabled, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }}
        testID="activity-reminder-enabled"
      />
      {values.reminderEnabled ? (
        <>
          <View style={[layout.row, gutters.gap_4, { flexWrap: 'wrap' }]}>
            {PRESETS.map((minutes) => (
              <Chip
                disabled={disabled}
                key={minutes}
                label={t('activityFlow.minutesShort', {
                  count: Number(minutes),
                })}
                onPress={() => {
                  setCustom(false);
                  form.setValue('reminderMinutes', minutes, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
                selected={!custom && values.reminderMinutes === minutes}
              />
            ))}
            <Chip
              disabled={disabled}
              label={t('activityFlow.custom')}
              onPress={() => {
                setCustom(true);
              }}
              selected={custom}
            />
          </View>
          {custom ? (
            <FormInput
              control={form.control}
              disabled={disabled}
              keyboardType="number-pad"
              label={t('activityFlow.minutesBefore')}
              name="reminderMinutes"
              testID="activity-reminder-minutes"
            />
          ) : undefined}
          {trigger && !Number.isNaN(trigger.getTime()) ? (
            <InfoNote
              emphasis
              icon="bell-ring"
              message={t('activityFlow.reminderPreview', {
                time: formatTimeShort(trigger, i18n.language),
              })}
            />
          ) : undefined}
        </>
      ) : undefined}
    </Card>
  );
}

export default ActivityReminderFields;
