jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default:
    jest.requireActual<typeof import('react-native')>('react-native').View,
}));
