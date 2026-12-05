import type { PropsWithChildren } from 'react';

import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

type Properties = PropsWithChildren<{
  readonly onClose: () => void;
  readonly placement?: 'bottom' | 'center';
  readonly visible: boolean;
}>;

const DIALOG_MAX_WIDTH = 326;
const MAX_HEIGHT = '90%';
const MINIMUM_BOTTOM_PADDING = 20;

function Overlay({
  children = undefined,
  onClose,
  placement = 'center',
  visible,
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal onRequestClose={onClose} transparent visible={visible}>
      <KeyboardAvoidingView
        accessibilityViewIsModal
        behavior="padding"
        onAccessibilityEscape={onClose}
        style={[
          layout.flex_1,
          placement === 'bottom' ? layout.justifyEnd : layout.justifyCenter,
          { paddingTop: insets.top },
        ]}
      >
        <Pressable
          accessibilityLabel={t('common_close')}
          accessibilityRole="button"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          testID="overlay-backdrop"
        />
        <View
          style={[
            placement === 'bottom' ? borders.roundedTop_24 : borders.rounded_24,
            {
              alignSelf: 'center',
              backgroundColor: colors.bgSurface,
              maxHeight: MAX_HEIGHT,
              maxWidth: placement === 'center' ? DIALOG_MAX_WIDTH : undefined,
              paddingBottom:
                placement === 'bottom'
                  ? Math.max(insets.bottom, MINIMUM_BOTTOM_PADDING)
                  : 0,
              width: placement === 'center' ? '90%' : '100%',
            },
          ]}
        >
          <ScrollView
            contentContainerStyle={[gutters.padding_24, gutters.gap_16]}
            keyboardShouldPersistTaps="always"
            style={{ flexGrow: 0 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default Overlay;
