import React, { useEffect, useState } from 'react';
import type { SiteSettings } from '../../types';
import { HV2, useCustomText, useHomeDesign, useHomeLang } from './HomeLang';

interface HeroV2Props {
  onSearch: (filters: { gender: string; minAge: number; maxAge: number; country: string }) => void;
  onOpenRegister: () => void;
  onRegisterIntent?: () => void;
  isLoggedIn?: boolean;
  isSiteSettingsLoading?: boolean;
  siteSettings?: SiteSettings;
}

const ROT = {
  bn: ['সঠিক মানুষটি', 'জীবনসঙ্গী', 'মনের মানুষ'],
  en: ['right person', 'life partner', 'soulmate'],
};

const Icon: React.FC<{ d: string }> = ({ d }) => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
);

export const HeroV2: React.FC<HeroV2Props> = ({ onSearch, onOpenRegister, onRegisterIntent, isLoggedIn = false }) => {
  const { lang, t } = useHomeLang();
  const design = useHomeDesign();
  const custom = useCustomText();
  const words = (() => {
    const list = (lang === 'bn' ? design.rotatingBn : design.rotatingEn)?.map((w) => w.trim()).filter(Boolean);
    return list && list.length ? list : ROT[lang];
  })();
  const customHeadline = custom(design.headlineEn, design.headlineBn);
  const defaultWhiteHero = '/assets/aistudio/Gemini_Generated_Image_5433d66e3c5c25fe_f264b453.jpeg';
  const heroSrc = design.heroImage || defaultWhiteHero;
  const heroSrcMobile = design.heroImageMobile || design.heroImage || defaultWhiteHero;
  // rotating highlight word (zero-shift fixed slot)
  const [k, setK] = useState(0);
  const [phase, setPhase] = useState<'' | 'out' | 'pre'>('');
  useEffect(() => { setK(0); setPhase(''); }, [lang]);
  useEffect(() => {
    if (words.length <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t1: number | undefined;
    let raf: number | undefined;
    const id = window.setInterval(() => {
      setPhase('out');
      t1 = window.setTimeout(() => {
        setK((x) => (x + 1) % words.length);
        setPhase('pre');
        raf = requestAnimationFrame(() => setPhase(''));
      }, 300);
    }, 3400);
    return () => {
      window.clearInterval(id);
      if (t1) window.clearTimeout(t1);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [words.length]);

  const scrollTo = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <HV2 className="hv2-hero">
      <section className="hero hv2-hero-textured" aria-label={t('বিয়ের জন্য সঠিক মানুষটি খুঁজুন')}>
        <div className="hv2-hero-glint" aria-hidden="true" />
        <div className="photo">
          <picture>
            <source media="(max-width: 900px)" srcSet={heroSrcMobile} />
            <img
              className="bgimg"
              src={heroSrc}
              data-default-photo={design.heroImage ? undefined : 'true'}
              alt={design.heroAlt?.trim() || t('আংটি দিয়ে প্রস্তাব দিচ্ছেন বর, আনন্দিত কনে')}
              width={1600}
              height={900}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </div>
        <div className="wrap" style={{ width: '100%' }}>
          <div className="copy">
            <div className="hv2-toprow">
              <div className="eyebrow pill">
                <span className="fl-bd" aria-hidden="true" />
                {custom(design.eyebrowEn, design.eyebrowBn) ?? t('২০১৫ থেকে দেশ ও প্রবাসের বাঙালি পরিবারের পাশে')}
              </div>
            </div>
            {(() => {
              const activeIndex = k % words.length;
              const word = (
                <em className="hl hv2-hl-sheen">
                  <span className="hv2-rot-lock">
                    {words.map((w, idx) => (
                      <span
                        key={`${lang}-${idx}-${w}`}
                        aria-hidden={idx !== activeIndex}
                        className={`hv2-rot-sizer ${idx === activeIndex ? `rot ${phase}` : 'hv2-rot-ghost'}`}
                      >
                        {w}
                      </span>
                    ))}
                  </span>
                </em>
              );
              if (customHeadline) {
                const [before, after] = customHeadline.includes('{word}') ? customHeadline.split('{word}', 2) : [customHeadline, ''];
                return <h1 className="hv2-hero-title">{before}{customHeadline.includes('{word}') && word}{after}</h1>;
              }
              return lang === 'bn'
                ? <h1 className="hv2-hero-title">বিয়ের জন্য {word} খুঁজুন, আরও নিরাপদ আর সম্মানের পথে</h1>
                : <h1 className="hv2-hero-title">Find the {word} to marry, the safe and respectful way</h1>;
            })()}
            <div className="sub-swash"><span>{t('পরিচয় · পছন্দ · পরিণয়')}</span></div>
            <p className="lead">{custom(design.leadEn, design.leadBn) ?? t('শাদী কাব্য বাংলাদেশ আর বিশ্বজুড়ে বাঙালি পরিবারের জন্য যাচাইকৃত, পরিবারকেন্দ্রিক ম্যাট্রিমোনিয়াল সেবা।')}</p>
            <div className="ctas">
              {isLoggedIn ? (
                <a
                  className="btn btn-red"
                  href="#profiles-section"
                  onClick={(e) => {
                    e.preventDefault();
                    onSearch({ gender: 'Female', minAge: 22, maxAge: 30, country: 'All' });
                  }}
                >
                  {t('প্রার্থী খুঁজুন')}
                </a>
              ) : (
                <a
                  className="btn btn-red"
                  href="/register"
                  onMouseEnter={onRegisterIntent}
                  onFocus={onRegisterIntent}
                  onClick={(e) => { e.preventDefault(); onOpenRegister(); }}
                >
                  {t('বিনামূল্যে রেজিস্ট্রেশন')}
                </a>
              )}
              <a className="txt" href="#hv2-how" onClick={scrollTo('hv2-how')}>{t('কীভাবে কাজ করে')}</a>
            </div>
            <ul className="trust">
              <li><Icon d='<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>' />{t('যাচাইকৃত প্রোফাইল')}</li>
              <li><Icon d='<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' />{t('ছবি সুরক্ষিত')}</li>
              <li><Icon d='<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>' />{t('ব্যক্তিগত ম্যাচমেকার')}</li>
            </ul>
          </div>
        </div>
        <a className="scue" href="#hv2-why" aria-label={t('নিচে দেখুন')} onClick={scrollTo('hv2-why')}><i /><span>{t('স্ক্রল করুন')}</span></a>
      </section>

    </HV2>
  );
};

export default HeroV2;
