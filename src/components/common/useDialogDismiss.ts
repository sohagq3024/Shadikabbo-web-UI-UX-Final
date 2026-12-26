import { useEffect, useRef } from 'react';

/** Only the topmost dialog reacts; clicking inside never dismisses a form. */
export function useDialogDismiss(open: boolean, close: () => void) {
  const overlay = useRef<HTMLDivElement>(null);
  const onClose = useRef(close);
  onClose.current = close;
  useEffect(() => {
    if (!open) return;
    const topmost = () => Array.from(document.querySelectorAll('[data-dialog-overlay]')).at(-1) === overlay.current;
    const pointer = (event: PointerEvent) => {
      if (event.target === overlay.current && topmost()) onClose.current();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && topmost()) {
        event.preventDefault(); onClose.current();
      }
    };
    document.addEventListener('pointerdown', pointer);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', pointer); document.removeEventListener('keydown', key); };
  }, [open]);
  return overlay;
}
