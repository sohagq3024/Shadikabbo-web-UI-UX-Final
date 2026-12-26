import React from 'react';
import type { HomePromoBannerSetting } from '../../types';

interface HomePromoBannerProps {
  promotion?: HomePromoBannerSetting;
  preview?: boolean;
}

export const HomePromoBanner: React.FC<HomePromoBannerProps> = ({ promotion, preview = false }) => {
  if (!promotion?.enabled || !promotion.imageUrl) return null;

  const link = promotion.linkUrl?.trim();
  const isExternal = Boolean(link && /^https?:\/\//i.test(link));
  const target = promotion.openInNewTab ?? isExternal ? '_blank' : undefined;
  const image = (
    <div className="homepage-promo-image relative overflow-hidden rounded-[13px]">
      <img
        src={promotion.imageUrl}
        alt={promotion.altText || promotion.label || 'Shadikabbo promotion'}
        className="block h-auto w-full"
        loading="eager"
        decoding="async"
        fetchPriority="high"
      />
      {promotion.label?.trim() && (
        <span className="absolute left-3 top-3 rounded-full bg-[#11165a]/85 px-3 py-1 text-xs font-bold text-white shadow sm:left-5 sm:top-5 sm:text-sm">
          {promotion.label.trim()}
        </span>
      )}
      {promotion.buttonText?.trim() && (
        <span className="absolute bottom-3 right-3 rounded-lg bg-[#d91b2b]/95 px-3 py-2 text-xs font-extrabold text-white shadow-lg sm:bottom-5 sm:right-5 sm:px-5 sm:py-3 sm:text-sm">
          {promotion.buttonText.trim()}
        </span>
      )}
      <span className="homepage-promo-glint" aria-hidden="true" />
    </div>
  );

  return (
    <section
      className="px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
      aria-label={promotion.label?.trim() || 'Homepage promotion'}
      data-testid="homepage-promo-banner"
    >
      <div className="homepage-promo-shell mx-auto max-w-7xl rounded-2xl p-[2px] shadow-[0_14px_36px_-20px_rgba(4,8,39,0.75)]">
        {link ? (
          <a
            href={link}
            target={target}
            rel={target === '_blank' ? 'noopener noreferrer' : undefined}
            aria-label={promotion.altText || promotion.label || 'Open promotion'}
            className={`block rounded-2xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#f2c75c] ${preview ? 'pointer-events-none' : ''}`}
            data-testid="link-home-promo-banner"
          >
            {image}
          </a>
        ) : (
          <div className="rounded-2xl">{image}</div>
        )}
      </div>
    </section>
  );
};

export default HomePromoBanner;
