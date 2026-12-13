import { useTranslation } from 'react-i18next';
import { TextInput } from 'react-native';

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
  readonly onClose: () => void;
  readonly onSubmit: () => void;
  readonly onText: (text: string) => void;
  readonly text?: string;
};
const MIN_REVIEW_HEIGHT = 120;
const MAX_REVIEW_HEIGHT = 240;

export default function PlannerMediaReview({
  busy,
  onClose,
  onSubmit,
  onText,
  text = undefined,
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters } = useTheme();
  const maximum = MAX_COMMAND_LENGTH;
  return (
    <BottomSheet
      onClose={onClose}
      title={t('planning.api.reviewTitle')}
      visible={text !== undefined}
    >
      <Text color="textSupporting" variant="bodySmall">
        {t('planning.api.reviewHelp')}
      </Text>
      <Text color="textSupporting" variant="caption">
        {t('planning.conversations.reviewNotice')}
      </Text>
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
