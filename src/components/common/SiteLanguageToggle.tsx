import React from 'react';
import { Globe2 } from 'lucide-react';
import { useHomeLang } from '../home-v2/HomeLang';

interface SiteLanguageToggleProps {
  variant?: 'navbar' | 'floating';
  className?: string;
}

export const SiteLanguageToggle: React.FC<SiteLanguageToggleProps> = ({
  variant = 'navbar',
  className = '',
}) => {
  const { lang, setLang } = useHomeLang();
  const isBn = lang === 'bn';

  if (variant === 'floating') {
    return (
      <div
        role="group"
        aria-label={isBn ? 'ওয়েবসাইটের ভাষা পরিবর্তন করুন' : 'Switch website language'}
        data-testid="site-lang-toggle-floating"
        className={`fixed bottom-[70px] right-3 lg:bottom-5 lg:right-5 z-[39] inline-flex items-center gap-1 rounded-full border border-[#d7dcea] bg-white/95 p-1 shadow-[0_10px_28px_-12px_rgba(17,22,90,0.32)] backdrop-blur-md transition-transform duration-150 ${className}`.trim()}
      >
        <span
          aria-hidden="true"
          className="ml-1.5 mr-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#eef1fa] text-[#1f2687]"
        >
          <Globe2 className="h-3.5 w-3.5" />
        </span>
        <div className="relative grid grid-cols-2 items-center">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-full bg-[#11165a] transition-transform duration-200 ease-out will-change-transform ${
              isBn ? 'translate-x-full' : 'translate-x-0'
            }`}
          />
          <button
            type="button"
            aria-pressed={!isBn}
            onClick={() => setLang('en')}
            data-testid="button-floating-lang-en"
            className={`relative z-10 min-w-[38px] rounded-full px-2.5 py-1.5 text-[11px] font-bold leading-none transition-colors duration-150 active:scale-[0.96] cursor-pointer ${
              !isBn ? 'text-white' : 'text-[#52596a] hover:text-[#11165a]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            aria-pressed={isBn}
            onClick={() => setLang('bn')}
            data-testid="button-floating-lang-bn"
            className={`relative z-10 min-w-[46px] rounded-full px-2.5 py-1.5 text-[11px] font-bold leading-none transition-colors duration-150 active:scale-[0.96] cursor-pointer ${
              isBn ? 'text-white' : 'text-[#52596a] hover:text-[#11165a]'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={isBn ? 'ওয়েবসাইটের ভাষা পরিবর্তন করুন' : 'Switch website language'}
      data-testid="site-lang-toggle-navbar"
      className={`relative inline-grid grid-cols-2 items-center rounded-full border border-[#d7dcea] bg-[#f4f6fb] p-0.5 shadow-2xs shrink-0 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#11165a] transition-transform duration-200 ease-out will-change-transform ${
          isBn ? 'translate-x-full' : 'translate-x-0'
        }`}
      />
      <button
        type="button"
        aria-pressed={!isBn}
        onClick={() => setLang('en')}
        data-testid="button-navbar-lang-en"
        className={`relative z-10 min-w-[38px] rounded-full px-2.5 py-1.5 text-[11px] font-bold leading-none transition-colors duration-150 active:scale-[0.96] cursor-pointer ${
          !isBn ? 'text-white' : 'text-[#454d63] hover:text-[#11165a]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={isBn}
        onClick={() => setLang('bn')}
        data-testid="button-navbar-lang-bn"
        className={`relative z-10 min-w-[46px] rounded-full px-2.5 py-1.5 text-[11px] font-bold leading-none transition-colors duration-150 active:scale-[0.96] cursor-pointer ${
          isBn ? 'text-white' : 'text-[#454d63] hover:text-[#11165a]'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
};

export default SiteLanguageToggle;
