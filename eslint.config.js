// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const { allExtensions } = require('eslint-config-expo/flat/utils/extensions');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*'],
  },
  {
    settings: {
      'import/resolver': {
        // `@/…` aliases come from tsconfig `paths`. Give the TypeScript resolver the
        // same platform suffixes Metro uses (.ios/.android/.native), so
        // `@/core/haptics/haptics` resolves to haptics.ios.ts / haptics.android.ts.
        typescript: { project: './tsconfig.json', extensions: allExtensions },
        node: { extensions: allExtensions },
      },
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // TypeScript already verifies these (typescript-eslint's recommendation), and
      // eslint-plugin-import can't follow `export *` of enum-only `.types` modules
      // (false positives on Notifications.AndroidImportance, for example).
      'import/named': 'off',
      'import/namespace': 'off',
      'import/default': 'off',
    },
  },
]);
