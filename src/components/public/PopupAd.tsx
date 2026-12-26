import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { PopupAdSetting } from '../../types';

const STORAGE_PREFIX = 'sk-popup-ad-seen-v';

function readFlag(storage: 'local' | 'session', key: string): boolean {
  try {
    const store = storage === 'local' ? window.localStorage : window.sessionStorage;
    return store.getItem(key) === '1';
  } catch {
    return false;
  }
}

function markSeen(ad: PopupAdSetting) {
  if (ad.frequency === 'always') return;
  try {
    const storage = ad.frequency === 'once' ? window.localStorage : window.sessionStorage;
    storage.setItem(`${STORAGE_PREFIX}${ad.version}`, '1');
  } catch {
    // Storage may be blocked in private browsing; the ad can appear again.
  }
}

function hasSeen(ad: PopupAdSetting) {
  if (ad.frequency === 'always') return false;
  const storage = ad.frequency === 'once' ? 'local' : 'session';
  return readFlag(storage, `${STORAGE_PREFIX}${ad.version}`);
}

export interface PopupAdProps {
  ad: PopupAdSetting;
  preview?: boolean;
  alwaysOnHome?: boolean;
  onClose?: () => void;
}

export const PopupAd: React.FC<PopupAdProps> = ({ ad, preview = false, alwaysOnHome = false, onClose }) => {
  const [open, setOpen] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [secondsUntilClose, setSecondsUntilClose] = useState(ad.closeDelaySeconds ?? 5);
  const closeButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const closeDelay = Math.min(120, Math.max(5, Math.floor(ad.closeDelaySeconds ?? 5)));

  useEffect(() => {
    setSecondsUntilClose(closeDelay);
    if (preview) {
      setOpen(true);
      return;
    }
    if (!alwaysOnHome && hasSeen(ad)) return;
    setOpen(true);
  }, [ad, alwaysOnHome, closeDelay, preview]);

  useEffect(() => {
    if (!open || secondsUntilClose <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsUntilClose((remaining) => Math.max(0, remaining - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, secondsUntilClose]);

  const close = useCallback(() => {
    if (secondsUntilClose > 0) return;
    if (!preview && !alwaysOnHome) markSeen(ad);
    setOpen(false);
    previousFocus.current?.focus?.();
    onClose?.();
  }, [ad, alwaysOnHome, onClose, preview, secondsUntilClose]);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => dialog.current?.focus(), 40);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = oldOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open && secondsUntilClose === 0) closeButton.current?.focus();
  }, [close, open, secondsUntilClose]);

  if (!open) return null;

  const canClose = secondsUntilClose === 0;
  const link = ad.linkUrl?.trim() || '';
  const isExternal = /^https?:\/\//i.test(link);
  const openInNewTab = ad.openInNewTab ?? isExternal;
  const linkProps = {
    href: link,
    target: openInNewTab ? '_blank' : undefined,
    rel: openInNewTab ? 'noopener noreferrer' : undefined,
    onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (!preview && !alwaysOnHome) markSeen(ad);
    },
  };

  const poster = (
    <img
      src={ad.imageUrl}
      alt={ad.altText || 'Site announcement'}
      onLoad={() => setImageReady(true)}
      className={`block h-auto max-h-[calc(100dvh-4rem)] w-full object-contain transition-opacity duration-200 ${imageReady ? 'opacity-100' : 'opacity-0'}`}
      loading="eager"
      decoding="async"
      fetchPriority="high"
    />
  );

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6" data-testid="popup-ad-overlay">
      <div className="popup-ad-fade absolute inset-0 bg-[#0b0f3d]/45 backdrop-blur-md backdrop-saturate-150" aria-hidden="true" />
      <div
        ref={dialog}
        className="popup-ad-pop relative w-full outline-none"
        style={{ maxWidth: 'min(460px, calc(100vw - 2rem))' }}
        role="dialog"
        aria-modal="true"
        aria-label={ad.altText || 'Announcement'}
        tabIndex={-1}
        data-testid="popup-ad"
      >
        <button
          ref={closeButton}
          type="button"
          onClick={close}
          disabled={!canClose}
          aria-label="Close"
          data-testid="button-close-popup-ad"
          className="absolute -right-2 -top-2 z-20 flex h-10 min-w-10 items-center justify-center gap-1 rounded-full bg-white px-2 text-[#1f2687] shadow-lg ring-2 ring-[#f2c75c] hover:bg-rose-50 hover:text-[#d91b2b] focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#F5B731] disabled:cursor-not-allowed disabled:opacity-90 sm:-right-4 sm:-top-4"
        >
          {canClose ? <X className="h-5 w-5" strokeWidth={2.6} /> : <span className="text-xs font-extrabold tabular-nums">{secondsUntilClose}</span>}
        </button>
        <div className="popup-ad-gold-frame rounded-[18px] p-[2px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]">
          <div className="relative overflow-hidden rounded-2xl">
          {link ? (
            <a {...linkProps} className={`relative block ${canClose ? '' : 'cursor-default'}`} data-testid="link-popup-ad">
              {poster}
            </a>
          ) : (
            <div className="relative">{poster}</div>
          )}
            {imageReady && <div className="popup-ad-image-shine" aria-hidden="true" />}
          </div>
        </div>
        {ad.buttonText?.trim() && link && (
          <a
            {...linkProps}
            className={`mt-3 flex w-full items-center justify-center rounded-xl bg-[#d91b2b] px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-white shadow-lg hover:bg-[#b91422] ${canClose ? '' : 'pointer-events-none opacity-60'}`}
          >
            {ad.buttonText.trim()}
          </a>
        )}
        {!canClose && <p className="sr-only" aria-live="polite">Close button available in {secondsUntilClose} seconds</p>}
      </div>
    </div>
  );
};

export default PopupAd;
