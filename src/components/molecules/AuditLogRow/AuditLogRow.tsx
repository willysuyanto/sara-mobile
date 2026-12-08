import type { AuditEntry } from '@/mocks/mainFlow';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Badge, BrandSymbol, Text } from '@/components/atoms';

type Properties = {
  readonly connectsToNext?: boolean;
  readonly entry: AuditEntry;
};

const ACTOR_SIZE = 40;
const ICON_SIZE = 20;

function AuditLogRow({ connectsToNext = false, entry }: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();
  const isSara = entry.actor === 'sara';

  return (
    <View style={[layout.row, gutters.gap_12]}>
      <View style={layout.itemsCenter}>
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            borders.rounded_1000,
            {
              backgroundColor: colors.bgSubtle,
              height: ACTOR_SIZE,
              width: ACTOR_SIZE,
            },
          ]}
        >
          {isSara ? (
            <BrandSymbol size={24} />
          ) : (
            <Lucide
              accessible={false}
              color={colors.actionPrimary}
              name="user"
              size={ICON_SIZE}
            />
          )}
        </View>
        {connectsToNext ? (
          <View
            style={[
              layout.flex_1,
              {
                backgroundColor: colors.borderSubtle,
                marginTop: 4,
                width: 1,
              },
            ]}
            testID="audit-connector"
          />
        ) : undefined}
      </View>

      <View style={[layout.flex_1, gutters.paddingBottom_16]}>
        <View style={[layout.row, layout.itemsCenter, gutters.gap_8]}>
          <Badge
            label={t(`main_flow.history.actor.${entry.actor}`)}
            tone={isSara ? 'success' : 'neutral'}
          />
          <Text color="textSupporting" variant="caption">
            · {t(`main_flow.history.actions.${entry.action}`)}
          </Text>
          <Text
            color="textMuted"
            style={[layout.flex_1, { textAlign: 'right' }]}
            variant="caption"
          >
            {t(`main_flow.history.entries.${entry.id}.time`)}
          </Text>
        </View>

        <Text style={gutters.marginTop_6} variant="heading4">
          {t(`main_flow.history.entries.${entry.id}.title`)}
        </Text>
        <Text color="textSupporting" variant="bodySmall">
          {t(`main_flow.history.entries.${entry.id}.detail`)}
        </Text>
      </View>
    </View>
  );
}

export default AuditLogRow;
