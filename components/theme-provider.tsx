'use client';

import { ThemeProvider as NextThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';

/**
 * Wraps next-themes so `.dark` on <html> is the single source of truth
 * for every dark-theme CSS variable in app/globals.css. Defaults to
 * the graphite edition. Saved theme preferences still take priority.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      {children}
    </NextThemeProvider>
  );
}
