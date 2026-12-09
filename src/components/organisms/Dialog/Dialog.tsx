import type { ReactNode } from 'react';

import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Button, Text } from '@/components/atoms';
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

const ILLUSTRATION_WIDTH = 96;
const ILLUSTRATION_HEIGHT = 72;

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
      <View
        style={[layout.itemsCenter, layout.justifyCenter]}
        testID="dialog-illustration"
      >
        {illustration ?? (
          <AssetByVariant
            accessible={false}
            path={tone === 'destructive' ? 'dialog-delete' : 'dialog-confirm'}
            resizeMode="contain"
            style={{
              height: ILLUSTRATION_HEIGHT,
              width: ILLUSTRATION_WIDTH,
            }}
            testID={`dialog-${tone}-illustration`}
            variantOverride="default"
          />
        )}
      </View>
      <Text
        accessibilityRole="header"
        style={{ textAlign: 'center' }}
        variant="heading3"
      >
        {title}
      </Text>
      <Text
        color="textSupporting"
        style={{ textAlign: 'center' }}
        variant="bodySmall"
      >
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
