const config = jest.requireActual<{
  resolver: {
    assetExts: string[];
    blockList: RegExp[];
    sourceExts: string[];
  };
}>('./metro.config.js');

it.each([
  String.raw`C:\project\node_modules\react-native-screens\android\.cxx`,
  String.raw`C:\project\node_modules\react-native-screens\android\.cxx\Debug\x86_64\CMakeTmp`,
  String.raw`C:\project\android\app\.cxx\Debug\arm64-v8a`,
  String.raw`C:\project\android\.gradle\9.0.0`,
  String.raw`C:\project\android\app\build\generated`,
  '/project/node_modules/react-native-worklets/android/build',
  '/project/node_modules/react-native-worklets/android/.cxx/Debug/CMakeTmp',
  '/project/android/build/reports',
])('does not watch disposable native build directories: %s', (path) => {
  expect(config.resolver.blockList.some((pattern) => pattern.test(path))).toBe(
    true,
  );
});

it.each([
  '/project/src/screens/Activity/Activity.tsx',
  '/project/node_modules/react-native-screens/src/index.tsx',
  '/project/node_modules/some-library/build/index.js',
  '/project/src/theme/assets/images/botanical-waves.png',
])('still watches source and dependency JavaScript: %s', (path) => {
  expect(config.resolver.blockList.some((pattern) => pattern.test(path))).toBe(
    false,
  );
});

it('keeps SVG transformation and the default test-directory exclusion', () => {
  expect(config.resolver.assetExts).not.toContain('svg');
  expect(config.resolver.sourceExts).toContain('svg');
  expect(
    config.resolver.blockList.some(
      (pattern) =>
        pattern.test(String.raw`C:\project\__tests__\example.js`) ||
        pattern.test('/project/__tests__/example.js'),
    ),
  ).toBe(true);
});

it('uses compatible flags so Metro can combine all blocklist patterns', () => {
  expect(
    new Set(config.resolver.blockList.map((pattern) => pattern.flags)).size,
  ).toBe(1);
});
