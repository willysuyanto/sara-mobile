import type { ReactNode } from 'react';

import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Button, Text } from '@/components/atoms';
import Overlay from '@/components/templates/Overlay/Overlay';

type Properties = {
  readonly cancelLabel: string;
  readonly confirmLabel: string;
  readonly description: string;
  readonly illustration?: ReactNode;
  readonly loading?: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly title: string;
  readonly tone?: 'destructive' | 'primary';
  readonly visible: boolean;
};

function Dialog({
  cancelLabel,
  confirmLabel,
  description,
  illustration = undefined,
  loading = false,
  onClose,
  onConfirm,
  title,
  tone = 'primary',
  visible,
}: Properties) {
  const { gutters, layout } = useTheme();

  return (
    <Overlay onClose={onClose} visible={visible}>
      {illustration}
      <Text accessibilityRole="header" variant="heading3">
        {title}
      </Text>
      <Text color="textSupporting" variant="bodySmall">
        {description}
      </Text>
      <View style={[layout.row, gutters.gap_12]}>
        <View style={layout.flex_1}>
          <Button
            fullWidth
            label={cancelLabel}
            onPress={onClose}
            shape="pill"
            variant="secondary"
          />
        </View>
        <View style={layout.flex_1}>
          <Button
            fullWidth
            label={confirmLabel}
            loading={loading}
            onPress={onConfirm}
            shape="pill"
            variant={tone}
          />
        </View>
      </View>
    </Overlay>
  );
}

export default Dialog;
