import React, { useId } from 'react';

const STAR = 'M10 1.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.4 4.9 17.2 6 11.5 1.7 7.5l5.8-.7z';

/** Six fractional stars plus a 0-100 percentage, driven entirely by getProfileCompletion output. */
export const ProfileCompletionIndicator: React.FC<{
  stars: number;
  percentage: number;
  size?: 'sm' | 'md';
  showPercent?: boolean;
}> = ({ stars, percentage, size = 'sm', showPercent = true }) => {
  const uid = useId().replace(/:/g, '');
  const dim = size === 'md' ? 'h-4 w-4' : 'h-3 w-3';
  return (
    <span className="inline-flex items-center gap-1.5" title={`${stars.toFixed(1)} of 6 stars`} data-testid="completion-indicator">
      <span className="inline-flex" role="img" aria-label={`${stars.toFixed(1)} of 6 stars`}>
        {Array.from({ length: 6 }, (_, i) => {
          const f = Math.max(0, Math.min(1, stars - i));
          return (
            <svg key={i} viewBox="0 0 20 20" className={dim} aria-hidden>
              <clipPath id={`${uid}-${i}`}><rect width={20 * f} height="20" /></clipPath>
              <path d={STAR} fill="#e2e8f0" />
              <path d={STAR} fill="#f59e0b" clipPath={`url(#${uid}-${i})`} />
            </svg>
          );
        })}
      </span>
      {showPercent && <span className="font-bold text-slate-800">{percentage}%</span>}
    </span>
  );
};
