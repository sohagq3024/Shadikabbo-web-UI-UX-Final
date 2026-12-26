import React from 'react';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'horizontal' | 'stacked' | 'icon-only';
  inverted?: boolean;
  className?: string;
  onClick?: () => void;
  priority?: boolean;
}

const sizeClasses = {
  xs: 'h-7 w-auto',
  sm: 'h-9 w-auto',
  md: 'h-11 w-auto',
  lg: 'h-14 w-auto',
  xl: 'h-18 w-auto',
} as const;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'horizontal',
  inverted = false,
  className = '',
  onClick,
  priority = false,
}) => {
  const imageClassName =
    variant === 'icon-only'
      ? size === 'xs'
        ? 'h-6 w-6 object-contain'
        : size === 'sm'
          ? 'h-8 w-8 object-contain'
          : size === 'md'
            ? 'h-10 w-10 object-contain'
            : size === 'lg'
              ? 'h-12 w-12 object-contain'
              : 'h-14 w-14 object-contain'
      : variant === 'stacked'
      ? `${sizeClasses[size]} max-w-[12rem] object-contain`
      : `${sizeClasses[size]} max-w-[13rem] object-contain`;
  const logoSource =
    variant === 'icon-only'
      ? `${import.meta.env.BASE_URL}shadikabbo-logo-mark.png`
      : `${import.meta.env.BASE_URL}shadikabbo-main-logo.png`;

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center justify-center cursor-pointer select-none ${
        variant === 'stacked' ? 'flex-col' : 'flex-row'
      } ${className}`}
      title="Shadikabbo.com"
    >
      <picture className="inline-flex">
        <source type="image/webp" srcSet={logoSource.replace(/\.png$/, '.webp')} />
        <img
          src={logoSource}
          alt="Shadikabbo.com"
          width={variant === 'icon-only' ? 270 : 930}
          height={415}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          className={`${imageClassName} ${inverted ? 'rounded-md bg-white p-1.5' : ''}`}
        />
      </picture>
    </div>
  );
};