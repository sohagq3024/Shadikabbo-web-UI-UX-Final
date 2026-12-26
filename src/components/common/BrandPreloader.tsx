import React, { useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface BrandPreloaderProps {
  /** Change this key to replay a fast 1% -> 100% transition between pages. */
  routeKey?: string;
}

/**
 * Ultra-fast, GPU-smooth 1% -> 100% brand splash loader in Shadikabbo logo colors
 * (Pure White #FFFFFF, Royal Navy #11165A / #1F2687, Crimson #D91B2B).
 * Plays smoothly on initial load (820ms) and optionally replays quickly (440ms)
 * on page transitions when `routeKey` changes.
 */
export const BrandPreloader: React.FC<BrandPreloaderProps> = ({ routeKey }) => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [runId, setRunId] = useState(0);
  const isFirstMount = useRef(true);
  const lastRouteKey = useRef(routeKey);
  const percentRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      lastRouteKey.current = routeKey;
      return;
    }
    if (routeKey !== undefined && routeKey !== lastRouteKey.current) {
      lastRouteKey.current = routeKey;
      setLeaving(false);
      setVisible(true);
      setRunId((n) => n + 1);
    }
  }, [routeKey]);

  useEffect(() => {
    if (!visible) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      setVisible(false);
      return;
    }

    const duration = runId === 0 ? 820 : 420;
    const holdMs = runId === 0 ? 110 : 70;
    const exitMs = runId === 0 ? 280 : 220;
    const start = performance.now();
    let rafId = 0;
    let leaveTimer = 0;
    let hideTimer = 0;
    let lastShown = -1;

    if (barRef.current) barRef.current.style.transform = 'scaleX(0.01)';
    if (percentRef.current) percentRef.current.textContent = '1%';

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.min(100, Math.max(1, Math.round(1 + eased * 99)));

      if (value !== lastShown) {
        lastShown = value;
        if (percentRef.current) percentRef.current.textContent = `${value}%`;
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${(0.01 + eased * 0.99).toFixed(4)})`;
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        leaveTimer = window.setTimeout(() => {
          setLeaving(true);
          hideTimer = window.setTimeout(() => setVisible(false), exitMs);
        }, holdMs);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (leaveTimer) window.clearTimeout(leaveTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [runId, visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Shadikabbo"
      className={`brand-preloader fixed inset-0 z-[120] flex flex-col items-center justify-center px-6 ${
        leaving ? 'brand-preloader--leave pointer-events-none' : ''
      }`}
    >
      <div className="flex w-full max-w-[290px] sm:max-w-[330px] flex-col items-center">
        <div className="brand-preloader__logo mb-6">
          <BrandLogo size="lg" inverted={false} />
        </div>

        <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#EEF1FA] ring-1 ring-[#DCE1F0]/80">
          <div
            ref={barRef}
            className="brand-preloader__bar h-full w-full origin-left rounded-full"
            style={{ transform: 'scaleX(0.01)' }}
          />
          <div className="brand-preloader__shine" aria-hidden="true" />
        </div>

        <div className="mt-3 flex w-full items-center justify-between text-xs font-semibold">
          <span className="tracking-[0.06em] uppercase text-[#555E7A]">Loading</span>
          <span
            ref={percentRef}
            className="text-sm font-black tracking-tight text-[#11165A] tabular-nums"
          >
            1%
          </span>
        </div>
      </div>
    </div>
  );
};

interface BrandLoaderProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Reusable inline 1% -> 96% smooth branded progress loader for Suspense boundaries,
 * tables, membership checks, and data fetches.
 */
export const BrandLoader: React.FC<BrandLoaderProps> = ({
  label = 'Loading…',
  compact = false,
  className = '',
}) => {
  const percentRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      if (percentRef.current) percentRef.current.textContent = '100%';
      if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
      return;
    }

    const start = performance.now();
    let rafId = 0;
    let lastShown = -1;

    const tick = (now: number) => {
      const elapsed = now - start;
      // Fast asymptotic approach to 96% so it always feels alive without falsely stalling at 100%
      const progress = 1 - Math.exp(-elapsed / 480);
      const eased = Math.min(0.96, progress);
      const value = Math.min(96, Math.max(1, Math.round(1 + eased * 95)));

      if (value !== lastShown) {
        lastShown = value;
        if (percentRef.current) percentRef.current.textContent = `${value}%`;
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${(0.02 + eased * 0.94).toFixed(4)})`;
      }

      if (eased < 0.955) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center ${
        compact
          ? 'rounded-2xl border border-[#E8ECF4] bg-white px-5 py-10'
          : 'min-h-[55vh] w-full bg-white px-6 py-16'
      } ${className}`}
    >
      <div className={`flex w-full flex-col items-center ${compact ? 'max-w-[240px]' : 'max-w-[290px]'}`}>
        {!compact && (
          <div className="brand-preloader__logo mb-5">
            <BrandLogo size="md" inverted={false} />
          </div>
        )}

        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#EEF1FA] ring-1 ring-[#DCE1F0]/80">
          <div
            ref={barRef}
            className="brand-preloader__bar h-full w-full origin-left rounded-full"
            style={{ transform: 'scaleX(0.02)' }}
          />
          <div className="brand-preloader__shine" aria-hidden="true" />
        </div>

        <div className="mt-2.5 flex w-full items-center justify-between gap-3 text-xs font-semibold">
          <span className="truncate text-[#555E7A]">{label}</span>
          <span ref={percentRef} className="shrink-0 font-black text-[#11165A] tabular-nums">
            1%
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Frosted overlay brand loader for modal lazy-loading fallbacks (Login, Profile Detail).
 */
export const BrandOverlayLoader: React.FC<{ label?: string }> = ({ label = 'Loading…' }) => (
  <div
    role="status"
    aria-live="polite"
    className="dash-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#11165A]/30 px-4 backdrop-blur-[4px]"
  >
    <div className="dash-modal-pop w-full max-w-[300px] rounded-2xl border border-[#E8ECF4] bg-white p-6 shadow-[0_24px_60px_-24px_rgba(17,22,90,0.35)]">
      <BrandLoader compact label={label} className="!border-0 !bg-transparent !p-0" />
    </div>
  </div>
);

export default BrandPreloader;
