jest.mock('@react-native-documents/picker', () => ({
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error: unknown) =>
    typeof error === 'object' && error !== null && 'code' in error,
  pick: jest.fn().mockRejectedValue({ code: 'OPERATION_CANCELED' }),
  releaseSecureAccess: jest.fn().mockResolvedValue([]),
  types: { pdf: 'application/pdf' },
}));
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn().mockResolvedValue({ didCancel: true }),
  launchImageLibrary: jest.fn().mockResolvedValue({ didCancel: true }),
}));
jest.mock('react-native-file-access', () => ({
  Dirs: { CacheDir: '/cache' },
  FileSystem: {
    cp: jest.fn().mockResolvedValue(undefined),
    exists: jest.fn().mockResolvedValue(false),
    readFile: jest.fn().mockResolvedValue('JVBERi0xLjc='),
    readFileChunk: jest.fn().mockResolvedValue('JVBERi0xLjc='),
    stat: jest.fn().mockResolvedValue({
      filename: 'notes.pdf',
      lastModified: 0,
      path: '/cache/file',
      size: 100,
      type: 'file',
    }),
    unlink: jest.fn().mockResolvedValue(undefined),
  },
}));
jest.mock('react-native-audio-record', () => ({
  __esModule: true,
  default: {
    init: jest.fn(),
    start: jest.fn(),
    stop: jest.fn().mockResolvedValue('/documents/sara-planner-test.wav'),
  },
}));
