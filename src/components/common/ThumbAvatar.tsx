import React, { useEffect, useState } from 'react';

const SUPPORTED = /^\/api\/storage\/(objects|public-preview-objects)\//;
/** Thumbnail variant only for local storage URLs; everything else stays untouched. */
const thumbnailUrl = (src: string): string =>
  SUPPORTED.test(src) && !src.includes('?') ? `${src}?variant=thumbnail` : src;

/** Table/list avatar: thumbnail -> original (once) -> initials. Never loops. */
export const ThumbAvatar: React.FC<{ src: string; name: string; size?: number; round?: boolean }> = ({ src, name, size = 32, round = true }) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  useEffect(() => { setStage(0); }, [src]);
  const real = Boolean(src) && !src.startsWith('data:image/svg+xml');
  const thumb = thumbnailUrl(src);
  const url = stage === 0 ? thumb : src;
  const shape = round ? 'rounded-full' : 'rounded-md';
  const dim = { width: size, height: size };
  if (!real || stage === 2) {
    return <span style={dim} className={`flex shrink-0 items-center justify-center bg-slate-200 text-[11px] font-bold text-slate-600 ${shape}`}>{(name || '?').trim().slice(0, 1).toUpperCase()}</span>;
  }
  return (
    <img
      key={`${src}-${stage}`} src={url} alt="" {...dim} loading="lazy" decoding="async"
      onError={() => setStage(stage === 0 && thumb !== src ? 1 : 2)}
      className={`shrink-0 border border-slate-200 object-cover ${shape}`}
    />
  );
};
