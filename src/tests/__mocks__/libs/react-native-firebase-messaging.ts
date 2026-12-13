/* eslint-disable unicorn/no-null -- FCM returns null when no launch notification exists. */
const mockUnsubscribeMessaging = () => {};
jest.mock('@react-native-firebase/messaging', () => ({
  getInitialNotification: jest.fn().mockResolvedValue(null),
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn().mockResolvedValue('test-fcm-token'),
  isDeviceRegisteredForRemoteMessages: jest.fn(() => true),
  onMessage: jest.fn(() => mockUnsubscribeMessaging),
  onNotificationOpenedApp: jest.fn(() => mockUnsubscribeMessaging),
  onTokenRefresh: jest.fn(() => mockUnsubscribeMessaging),
  registerDeviceForRemoteMessages: jest.fn().mockResolvedValue(undefined),
  setBackgroundMessageHandler: jest.fn(),
}));
