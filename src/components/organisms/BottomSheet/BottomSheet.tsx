import type { PropsWithChildren } from 'react';

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { IconButton, Text } from '@/components/atoms';
import Overlay from '@/components/templates/Overlay/Overlay';

type Properties = PropsWithChildren<{
  readonly onClose: () => void;
  readonly title: string;
  readonly visible: boolean;
}>;

const HANDLE_WIDTH = 36;

function BottomSheet({
  children = undefined,
  onClose,
  title,
  visible,
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <Overlay onClose={onClose} placement="bottom" visible={visible}>
      <View
        style={[
          borders.rounded_1000,
          {
            alignSelf: 'center',
            backgroundColor: colors.textSecondary,
            height: 5,
            width: HANDLE_WIDTH,
          },
        ]}
      />
      <View style={[layout.row, layout.itemsCenter, gutters.gap_12]}>
        <Text
          accessibilityRole="header"
          style={layout.flex_1}
          variant="heading3"
        >
          {title}
        </Text>
        <IconButton
          accessibilityLabel={t('common_close')}
          icon="x"
          onPress={onClose}
          variant="tertiary"
        />
      </View>
      {children}
    </Overlay>
  );
}

export default BottomSheet;
