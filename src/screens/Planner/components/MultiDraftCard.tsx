import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button, Text } from '@/components/atoms';

type Properties = {
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly onSave: () => void;
  readonly onSelect: (id: string) => void;
  readonly plans: readonly {
    disabled?: boolean;
    id: string;
    issue?: string;
    meta: string;
    title: string;
  }[];
  readonly saveDisabled?: boolean;
  readonly selected: readonly string[];
};
const CHECKBOX_SIZE = 24;
const ICON_SIZE = 16;

function MultiDraftCard({
  disabled = false,
  loading = false,
  onSave,
  onSelect,
  plans,
  saveDisabled = false,
  selected,
}: Properties) {
  const { t } = useTranslation();
  const { colors, components, gutters, layout } = useTheme();
  return (
    <View
      style={[
        gutters.padding_16,
        gutters.gap_12,
        components.elevation1,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderControl,
          borderRadius: 20,
          borderWidth: 1,
        },
      ]}
      testID="planner-multi-draft"
    >
      <View
        style={[
          gutters.paddingHorizontal_12,
          gutters.paddingVertical_4,
          {
            alignSelf: 'flex-start',
            backgroundColor: colors.bgSubtle,
            borderRadius: 1000,
          },
        ]}
      >
        <Text color="actionPrimary" variant="caption">
          {t('planning.draftsFound', { count: plans.length })}
        </Text>
      </View>
      {plans.map((plan) => (
        <Pressable
          accessibilityLabel={plan.title}
          accessibilityRole="checkbox"
          accessibilityState={{
            checked: selected.includes(plan.id),
            disabled: disabled || !!plan.disabled,
          }}
          disabled={disabled || plan.disabled}
          key={plan.id}
          onPress={() => {
            onSelect(plan.id);
          }}
          style={[
            layout.row,
            layout.itemsCenter,
            gutters.padding_12,
            gutters.gap_12,
            {
              backgroundColor: colors.bgCanvas,
              borderColor: colors.borderSubtle,
              borderRadius: 12,
              borderWidth: 1,
            },
          ]}
        >
          <View
            style={[
              layout.itemsCenter,
              layout.justifyCenter,
              {
                backgroundColor: selected.includes(plan.id)
                  ? colors.actionPrimary
                  : colors.bgSurface,
                borderColor: colors.actionPrimary,
                borderRadius: 8,
                borderWidth: 1,
                height: CHECKBOX_SIZE,
                width: CHECKBOX_SIZE,
              },
            ]}
          >
            {selected.includes(plan.id) ? (
              <Lucide
                accessible={false}
                color={colors.actionOnPrimary}
                name="check"
                size={ICON_SIZE}
              />
            ) : undefined}
          </View>
          <View style={[layout.flex_1, gutters.gap_4]}>
            <Text variant="label">{plan.title}</Text>
            <Text color="textSupporting" variant="caption">
              {plan.meta}
            </Text>
            {plan.issue ? (
              <Text color="statusWarningText" variant="caption">
                {plan.issue}
              </Text>
            ) : undefined}
          </View>
        </Pressable>
      ))}
      <Button
        disabled={disabled || saveDisabled || selected.length === 0}
        fullWidth
        label={t(
          selected.length === plans.length || selected.length === 0
            ? 'planning.saveBatch'
            : 'planning.saveSelected',
          { count: selected.length },
        )}
        leadingIcon={
          <Lucide
            accessible={false}
            color={colors.actionOnPrimary}
            name="check"
            size={ICON_SIZE}
          />
        }
        loading={loading}
        onPress={onSave}
        shape="pill"
      />
      <Text
        accessibilityLiveRegion="polite"
        color="textSupporting"
        style={{ textAlign: 'center' }}
        variant="caption"
      >
        {t(
          selected.length === 0 ? 'planning.selectDraft' : 'planning.batchHint',
        )}
      </Text>
    </View>
  );
}

export default MultiDraftCard;
