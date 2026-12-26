import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HeroMobileMockup } from '../../types';

interface HeroPhotoCarouselProps {
  slides: Array<HeroMobileMockup | undefined>;
  isLoading?: boolean;
  intervalMs?: number;
}

type Status = 'pending' | 'loaded' | 'failed';

/* Self-contained slideshow: all timer/observer state lives here so the rest of
   HeroSection never re-renders on a tick. */
export const HeroPhotoCarousel: React.FC<HeroPhotoCarouselProps> = ({
  slides,
  isLoading = false,
  intervalMs = 2000,
}) => {
  const items = useMemo(
    () =>
      slides
        .map((s) => ({
          url: s?.imageUrl || '',
          name: s?.nameAge || '',
          detail: s?.professionCity || '',
        }))
        .filter((s) => s.url),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slides[0]?.imageUrl, slides[0]?.nameAge, slides[0]?.professionCity,
     slides[1]?.imageUrl, slides[1]?.nameAge, slides[1]?.professionCity,
     slides[2]?.imageUrl, slides[2]?.nameAge, slides[2]?.professionCity],
  );

  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(true);
  const [docVisible, setDocVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const upd = () => setReduced(mq.matches);
    upd();
    mq.addEventListener('change', upd);
    return () => mq.removeEventListener('change', upd);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setDocVisible(!document.hidden);
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!items.length) return;
    if (status[items[index]?.url] !== 'loaded') {
      const available = items.findIndex((item) => status[item.url] === 'loaded');
      if (available !== -1) setIndex(available);
      else if (index >= items.length) setIndex(0);
    }
  }, [items, status, index]);

  const loadedIdx = useCallback(
    () => items.map((s, i) => (statusRef.current[s.url] === 'loaded' ? i : -1)).filter((i) => i >= 0),
    [items],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      setIndex((cur) => {
        const ok = loadedIdx();
        for (let k = 1; k <= items.length; k++) {
          const n = (cur + dir * k + items.length * k) % items.length;
          if (ok.includes(n)) return n;
        }
        return cur;
      });
    },
    [items.length, loadedIdx],
  );

  const loadedCount = items.filter((item) => status[item.url] === 'loaded').length;
  const playing = !isLoading && !hovering && visible && docVisible && !reduced && loadedCount > 1;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => step(1), intervalMs);
    return () => window.clearInterval(id);
  }, [playing, intervalMs, step]);

  const mark = (url: string, s: Status) =>
    setStatus((p) => (p[url] === s ? p : { ...p, [url]: s }));

  const current = items[index];
  const allFailed = items.length > 0 && items.every((item) => status[item.url] === 'failed');
  const showSkeleton = isLoading || (items.length > 0 && loadedCount === 0 && !allFailed);

  const goTo = (i: number) => {
    if (status[items[i]?.url] === 'loaded') setIndex(i);
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured introductions"
      className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[420px] mx-auto"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovering(true); }}
      onPointerLeave={() => setHovering(false)}
    >
      {/* Static, soft backdrop shadow (never animated) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-6 -bottom-4 top-10 rounded-[2rem] bg-black/45 pointer-events-none"
        style={{ boxShadow: '0 28px 60px rgba(3,7,34,0.55)' }}
      />
      <div className="relative rounded-[1.75rem] p-2 bg-white/10 ring-1 ring-white/25">
        <div className="relative w-full overflow-hidden rounded-[1.35rem] bg-[#0b123b] aspect-square">
          {showSkeleton && (
            <div className="absolute inset-0 bg-slate-900 animate-pulse" aria-hidden="true" />
          )}
          {!isLoading && (
            items.map((s, i) => {
              const failed = status[s.url] === 'failed';
              return failed ? null : (
                <img
                  key={`${i}:${s.url}`}
                  src={s.url}
                  alt={s.name || 'Matrimonial introduction photograph'}
                  width={800}
                  height={800}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={i === 0 ? 'high' : 'low'}
                  onLoad={async (e) => {
                    const image = e.currentTarget;
                    try { await image.decode(); } catch { /* onError handles broken images. */ }
                    if (image.naturalWidth > 0) mark(s.url, 'loaded');
                  }}
                  onError={() => mark(s.url, 'failed')}
                  aria-hidden={i !== index}
                  className="absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ease-in-out motion-reduce:transition-none"
                  style={{ opacity: i === index && status[s.url] === 'loaded' ? 1 : 0 }}
                />
              );
            })
          )}
          {!isLoading && (allFailed || items.length === 0) && (
            <div role="status" className="absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-slate-300">
              Introduction photographs are currently unavailable.
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0b123b]/95 via-[#0b123b]/50 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#D91B2B]" aria-hidden="true" />
          {current && status[current.url] === 'loaded' && !isLoading && (
            <div className="absolute bottom-3 inset-x-4 text-left" aria-live={playing ? 'off' : 'polite'}>
              {current.name && <p className="text-sm sm:text-base font-bold text-white leading-tight">{current.name}</p>}
              {current.detail && <p className="mt-0.5 text-[11px] sm:text-xs text-slate-200 truncate">{current.detail}</p>}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
