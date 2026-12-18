/**
 * Jest runs every test twice: once resolving like iOS (`Button.ios.tsx`), once
 * like Android (`Button.android.tsx`). Same idea as the two typecheck passes.
 * jest-expo supplies the React Native environment and mocks for Expo modules.
 */
const shared = {
  // Metro reads tsconfig "paths"; Jest doesn't, so mirror them here.
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@modules/(.*)$': '<rootDir>/modules/$1',
  },
  // Order matters: our pre-setup mocks must exist before Gesture Handler's setup runs.
  setupFiles: ['<rootDir>/jest.preSetup.js', 'react-native-gesture-handler/jestSetup.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // Reanimated 4 + Worklets ship a resolver that swaps their native entry
  // points for the pure-JS (web) implementations, which run in Node.
  resolver: 'react-native-reanimated/jest/resolver',
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
};

module.exports = {
  globalSetup: '<rootDir>/jest.globalSetup.js',
  projects: [
    { ...shared, preset: 'jest-expo/ios', displayName: 'ios' },
    { ...shared, preset: 'jest-expo/android', displayName: 'android' },
  ],
};
