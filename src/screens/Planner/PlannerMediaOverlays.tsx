import type usePlannerMedia from './usePlannerMedia';

import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/components/atoms';
import { BottomSheet, Dialog } from '@/components/organisms';

type Properties = {
  readonly media: ReturnType<typeof usePlannerMedia>;
  readonly preview?: boolean;
};

export default function PlannerMediaOverlays({
  media,
  preview = false,
}: Properties) {
  const { t } = useTranslation();
  const blocked =
    media.problem === 'cameraBlocked' || media.problem === 'microphoneBlocked';
  return (
    <>
      <BottomSheet
        onClose={() => {
          media.closeSheet();
        }}
        title={t('planning.attachTitle')}
        visible={media.sheet}
      >
        <Text color="textSupporting" variant="bodySmall">
          {t(
            preview ? 'planning.media.localNotice' : 'planning.api.mediaNotice',
          )}
        </Text>
        <Button
          label={t('planning.media.photo')}
          onPress={() => {
            void media.choose('image');
          }}
          variant="secondary"
        />
        <Button
          label={t('planning.media.camera')}
          onPress={() => {
            void media.choose('camera');
          }}
          variant="secondary"
        />
        <Button
          label={t('planning.media.document')}
          onPress={() => {
            void media.choose('document');
          }}
          variant="secondary"
        />
      </BottomSheet>
      <Dialog
        cancelLabel={t('activityFlow.cancel')}
        confirmLabel={t(
          blocked ? 'planning.media.settings' : 'planning.media.ok',
        )}
        description={
          media.problem ? t(`planning.media.problems.${media.problem}`) : ''
        }
        onClose={() => {
          media.clearProblem();
        }}
        onConfirm={
          blocked
            ? () => {
                void media.settings();
              }
            : media.clearProblem
        }
        title={t('planning.media.title')}
        visible={media.problem !== undefined}
      />
    </>
  );
}
