/**
 * Config plugin: point Gradle at a newer CMake on Windows dev machines.
 *
 * Why: react-native-reanimated (a dependency of expo-router) compiles C++ with
 * object paths > 260 chars. AGP's default CMake 3.22.1 ships ninja 1.10, which
 * cannot create long paths on Windows even when LongPathsEnabled=1.
 * CMake 3.31.x ships ninja 1.12, which can.
 *
 * How: writes `cmake.dir=` into android/local.properties (machine-specific file,
 * never committed) during `expo prebuild`. No-op on macOS/Linux and in CI/EAS.
 *
 * This is the CNG way to change native config: we never hand-edit android/.
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';

function withAndroidCmakeDir(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
      if (process.platform !== 'win32' || !sdk) return cfg;

      const cmakeDir = path.join(sdk, 'cmake', CMAKE_VERSION);
      if (!fs.existsSync(cmakeDir)) {
        console.warn(`[with-android-cmake-dir] ${cmakeDir} not found. Install it with: sdkmanager "cmake;${CMAKE_VERSION}"`);
        return cfg;
      }

      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      const lines = existing.split(/\r?\n/).filter((l) => l && !l.startsWith('cmake.dir='));
      // Properties files treat backslash as an escape character.
      lines.push(`cmake.dir=${cmakeDir.replace(/\\/g, '/')}`);
      fs.writeFileSync(file, lines.join('\n') + '\n');
      return cfg;
    },
  ]);
}

module.exports = withAndroidCmakeDir;
