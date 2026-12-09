'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import {
  DataThemeProvider,
  IconProvider,
  ThemeProvider,
  ToastProvider,
} from '@once-ui-system/core';
// LayoutProvider from /next, not the package root: only this one routes
// Once UI links and images through next/link and next/image.
import { LayoutProvider } from '@once-ui-system/core/next';
import { dataStyle, style } from '@/resources/once-ui.config';
import { appIcons } from '@/resources/icons';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <LayoutProvider>
        <ThemeProvider {...style}>
          <DataThemeProvider {...dataStyle}>
            <ToastProvider>
              <IconProvider icons={appIcons}>{children}</IconProvider>
            </ToastProvider>
          </DataThemeProvider>
        </ThemeProvider>
      </LayoutProvider>
    </QueryClientProvider>
  );
}
