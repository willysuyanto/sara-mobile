import type {
  ToastConfig,
  ToastConfigParams,
} from 'react-native-toast-message';

import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { Toast as MeridianToast } from '@/components/molecules';

const TOAST_OFFSET = 16;
const TOAST_WIDTH = '90%';

type FrameProperties = {
  readonly message: string;
  readonly tone: 'danger' | 'info' | 'success';
};

function ErrorToast({ text1 }: ToastConfigParams<unknown>) {
  return <ToastFrame message={text1 ?? ''} tone="danger" />;
}

function InfoToast({ text1 }: ToastConfigParams<unknown>) {
  return <ToastFrame message={text1 ?? ''} tone="info" />;
}

function SuccessToast({ text1 }: ToastConfigParams<unknown>) {
  return <ToastFrame message={text1 ?? ''} tone="success" />;
}

function ToastFrame({ message, tone }: FrameProperties) {
  return (
    <View style={{ width: TOAST_WIDTH }}>
      <MeridianToast message={message} tone={tone} />
    </View>
  );
}

const config: ToastConfig = {
  error: ErrorToast,
  info: InfoToast,
  success: SuccessToast,
};

function ToastHost() {
  const insets = useSafeAreaInsets();
  return <Toast config={config} topOffset={insets.top + TOAST_OFFSET} />;
}

export default ToastHost;
