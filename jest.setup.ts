/**
 * Global test setup.
 *
 * Native modules don't exist in Jest (it runs in Node, not on a device), so
 * libraries ship their own JS stand-ins. Only what our tests touch is set up.
 */
// Reanimated 4: replaces worklets/shared values with synchronous JS versions.
import { setUpTests } from 'react-native-reanimated';

setUpTests();

