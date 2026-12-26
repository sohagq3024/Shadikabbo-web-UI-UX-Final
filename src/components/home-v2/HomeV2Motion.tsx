import { useEffect, useMemo } from 'react';
import { useHomeDesign, useHomeLang } from './HomeLang';

const HEART =
  '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>';

/**
 * Lightweight, GPU-only homepage motion controller.
 * Caches layout measurements so scrolling and clicking trigger zero unnecessary reflows.
 */
export function HomeV2Motion() {
  const { lang } = useHomeLang();
  const design = useHomeDesign();
  const layoutKey = useMemo(() => JSON.stringify(design.sections ?? {}), [design.sections]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q) as T | null;
    const $$ = <T extends Element = HTMLElement>(q: string) => Array.from(document.querySelectorAll<T>(q)) as T[];
    const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
    const cleanups: Array<() => void> = [];
    const on = <K extends keyof WindowEventMap>(
      t: Window | Document | HTMLElement,
      ev: K | string,
      fn: (e: any) => void,
      opt?: AddEventListenerOptions,
    ) => {
      t.addEventListener(ev, fn, opt);
      cleanups.push(() => t.removeEventListener(ev, fn, opt));
    };
    const timers: number[] = [];

    /* ---------- fast reveal on scroll ---------- */
    const rvEls = $$('.hv2 .rv');
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px 80px 0px', threshold: 0.01 },
    );
    const vhInit = window.innerHeight;
    for (const el of rvEls) {
      if (el.getBoundingClientRect().top < vhInit + 80) el.classList.add('in');
      else io.observe(el);
    }
    timers.push(window.setTimeout(() => rvEls.forEach((el) => el.classList.add('in')), 2800));
    cleanups.push(() => io.disconnect());

    /* ---------- crisp ripple + light heart burst ---------- */
    const burst = (x: number, y: number, n = 6) => {
      if (reduce) return;
      const frag = document.createDocumentFragment();
      const nodes: HTMLSpanElement[] = [];
      for (let i = 0; i < n; i++) {
        const h = document.createElement('span');
        h.className = 'hv2-heart-fx';
        h.innerHTML = HEART;
        h.style.left = `${x}px`;
        h.style.top = `${y}px`;
        h.style.color = ['#D91B2B', '#FF6B73', '#1F2687', '#F5A3AC'][i % 4];
        frag.appendChild(h);
        nodes.push(h);
      }
      document.body.appendChild(frag);
      nodes.forEach((h, i) => {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const d = 38 + Math.random() * 44;
        const sc = 0.6 + Math.random() * 0.55;
        h.animate(
          [
            { transform: 'translate3d(0,0,0) scale(.25)', opacity: 1 },
            {
              transform: `translate3d(${Math.cos(a) * d}px,${Math.sin(a) * d - 24}px,0) scale(${sc}) rotate(${(Math.random() * 50 - 25) | 0}deg)`,
              opacity: 1,
              offset: 0.55,
            },
            { transform: `translate3d(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d - 54}px,0) scale(${sc * 0.7})`, opacity: 0 },
          ],
          { duration: 640 + Math.random() * 180, easing: 'cubic-bezier(.22,1,.36,1)' },
        ).onfinish = () => h.remove();
      });
    };

    on(
      document,
      'pointerdown',
      (e: PointerEvent) => {
        if (reduce) return;
        const t = (e.target as HTMLElement).closest?.(
          '.hv2 .btn, .hv2 .seg button, .hv2 .lang button, .hv2 .chip, .hv2-nav button, .hv2-nav a[href="/register"], .hv2-nav a[href="/login"]',
        ) as HTMLElement | null;
        if (!t) return;
        const r = t.getBoundingClientRect();
        const s = Math.max(r.width, r.height) * 2;
        const sp = document.createElement('span');
        sp.className = 'rip';
        sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
        t.appendChild(sp);
        const ripTimer = window.setTimeout(() => sp.remove(), 500);
        timers.push(ripTimer);
      },
      { passive: true },
    );
    on(
      document,
      'click',
      (e: MouseEvent) => {
        const a = (e.target as HTMLElement).closest?.('.hv2 .btn-red') as HTMLElement | null;
        if (a) burst(e.clientX, e.clientY);
      },
      { passive: true },
    );

    /* ---------- ultra-lightweight hero desktop parallax ---------- */
    const hero = $('.hv2 .hero');
    if (hero && !reduce && fine) {
      const img = hero.querySelector<HTMLImageElement>('img.bgimg');
      if (img) {
        let pmRaf = 0;
        let lastX = 0;
        let lastY = 0;
        on(
          hero,
          'pointermove',
          (e: PointerEvent) => {
            lastX = e.clientX;
            lastY = e.clientY;
            if (pmRaf) return;
            pmRaf = requestAnimationFrame(() => {
              pmRaf = 0;
              const nx = lastX / window.innerWidth - 0.5;
              const ny = lastY / window.innerHeight - 0.5;
              img.style.transform = `translate3d(${(nx * -8).toFixed(1)}px, ${(ny * -5).toFixed(1)}px, 0) scale(1.01)`;
            });
          },
          { passive: true },
        );
        on(
          hero,
          'pointerleave',
          () => {
            img.style.transform = '';
          },
          { passive: true },
        );
        cleanups.push(() => { if (pmRaf) cancelAnimationFrame(pmRaf); });
      }
    }

    /* ---------- subtle magnetic buttons (rAF-throttled) ---------- */
    if (fine && !reduce) {
      $$('.hv2 .hero .ctas .btn, .hv2 .cta .btn').forEach((b) => {
        b.classList.add('mag');
        let rect: DOMRect | null = null;
        let mRaf = 0;
        let mx = 0;
        let my = 0;
        on(b, 'pointerenter', () => { rect = b.getBoundingClientRect(); }, { passive: true });
        on(
          b,
          'pointermove',
          (e: PointerEvent) => {
            if (!rect) rect = b.getBoundingClientRect();
            mx = e.clientX - rect.left - rect.width / 2;
            my = e.clientY - rect.top - rect.height / 2;
            if (mRaf) return;
            mRaf = requestAnimationFrame(() => {
              mRaf = 0;
              b.style.transform = `translate3d(${(mx * 0.16).toFixed(1)}px, ${(my * 0.22).toFixed(1)}px, 0)`;
            });
          },
          { passive: true },
        );
        on(b, 'pointerleave', () => {
          rect = null;
          if (mRaf) { cancelAnimationFrame(mRaf); mRaf = 0; }
          b.style.transform = '';
        }, { passive: true });
      });
    }

    /* ---------- smooth FAQ accordion ---------- */
    const boundFaqs = new WeakSet<Element>();
    const bindFaqs = () => {
      $$<HTMLDetailsElement>('.hv2 .hv2-faq-list details').forEach((d) => {
        if (boundFaqs.has(d)) return;
        boundFaqs.add(d);
        const s = d.querySelector('summary');
        const p = d.querySelector('p');
        if (!s || !p) return;
        on(s, 'click', (e: MouseEvent) => {
          if (reduce) return;
          e.preventDefault();
          if (d.open) {
            p.animate([{ height: `${p.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], {
              duration: 220,
              easing: 'cubic-bezier(.22,1,.36,1)',
            }).onfinish = () => { d.open = false; };
          } else {
            d.open = true;
            const h = p.offsetHeight;
            p.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], {
              duration: 280,
              easing: 'cubic-bezier(.22,1,.36,1)',
            });
          }
        });
      });
    };
    bindFaqs();

    /* ---------- observe newly mounted lazy sections ---------- */
    const observedRv = new WeakSet<Element>();
    const observeRvEls = () => {
      const currentVh = window.innerHeight;
      $$('.hv2 .rv').forEach((el) => {
        if (observedRv.has(el) || el.classList.contains('in')) return;
        observedRv.add(el);
        if (el.getBoundingClientRect().top < currentVh + 120) el.classList.add('in');
        else io.observe(el);
      });
    };
    rvEls.forEach((el) => observedRv.add(el));

    /* ---------- zero-reflow cached scroll choreography ---------- */
    const heroCopy = $('.hv2 .hero .copy');
    const heroImg = $('.hv2 .hero img.bgimg');
    let stack = $('#hv2-stack');
    let panels = $$('#hv2-stack .panel').map((pn) => ({
      inner: pn.firstElementChild as HTMLElement | null,
      shade: pn.querySelector<HTMLElement>('.shade'),
      img: pn.querySelector<HTMLElement>('.pimg img'),
    }));
    let hs = $('#hv2-hs');
    let track = $('#hv2-feats');
    let hsBar = $('#hv2-hs .hs-bar i');
    let stepsEl = $('#hv2-steps');
    let stepEls = $$('#hv2-steps .step');
    let stepsObserved = false;

    const bindStepsObserver = () => {
      if (!stepsEl || stepsObserved) return;
      stepsObserved = true;
      const so = new IntersectionObserver(
        (es) => {
          if (es.some((e) => e.isIntersecting)) {
            stepsEl?.classList.add('in');
            so.disconnect();
          }
        },
        { threshold: 0.15 },
      );
      so.observe(stepsEl);
      cleanups.push(() => so.disconnect());
    };
    bindStepsObserver();

    const metrics = {
      vh: window.innerHeight,
      vw: window.innerWidth,
      stackTop: 0,
      stackH: 0,
      hsTop: 0,
      hsExtra: 0,
      sayTop: 0,
      sayH: 0,
      stepsTop: 0,
      stepsH: 0,
    };
    let lastSayN = -1;
    let lastStepsSp = -1;
    let lastHeroY = -1;
    let sayEl = $('#hv2-say');
    let sayWords: Element[] = sayEl ? Array.from(sayEl.querySelectorAll('.w')) : [];

    const measure = () => {
      const sy = window.scrollY;
      metrics.vh = window.innerHeight;
      metrics.vw = window.innerWidth;
      hs = $('#hv2-hs');
      track = $('#hv2-feats');
      hsBar = $('#hv2-hs .hs-bar i');
      if (hs && track) {
        const nextExtra = Math.max(0, track.scrollWidth - metrics.vw);
        metrics.hsExtra = nextExtra;
        const nextHeight = `calc(100svh + ${nextExtra}px)`;
        if (hs.style.height !== nextHeight) {
          hs.style.height = nextHeight;
        }
        metrics.hsTop = hs.getBoundingClientRect().top + sy;
      }
      stack = $('#hv2-stack');
      if (stack) {
        const panelNodes = $$('#hv2-stack .panel');
        if (panelNodes.length !== panels.length) {
          panels = panelNodes.map((pn) => ({
            inner: pn.firstElementChild as HTMLElement | null,
            shade: pn.querySelector<HTMLElement>('.shade'),
            img: pn.querySelector<HTMLElement>('.pimg img'),
          }));
        }
        const r = stack.getBoundingClientRect();
        metrics.stackTop = r.top + sy;
        metrics.stackH = r.height;
      }
      sayEl = $('#hv2-say');
      if (sayEl) {
        sayWords = Array.from(sayEl.querySelectorAll('.w'));
        const r = sayEl.getBoundingClientRect();
        metrics.sayTop = r.top + sy;
        metrics.sayH = r.height;
        lastSayN = -1;
      }
      stepsEl = $('#hv2-steps');
      stepEls = $$('#hv2-steps .step');
      if (stepsEl) {
        bindStepsObserver();
        const r = stepsEl.getBoundingClientRect();
        metrics.stepsTop = r.top + sy;
        metrics.stepsH = r.height;
      }
    };

    let ticking = false;
    let rafId = 0;

    const frame = () => {
      ticking = false;
      const y = window.scrollY;
      const { vh, vw } = metrics;

      if (!reduce) {
        // 1. Hero parallax (culled outside hero range, GPU transform only)
        if (heroCopy && y <= vh * 1.15) {
          const hy = Math.round(y * 0.14);
          if (hy !== lastHeroY) {
            lastHeroY = hy;
            heroCopy.style.transform = `translate3d(0,${hy}px,0)`;
            heroCopy.style.opacity = clamp(1 - y / (vh * 0.8)).toFixed(3);
            if (heroImg && vw > 900) {
              heroImg.style.transform = `translate3d(0,${(y * 0.08).toFixed(1)}px,0)`;
            }
          }
        }

        // 2. Statement word-by-word reveal (only while near viewport)
        if (sayEl && sayWords.length) {
          const rTop = metrics.sayTop - y;
          if (rTop < vh && rTop + metrics.sayH > -vh * 0.3) {
            const p = clamp((vh * 0.84 - rTop) / (metrics.sayH + vh * 0.32));
            const n = Math.floor(p * sayWords.length * 1.08);
            if (n !== lastSayN) {
              lastSayN = n;
              for (let i = 0; i < sayWords.length; i++) {
                sayWords[i].classList.toggle('on', i < n);
              }
            }
          }
        }

        // 3. Stacked story panels (strict viewport cull)
        if (stack && panels.length) {
          const relY = y - metrics.stackTop;
          if (relY > -vh && relY < metrics.stackH + vh) {
            for (let i = 0; i < panels.length; i++) {
              const p = panels[i];
              const start = i * vh;
              const prog = clamp((relY - start) / vh);
              const covered = i < panels.length - 1 ? prog : 0;
              if (p.inner) {
                p.inner.style.transform =
                  covered > 0 ? `scale(${(1 - covered * 0.06).toFixed(4)}) translate3d(0,${(covered * -1.8).toFixed(2)}%,0)` : 'none';
              }
              if (p.shade) {
                p.shade.style.opacity = (covered * 0.55).toFixed(3);
              }
              if (p.img) {
                const imgScale = 1.08 - clamp((relY - start + vh) / (2 * vh)) * 0.08;
                p.img.style.transform = `scale(${imgScale.toFixed(4)})`;
              }
            }
          }
        }

        // 4. Horizontal feature scroll (strict viewport cull)
        if (hs && track && hsBar && metrics.hsExtra > 0) {
          const relY = y - metrics.hsTop;
          if (relY > -vh && relY < metrics.hsExtra + vh * 1.5) {
            const p2 = clamp(relY / Math.max(1, metrics.hsExtra));
            track.style.transform = `translate3d(${(-p2 * metrics.hsExtra).toFixed(1)}px,0,0)`;
            hsBar.style.transform = `scaleX(${p2.toFixed(4)})`;
          }
        }
      }

      // 5. 5-step progress bar (only while near viewport)
      if (stepsEl) {
        const srTop = metrics.stepsTop - y;
        if (srTop < vh && srTop + metrics.stepsH > -vh * 0.2) {
          const sp = clamp((vh * 0.8 - srTop) / (metrics.stepsH * 0.88 + vh * 0.2));
          const spRounded = Math.round(sp * 200) / 200;
          if (spRounded !== lastStepsSp) {
            lastStepsSp = spRounded;
            stepsEl.style.setProperty('--sp', String(spRounded));
            stepsEl.classList.add('scrub');
            const denom = Math.max(1, stepEls.length - 1);
            for (let i = 0; i < stepEls.length; i++) {
              stepEls[i].classList.toggle('on', sp >= (i / denom) * 0.9 + 0.02);
            }
          }
        }
      }
    };

    const req = () => {
      if (!ticking) {
        ticking = true;
        rafId = requestAnimationFrame(frame);
      }
    };

    measure();
    frame();

    const onResize = () => {
      measure();
      req();
    };
    on(window, 'scroll', req, { passive: true });
    on(window, 'resize', onResize, { passive: true });

    // Re-measure and bind newly mounted lazy sections outside the ResizeObserver delivery loop
    const flow = document.querySelector('.homepage-flow');
    let ro: ResizeObserver | null = null;
    let roRaf = 0;
    if (typeof ResizeObserver !== 'undefined' && flow) {
      ro = new ResizeObserver(() => {
        if (roRaf) return;
        roRaf = requestAnimationFrame(() => {
          roRaf = 0;
          measure();
        });
      });
      ro.observe(flow);
    }

    let mo: MutationObserver | null = null;
    let moTimer = 0;
    const isRelevantMutation = (records: MutationRecord[]) => {
      for (const rec of records) {
        for (const node of Array.from(rec.addedNodes)) {
          if (node.nodeType !== 1) continue;
          const el = node as HTMLElement;
          if (el.classList?.contains('rip') || el.classList?.contains('hv2-heart-fx')) continue;
          if (
            el.matches?.('.rv, details, #hv2-hs, #hv2-say, #hv2-steps, #hv2-stack, .panel, .home-deferred-section, section') ||
            el.querySelector?.('.rv, details, #hv2-hs, #hv2-say, #hv2-steps, #hv2-stack, .panel')
          ) {
            return true;
          }
        }
      }
      return false;
    };
    if (typeof MutationObserver !== 'undefined' && flow) {
      mo = new MutationObserver((records) => {
        if (moTimer || !isRelevantMutation(records)) return;
        moTimer = window.setTimeout(() => {
          moTimer = 0;
          observeRvEls();
          bindFaqs();
          measure();
          req();
        }, 60);
      });
      mo.observe(flow, { childList: true, subtree: true });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (roRaf) cancelAnimationFrame(roRaf);
      if (moTimer) window.clearTimeout(moTimer);
      ro?.disconnect();
      mo?.disconnect();
      cleanups.forEach((f) => f());
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [layoutKey]);

  // Re-light statement when language changes without forcing synthetic scroll events
  useEffect(() => {
    const sayEl = document.getElementById('hv2-say');
    if (sayEl) {
      sayEl.querySelectorAll('.w').forEach((w) => w.classList.add('on'));
    }
  }, [lang]);

  return null;
}

export default HomeV2Motion;
