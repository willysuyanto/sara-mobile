# Development

## Run locally

Use Node.js 22.11 or later and Yarn Classic (v1). Set up Android Studio, the Android SDK, and JDK 17 for Android; use macOS with Xcode and CocoaPods for iOS.

1. Run `yarn install`. For iOS, also run `yarn pod-install`.
2. Copy [`.env.example`](../.env.example) to `.env`. Set `BASE_URL` to the running SARA backend, including `/api`: use `http://localhost:3000/api` for the iOS simulator or `http://10.0.2.2:3000/api` for the Android emulator. On a physical device, use a reachable host address and check the server bind address and firewall. Keep `.env` local.
3. Start Metro with `yarn start`, then run `yarn android` or `yarn ios` in another terminal.

Real OTP delivery requires `RESEND_API_KEY` and `RESEND_FROM_EMAIL` on the **backend**. Use a verified sending domain for real recipients; the default Resend sender restricts delivery. Never put those values in the mobile `.env`. After adding the secure-storage dependency, rebuild both native apps before testing sign-in, relaunch, and sign-out.

## Inspect network requests

Set `MODE=development` in `.env` and reload the app. Every API request is logged
to the React Native DevTools console with its method, URL, status, and JSON
response body. Authentication response bodies are omitted to avoid exposing
passwords and tokens. For safety, the logger only runs in debug builds.

Start React Native DevTools from the Metro terminal with `j` and open the Console
panel.

## Change the API URL without a release

In the app's Firebase project, publish a Remote Config String parameter named `base_url`. Set it to an HTTPS URL, with an optional API path but no credentials, query string, or fragment.

Debug builds prefer a configured `BASE_URL`. Otherwise, the app checks Remote Config when it first needs the backend after a full restart. Firebase may reuse results for five minutes. A failed fetch can still use a previously activated URL; without a valid activated value, the app uses `BASE_URL`. Release builds require HTTPS. The selected URL stays fixed until the app restarts, and saved sessions are restored only against the backend that issued them.

## Verify a change

```bash
yarn test --runInBand path/to/file.test.tsx  # Run one test file while iterating
sh scripts/verify.sh                       # Run the same gate as PR Checks
```

Use [TestAppWrapper](../src/tests/TestAppWrapper.tsx) when a component needs app providers. Jest uses native-module mocks; use a simulator or device to verify behavior that depends on native modules. The [PR checks workflow](../.github/workflows/pr-checks.yml) runs lint and tests.

After adding or renaming a bundled font, run `npx react-native-asset` and rebuild the native app. Reloading Metro alone won't update the bundled files.

## Windows native compiler crashes

Worklets, Reanimated, and NitroModules compile C++. Gradle uses one worker by
default; on Windows, a CMake/Ninja job pool also limits native compilation and
linking to one job per native build. Gradle's worker limit alone does not limit
Ninja's compiler processes. This reduces peak memory at the cost of build speed.

For a connected Android device, build only its architecture while developing:

```sh
yarn android --active-arch-only
```

If Clang reports `LLVM ERROR: out of memory`, or Ninja reports that the paging
file is too small, close memory-heavy applications and check Windows virtual
memory settings (a system-managed paging file needs free disk space). Do not
increase Gradle's heap to fix a native compiler allocation failure; that leaves
less memory for Clang. A generic `clang frontend command failed due to signal`
without an allocation error needs its earlier diagnostic lines investigated too.

No native cache deletion, dependency downgrade, or architecture removal is
required for this memory limit. After adding a native dependency, a successful
native rebuild is still required; restarting Metro is not enough.

## Native build caching

Ninja keeps object files under `node_modules/<library>/android/.cxx/Debug/<hash>/<abi>`
and the app's own `.cxx` directory. A normal rebuild reuses them, so most of a
second build is linking and Java work. Keep those directories:

- Do not run `gradlew clean` or delete `.cxx` between routine builds.
- Delete only the affected library's `.cxx` when a previous build was killed and
  Ninja reports a locked `.ninja_deps`, or after changing NDK, CMake, ABI, or the
  library version.
- Build one ABI locally (`--active-arch-only` or
  `-PreactNativeArchitectures=arm64-v8a`). The default property is now
  `arm64-v8a`: 64-bit ARM covers current phones, while `armeabi-v7a` is legacy
  32-bit and `x86`/`x86_64` are emulators. `yarn android` also passes
  `--active-arch-only`, so it targets the connected device; a plain Gradle build
  uses the property. Multiple devices need the single target to be unambiguous
  (for example, disconnect the other one).

Gradle's local build cache is enabled (`org.gradle.caching=true`). For extra C/C++
reuse across clean builds, install [`ccache`](https://ccache.dev/) and pass it as
the compiler launcher; it also survives deleted `.cxx` folders. CMake arguments
are injected in `android/build.gradle` for every subproject:

```gradle
arguments("-DCMAKE_C_COMPILER_LAUNCHER=ccache",
          "-DCMAKE_CXX_COMPILER_LAUNCHER=ccache")
```

Expect the first build after enabling it to be slow; later builds hit the cache.
Do not combine this with multi-job native pools unless memory allows it.

Metro excludes native `.cxx`/`.gradle` caches and Android build output, including
those under `node_modules`. CMake creates and deletes temporary directories while
building; watching these can crash Metro's Windows fallback watcher with `ENOENT`.
Dependency JavaScript in ordinary `build/` folders remains available. Restart
Metro after changing its configuration.
