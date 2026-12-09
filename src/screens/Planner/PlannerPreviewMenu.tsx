import type { PlannerScenario } from './demo';

import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/components/atoms';
import { BottomSheet } from '@/components/organisms';

import { PLANNER_SCENARIOS } from './demo';

type Properties = {
  readonly onClose: () => void;
  readonly onSelect: (scenario: PlannerScenario) => void;
  readonly visible: boolean;
};

function PlannerPreviewMenu({ onClose, onSelect, visible }: Properties) {
  const { t } = useTranslation();
  if (!__DEV__) return undefined;
  return (
    <BottomSheet
      onClose={onClose}
      title={t('planning.review.title')}
      visible={visible}
    >
      <Text color="textSupporting" variant="bodySmall">
        {t('planning.review.notice')}
      </Text>
      {PLANNER_SCENARIOS.map((scenario) => (
        <Button
          key={scenario}
          label={t(`planning.review.scenarios.${scenario}`)}
          onPress={() => {
            onClose();
            onSelect(scenario);
          }}
          variant="tertiary"
        />
      ))}
    </BottomSheet>
  );
}

export default PlannerPreviewMenu;
