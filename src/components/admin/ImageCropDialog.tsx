import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Minus, Move, Plus, RotateCcw, X } from 'lucide-react';

export interface CropOutput {
  width: number;
  height: number;
  /** file name suffix, e.g. "1600" */
  suffix: string;
}

interface Props {
  file: File;
  title: string;
  /** width / height, e.g. 16 / 9 */
  aspect: number;
  ratioLabel: string;
  outputs: CropOutput[];
  onCancel: () => void;
  onDone: (files: File[]) => void | Promise<void>;
}

const MAX_ZOOM = 4;

/**
 * Crop an image to a fixed ratio before upload.
 * Drag to move, use the slider / + − / mouse wheel to crop tighter or looser.
 * Produces one compressed file per requested output size.
 */
export const ImageCropDialog: React.FC<Props> = ({ file, title, aspect, ratioLabel, outputs, onCancel, onDone }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  // load the chosen file
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => setImg(el);
    el.onerror = () => setError('This image could not be read. Please choose a JPG, PNG or WEBP.');
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // measure the crop frame
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let rafId = 0;
    const measure = () => {
      const w = el.clientWidth;
      const h = w / aspect;
      setStage((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(() => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        measure();
      });
    });
    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [aspect]);

  const base = img && stage.w ? Math.max(stage.w / img.naturalWidth, stage.h / img.naturalHeight) : 1;
  const scale = base * zoom;
  const dw = img ? img.naturalWidth * scale : 0;
  const dh = img ? img.naturalHeight * scale : 0;

  const clamp = useCallback(
    (x: number, y: number) => ({
      x: Math.min(0, Math.max(stage.w - dw, x)),
      y: Math.min(0, Math.max(stage.h - dh, y)),
    }),
    [stage.w, stage.h, dw, dh],
  );

  // centre the picture when it loads or the frame size changes
  useEffect(() => {
    if (!img || !stage.w) return;
    setZoom(1);
    const s = Math.max(stage.w / img.naturalWidth, stage.h / img.naturalHeight);
    setPos({ x: (stage.w - img.naturalWidth * s) / 2, y: (stage.h - img.naturalHeight * s) / 2 });
  }, [img, stage.w, stage.h]);

  const setZoomAround = (next: number) => {
    const z = Math.min(MAX_ZOOM, Math.max(1, next));
    if (!img) return;
    // keep the centre of the frame steady while zooming
    const cx = (stage.w / 2 - pos.x) / scale;
    const cy = (stage.h / 2 - pos.y) / scale;
    const ns = base * z;
    const nx = stage.w / 2 - cx * ns;
    const ny = stage.h / 2 - cy * ns;
    setZoom(z);
    setPos({
      x: Math.min(0, Math.max(stage.w - img.naturalWidth * ns, nx)),
      y: Math.min(0, Math.max(stage.h - img.naturalHeight * ns, ny)),
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setPos(clamp(drag.current.x + e.clientX - drag.current.px, drag.current.y + e.clientY - drag.current.py));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 30 : 8;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) {
      e.preventDefault();
      setPos(clamp(pos.x + moves[e.key][0], pos.y + moves[e.key][1]));
    } else if (e.key === '+' || e.key === '=') setZoomAround(zoom + 0.1);
    else if (e.key === '-') setZoomAround(zoom - 0.1);
  };

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoomAround(zoom - e.deltaY * 0.0015);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });

  // part of the original picture that is inside the frame
  const src = img ? { x: -pos.x / scale, y: -pos.y / scale, w: stage.w / scale, h: stage.h / scale } : null;
  const biggest = outputs.reduce((a, o) => (o.width > a.width ? o : a), outputs[0]);
  const lowRes = !!src && src.w < biggest.width * 0.75;

  const apply = async () => {
    if (!img || !src) return;
    setBusy(true);
    setError('');
    try {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40) || 'homepage';
      const files: File[] = [];
      for (const o of outputs) {
        const canvas = document.createElement('canvas');
        canvas.width = o.width;
        canvas.height = o.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not prepare this image.');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, src.x, src.y, src.w, src.h, 0, 0, o.width, o.height);
        let blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.84));
        if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.86));
        if (!blob) throw new Error('Could not prepare this image.');
        const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
        files.push(new File([blob], `${baseName}-${o.suffix}.${ext}`, { type: blob.type }));
      }
      await onDone(files);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div>
            <h3 className="text-base font-bold text-[#3D0A14]">{title}</h3>
            <p className="text-xs text-slate-500">
              Ratio <b className="text-[#7A1426]">{ratioLabel}</b> · saved as {outputs.map((o) => `${o.width}×${o.height}`).join(' + ')}
            </p>
          </div>
          <button type="button" onClick={onCancel} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bg-[#1a0b0e] p-4">
          <div
            ref={stageRef}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="relative mx-auto w-full cursor-grab touch-none select-none overflow-hidden rounded-lg outline-none ring-2 ring-[#C9A24A] focus-visible:ring-4 active:cursor-grabbing"
            style={{ aspectRatio: String(aspect), maxWidth: aspect < 1 ? 300 : aspect === 1 ? 420 : '100%' }}
          >
            {img ? (
              <img
                src={img.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-0 top-0 max-w-none"
                style={{ width: dw, height: dh, transform: `translate(${pos.x}px, ${pos.y}px)` }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-300"><Loader2 className="h-6 w-6 animate-spin" /></div>
            )}
            {/* rule-of-thirds guide */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, i) => <span key={i} className="border border-white/15" />)}
            </div>
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-300">
            <Move className="h-3.5 w-3.5" /> Drag the photo to choose what shows. Zoom in to crop more, zoom out to show more.
          </p>
        </div>

        <div className="space-y-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setZoomAround(zoom - 0.1)} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50" aria-label="Zoom out"><Minus className="h-4 w-4" /></button>
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoomAround(Number(e.target.value))}
              className="flex-1 accent-[#7A1426]"
              aria-label="Zoom"
            />
            <button type="button" onClick={() => setZoomAround(zoom + 0.1)} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50" aria-label="Zoom in"><Plus className="h-4 w-4" /></button>
            <span className="w-12 text-right text-xs font-bold text-slate-600">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => {
                if (!img) return;
                setZoom(1);
                setPos({ x: (stage.w - img.naturalWidth * base) / 2, y: (stage.h - img.naturalHeight * base) / 2 });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
          {img && (
            <p className="text-xs text-slate-500">
              Original {img.naturalWidth}×{img.naturalHeight}px.
              {lowRes && <span className="ml-1 font-semibold text-amber-700">This crop is small; the photo may look soft. Zoom out or use a bigger photo.</span>}
            </p>
          )}
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button
              type="button"
              onClick={() => void apply()}
              disabled={!img || busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7A1426] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5A0F1E] disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {busy ? 'Uploading…' : 'Crop & upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageCropDialog;
