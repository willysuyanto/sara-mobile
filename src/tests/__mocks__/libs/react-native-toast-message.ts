jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: Object.assign(
    jest.fn(() => undefined),
    {
      hide: jest.fn(),
      show: jest.fn(),
    },
  ),
}));
