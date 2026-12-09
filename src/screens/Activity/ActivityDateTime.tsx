import type { LucideIconName } from '@react-native-vector-icons/lucide/static';

import DateTimePicker from '@react-native-community/datetimepicker';
import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button, Text } from '@/components/atoms';

import {
  formatDateShort,
  formatTimeShort,
  getDeviceTimeZone,
} from '@/utils/date';

type FieldProperties = {
  readonly disabled: boolean;
  readonly icon: LucideIconName;
  readonly label: string;
  readonly onPress: () => void;
  readonly value: string;
};

type Properties = {
  readonly disabled: boolean;
  readonly onChange: (value: Date) => void;
  readonly value: Date | null;
};

const FIELD_HEIGHT = 56;
const DISABLED_OPACITY = 0.6;
const ICON_SIZE = 20;

/**
 * Date/time values follow the design's 14/regular field text, not the button
 * typography used by pill actions.
 */
function ActivityDateTime({ disabled, onChange, value }: Properties) {
  const { i18n, t } = useTranslation();
  const { gutters, layout } = useTheme();
  const [mode, setMode] = useState<'date' | 'time'>();
  return (
    <View style={gutters.gap_8}>
      <View style={[layout.row, gutters.gap_12]}>
        <View style={layout.flex_1}>
          <Field
            disabled={disabled}
            icon="calendar"
            label={t('activityFlow.date')}
            onPress={() => {
              setMode('date');
            }}
            value={
              value
                ? `${formatDateShort(value, i18n.language)} ${value.getFullYear()}`
                : t('activityFlow.chooseDate')
            }
          />
        </View>
        <View style={layout.flex_1}>
          <Field
            disabled={disabled}
            icon="clock"
            label={t('activityFlow.time')}
            onPress={() => {
              setMode('time');
            }}
            value={value ? formatTimeShort(value, i18n.language) : '—'}
          />
        </View>
      </View>
      <Text color="textSupporting" variant="caption">
        {getDeviceTimeZone()}
      </Text>
      {mode ? (
        <>
          <DateTimePicker
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            is24Hour
            mode={mode}
            onDismiss={() => {
              setMode(undefined);
            }}
            onValueChange={(_event, selected) => {
              onChange(selected);
              if (Platform.OS !== 'ios') setMode(undefined);
            }}
            testID="activity-datetime-picker"
            value={value ?? new Date()}
          />
          {Platform.OS === 'ios' ? (
            <Button
              label={t('activityFlow.done')}
              onPress={() => {
                setMode(undefined);
              }}
              variant="tertiary"
            />
          ) : undefined}
        </>
      ) : undefined}
    </View>
  );
}

function Field({ disabled, icon, label, onPress, value }: FieldProperties) {
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View style={gutters.gap_8}>
      <Text variant="labelSecondary">{label}</Text>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[
          layout.row,
          layout.itemsCenter,
          borders.rounded_16,
          gutters.paddingHorizontal_16,
          gutters.gap_12,
          {
            backgroundColor: colors.surfacePrimary,
            borderColor: colors.borderControl,
            borderWidth: 1,
            height: FIELD_HEIGHT,
            opacity: disabled ? DISABLED_OPACITY : 1,
          },
        ]}
      >
        <Lucide
          accessible={false}
          color={colors.actionPrimary}
          name={icon}
          size={ICON_SIZE}
        />
        <Text style={layout.flex_1} variant="bodySmall">
          {value}
        </Text>
      </Pressable>
    </View>
  );
}

export default ActivityDateTime;
