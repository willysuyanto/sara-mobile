import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Button, Text } from '@/components/atoms';

export type PlanCardData = {
  id: string;
  notes?: string;
  reminder?: string;
  schedule: string;
  title: string;
};

type Properties = {
  readonly badge?: string;
  readonly conflictText?: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly onSave: () => void;
  readonly onView: () => void;
  readonly plan: PlanCardData;
  readonly status: 'conflict' | 'draft' | 'revised' | 'saved';
};
const ICON_SIZE = 20;

function PlanCard({
  badge = undefined,
  conflictText = undefined,
  disabled = false,
  loading = false,
  onSave,
  onView,
  plan,
  status,
}: Properties) {
  const { t } = useTranslation();
  const { colors, components, gutters, layout } = useTheme();
  const saved = status === 'saved';
  const conflict = status === 'conflict';
  const notes = plan.notes;
  return (
    <View
      style={[
        components.elevation1,
        {
          backgroundColor: saved ? colors.bgSubtle : colors.bgSurface,
          borderColor: conflict
            ? colors.statusWarning
            : saved
              ? colors.actionPrimary
              : colors.borderControl,
          borderRadius: 20,
          borderWidth: 1,
          overflow: 'hidden',
        },
      ]}
      testID={`planner-plan-${plan.id}`}
    >
      {!saved && !conflict ? (
        <AssetByVariant
          accessible={false}
          path="botanical-accent"
          resizeMode="contain"
          style={{
            height: 54,
            opacity: 0.45,
            position: 'absolute',
            right: 10,
            top: 8,
            width: 72,
          }}
        />
      ) : undefined}
      <View style={[gutters.padding_16, gutters.gap_12]}>
        <View
          style={[
            gutters.paddingHorizontal_12,
            gutters.paddingVertical_4,
            {
              alignSelf: 'flex-start',
              backgroundColor: saved
                ? colors.actionPrimary
                : conflict
                  ? colors.statusWarningSurface
                  : colors.bgSubtle,
              borderRadius: 1000,
            },
          ]}
        >
          <Text
            color={
              saved
                ? 'actionOnPrimary'
                : conflict
                  ? 'statusWarningText'
                  : 'actionPrimary'
            }
            variant="caption"
          >
            {badge ?? t(`planning.badges.${status}`)}
          </Text>
        </View>
        <Text accessibilityRole="header" variant="heading3">
          {plan.title}
        </Text>
        <View style={gutters.gap_8}>
          <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
            <Lucide
              accessible={false}
              color={colors.actionPrimary}
              name="calendar"
              size={ICON_SIZE}
            />
            <Text style={layout.flex_1} variant="bodySmall">
              {plan.schedule}
            </Text>
          </View>
          {plan.reminder ? (
            <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
              <Lucide
                accessible={false}
                color={colors.actionPrimary}
                name="bell-ring"
                size={ICON_SIZE}
              />
              <Text
                color="textSupporting"
                style={layout.flex_1}
                variant="bodySmall"
              >
                {plan.reminder}
              </Text>
            </View>
          ) : undefined}
          {notes && !saved ? (
            <Text color="textMuted" variant="caption">
              {t('planning.notes', { notes })}
            </Text>
          ) : undefined}
        </View>
        {conflict && conflictText ? (
          <View
            style={[
              layout.row,
              layout.itemsCenter,
              gutters.gap_8,
              gutters.padding_12,
              {
                backgroundColor: colors.statusWarningSurface,
                borderRadius: 12,
              },
            ]}
          >
            <Lucide
              accessible={false}
              color={colors.statusWarning}
              name="circle"
              size={ICON_SIZE}
            />
            <Text
              color="statusWarningText"
              style={layout.flex_1}
              variant="caption"
            >
              {conflictText}
            </Text>
          </View>
        ) : undefined}
        {saved ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={onView}
            style={[
              layout.row,
              layout.itemsCenter,
              layout.justifyBetween,
              gutters.paddingTop_12,
              {
                borderTopColor: colors.borderControl,
                borderTopWidth: 1,
              },
            ]}
          >
            <Text color="actionPrimary" variant="label">
              {t('planning.viewActivities')}
            </Text>
            <Lucide
              accessible={false}
              color={colors.actionPrimary}
              name="arrow-right"
              size={ICON_SIZE}
            />
          </Pressable>
        ) : (
          <>
            <Button
              disabled={disabled}
              fullWidth
              label={t(conflict ? 'planning.keep' : 'planning.save')}
              leadingIcon={
                conflict ? undefined : (
                  <Lucide
                    accessible={false}
                    color={colors.actionOnPrimary}
                    name="check"
                    size={ICON_SIZE}
                  />
                )
              }
              loading={loading}
              onPress={onSave}
              shape="pill"
              variant={conflict ? 'secondary' : 'primary'}
            />
            <Text
              color="textSupporting"
              style={{ textAlign: 'center' }}
              variant="caption"
            >
              {t(conflict ? 'planning.conflictHint' : 'planning.draftHint')}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

export default PlanCard;
