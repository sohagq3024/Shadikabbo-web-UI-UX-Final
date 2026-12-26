import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { HOME_V2_EN } from './homeV2Dict';
import type { HomepageDesignSetting } from '../../types';

export type HomeLang = 'bn' | 'en';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const toLatinDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
const STORAGE_KEY = 'sk-home-lang';

type Ctx = { lang: HomeLang; setLang: (l: HomeLang) => void; t: (bn: string) => string };
const HomeLangContext = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (s) => s });

const DesignContext = createContext<HomepageDesignSetting>({});
/** Super Admin settings for the new homepage (empty fields mean "use the default"). */
export const useHomeDesign = () => useContext(DesignContext);

const readStored = (): HomeLang | null => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'bn' || v === 'en' ? v : null;
  } catch {
    return null;
  }
};

/** Global site language. English by default, choice is remembered across visits. */
export const HomeLangProvider: React.FC<{ children: React.ReactNode; design?: HomepageDesignSetting }> = ({ children, design }) => {
  const [lang, setLangState] = useState<HomeLang>(() => readStored() ?? 'en');
  // Sync <html lang="..."> so fonts, hyphenation, and screen readers match the active language.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: HomeLang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* private mode */
    }
  }, []);
  const t = useCallback(
    (bn: string) => {
      if (lang === 'bn') return bn;
      const key = bn.trim();
      return HOME_V2_EN[key] ?? toLatinDigits(bn);
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return (
    <DesignContext.Provider value={design ?? {}}>
      <HomeLangContext.Provider value={value}>{children}</HomeLangContext.Provider>
    </DesignContext.Provider>
  );
};

export const useHomeLang = () => useContext(HomeLangContext);

/** Wrapper that scopes the home-v2 styles and carries the language for CSS. */
export const HV2: React.FC<React.HTMLAttributes<HTMLDivElement> & { as?: 'div' | 'section' }> = ({ className = '', children, ...rest }) => {
  const { lang } = useHomeLang();
  return (
    <div className={`hv2 ${className}`.trim()} data-lang={lang} lang={lang} {...rest}>
      {children}
    </div>
  );
};

export const LangToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang, setLang } = useHomeLang();
  const design = useHomeDesign();
  if (design.showLangToggle === false) return null;
  return (
    <div className={`lang ${className}`} role="group" aria-label={lang === 'bn' ? 'ভাষা' : 'Language'} data-i={lang === 'en' ? 1 : 0}>
      <button type="button" aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>বাংলা</button>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
    </div>
  );
};

/** Picks the admin text for the current language, if the admin wrote one. */
export function useCustomText() {
  const { lang } = useHomeLang();
  return (en?: string, bn?: string) => {
    const v = (lang === 'bn' ? bn : en)?.trim();
    return v ? v : undefined;
  };
}

export function useLangEffect(cb: (l: HomeLang) => void) {
  const { lang } = useHomeLang();
  useEffect(() => cb(lang), [lang]); // eslint-disable-line react-hooks/exhaustive-deps
}
