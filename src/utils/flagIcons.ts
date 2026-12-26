import { useEffect } from 'react';

// Load the large flag stylesheet only for components that display country flags.
let flagCss: Promise<unknown> | null = null;

export function ensureFlagIcons(): Promise<unknown> {
  if (!flagCss) flagCss = import('flag-icons/css/flag-icons.min.css');
  return flagCss;
}

export function useFlagIcons(enabled = true): void {
  useEffect(() => {
    if (enabled) {
      void ensureFlagIcons().catch((error: unknown) => {
        console.warn('Country flags could not be loaded. Check the connection and reload the form.', error);
      });
    }
  }, [enabled]);
}
