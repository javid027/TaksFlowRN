/**
 * render() with the app's root providers, the ones every screen has in
 * src/app/_layout.tsx. Without GestureHandlerRootView, any swipeable row throws.
 *
 * Testing Library 14: render (and fireEvent) are ASYNC: they await React 19's
 * rendering. Always `await renderWithProviders(...)`.
 */
import { render, type RenderOptions } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

function Providers({ children }: { children: ReactNode }) {
  return <GestureHandlerRootView style={{ flex: 1 }}>{children}</GestureHandlerRootView>;
}

export function renderWithProviders(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return render(ui, { wrapper: Providers, ...options });
}
