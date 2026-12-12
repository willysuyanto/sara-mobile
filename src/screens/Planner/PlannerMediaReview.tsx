import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';

import {
  MAX_BATCH_TEXT_LENGTH,
  MAX_COMMAND_LENGTH,
} from '@/hooks/domain/planner/schema';
import { useTheme } from '@/theme';
import { textStyles } from '@/theme/tokens';

import { Button, Text } from '@/components/atoms';
import { BottomSheet } from '@/components/organisms';

type Properties = {
  readonly busy: boolean;
  readonly mode: 'batch' | 'single';
  readonly onClose: () => void;
  readonly onMode: (mode: 'batch' | 'single') => void;
  readonly onSubmit: () => void;
  readonly onText: (text: string) => void;
  readonly text?: string;
};
const MIN_REVIEW_HEIGHT = 120;
const MAX_REVIEW_HEIGHT = 240;

export default function PlannerMediaReview({
  busy,
  mode,
  onClose,
  onMode,
  onSubmit,
  onText,
  text = undefined,
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();
  const maximum =
    mode === 'single' ? MAX_COMMAND_LENGTH : MAX_BATCH_TEXT_LENGTH;
  return (
    <BottomSheet
      onClose={onClose}
      title={t('planning.api.reviewTitle')}
      visible={text !== undefined}
    >
      <Text color="textSupporting" variant="bodySmall">
        {t('planning.api.reviewHelp')}
      </Text>
      <View style={[layout.row, gutters.gap_8]}>
        <View style={layout.flex_1}>
          <Button
            disabled={busy}
            label={t('planning.api.single')}
            onPress={() => {
              onMode('single');
            }}
            size="sm"
            variant={mode === 'single' ? 'primary' : 'secondary'}
          />
        </View>
        <View style={layout.flex_1}>
          <Button
            disabled={busy}
            label={t('planning.api.batch')}
            onPress={() => {
              onMode('batch');
            }}
            size="sm"
            variant={mode === 'batch' ? 'primary' : 'secondary'}
          />
        </View>
      </View>
      <TextInput
        accessibilityLabel={t('planning.api.reviewTitle')}
        editable={!busy}
        maxLength={MAX_BATCH_TEXT_LENGTH}
        multiline
        onChangeText={onText}
        selectionColor={colors.actionPrimary}
        style={[
          textStyles.body,
          borders.rounded_12,
          gutters.padding_12,
          {
            backgroundColor: colors.bgCanvas,
            borderColor: colors.borderControl,
            borderWidth: 1,
            color: colors.textPrimary,
            maxHeight: MAX_REVIEW_HEIGHT,
            minHeight: MIN_REVIEW_HEIGHT,
            textAlignVertical: 'top',
          },
        ]}
        testID="planner-review-text"
        value={text ?? ''}
      />
      <Text
        accessibilityLiveRegion="polite"
        color={
          (text?.length ?? 0) > maximum ? 'statusDanger' : 'textSupporting'
        }
        variant="caption"
      >
        {t('planning.api.reviewLength', { count: text?.length ?? 0, maximum })}
      </Text>
      <Button
        disabled={
          busy || !text || text.trim().length < 4 || text.length > maximum
        }
        fullWidth
        label={t('planning.api.useReviewed')}
        onPress={onSubmit}
        shape="pill"
      />
    </BottomSheet>
  );
}
