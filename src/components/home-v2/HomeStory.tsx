import React from 'react';
import { IMG } from './img';
import { HV2, useHomeDesign, useHomeLang } from './HomeLang';
import { flagSvg } from './flags';

/* ---------- small helpers ---------- */
const Svg: React.FC<{ d: string; className?: string; style?: React.CSSProperties }> = ({ d, className = 'ic', style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
);
const Flag: React.FC<{ code: string }> = ({ code }) => (
  <span className="flag" aria-hidden="true" dangerouslySetInnerHTML={{ __html: flagSvg(code) }} />
);
const HEART = '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/>';
const LOCK = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
const P = {
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const bnNum = (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
const go = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

interface StoryProps {
  onOpenRegister: () => void;
  onOpenLogin?: () => void;
  onLoginIntent?: () => void;
  featuredProfilesSlot?: React.ReactNode;
}

/* ================= 1. Why · Statement · Problem · Compare · Window ================= */
const CHECKS: Array<[keyof typeof P, string, string]> = [
  ['heart', 'পারস্পরিক আগ্রহে যোগাযোগ', 'দুই পক্ষ রাজি হলে তবেই পরিচয় আর নম্বর খোলে।'],
  ['shield', 'প্রতিটি প্রোফাইল যাচাইকৃত', 'NID, শিক্ষা আর পারিবারিক তথ্য মানুষ দিয়ে যাচাই।'],
  ['eye', 'ছবি আপনার নিয়ন্ত্রণে', 'কে ছবি দেখবে, তা ঠিক করেন আপনি।'],
  ['user', 'ব্যক্তিগত ম্যাচমেকার', 'একজন অভিজ্ঞ ম্যাচমেকার শুরু থেকে শেষ পর্যন্ত পাশে।'],
  ['globe', 'দেশ ও প্রবাসে', 'বাংলাদেশ, যুক্তরাজ্য, আমেরিকা, কানাডা, মধ্যপ্রাচ্য।'],
];
const SAY = {
  bn: 'আমরা বিশ্বাস করি বিয়ে কোনো *সোয়াইপ নয়। এটা দুটি মানুষ আর দুটি পরিবারের *সম্মানজনক *বন্ধন, যেখানে বিশ্বাস আসে *যাচাই থেকে, আর *গোপনীয়তা থাকে আপনার হাতে।',
  en: 'We believe marriage is *not *a *swipe. It is a *respectful *bond between two people and two families, where trust comes from *verification and *privacy stays in your hands.',
};
const PROBS: Array<[string, string, string]> = [
  ['<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>', 'খরচ বেশি, সময়ও অনেক', 'ঘটক আর মধ্যস্থতাকারীর পেছনে মাসের পর মাস যায়, কাজের কাজ হয় সামান্যই।'],
  ['<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>', 'আগ্রহের আগেই সব তথ্য বাইরে', 'ছবি, ফোন নম্বর আর পরিবারের খুঁটিনাটি চলে যায় অচেনা মানুষের হাতে।'],
  ['<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/><path d="M17 3l4 4M21 3l-4 4"/>', 'ভুয়া আর অচল প্রোফাইল', 'অনেক জায়গায় প্রোফাইলের তথ্য যাচাই হয় না, কেউ সাড়াও দেয় না।'],
];
const QUOTES: Array<[string, string]> = [
  ['মামা বললেন ছেলে খুব ভালো। কিন্তু কেউ যাচাই করে দেখেনি।', 'শোনা কথায় ভরসা'],
  ['একই বায়োডাটা দশ জায়গায় পাঠাতে পাঠাতে পরিবার ক্লান্ত।', 'বারবার একই কাজ'],
  ['প্রবাসী পাত্রের খোঁজ পেতে মাসের পর মাস অপেক্ষা।', 'দূরত্বের বাধা'],
  ['পরিচয়ের আগেই মেয়ের ছবি ঘুরছে অচেনা ফোনে।', 'গোপনীয়তার ঝুঁকি'],
];
const OLD = ['ঘটকের পেছনে মাসের পর মাস খরচ আর সময়', 'তথ্য সত্য কিনা জানার উপায় নেই', 'ছবি আর নম্বর অনেকের হাতে ছড়িয়ে যায়', 'প্রবাসী পাত্র-পাত্রী খোঁজা প্রায় অসম্ভব'];
const NEW = ['যাচাইকৃত বায়োডাটা, এক জায়গায়, ঘরে বসে', 'NID আর পারিবারিক তথ্য আগেই যাচাই করা', 'ছবি আর নম্বর খোলে শুধু পারস্পরিক আগ্রহে', 'দেশ-বিদেশের হাজারো প্রার্থী, একজন ম্যাচমেকার'];

const pick = (list: string[] | undefined, i: number, fallback: string) => list?.[i]?.trim() || fallback;

const PrivacyFirstSection: React.FC<{ onOpenRegister: () => void }> = ({ onOpenRegister }) => {
  const { lang } = useHomeLang();
  const reg = (e: React.MouseEvent) => { e.preventDefault(); onOpenRegister(); };
  const privacyPoints = lang === 'bn'
    ? [
        'আপনার তথ্য অপ্রয়োজনে প্রকাশ হওয়া কমায়',
        'অবাঞ্ছিত ও ভুয়া যোগাযোগ থেকে আপনাকে সুরক্ষা দেয়',
        'দুজনের সম্মতিতেই ছবি, নাম ও ফোন নম্বর দেখা যায়',
      ]
    : [
        'Reduces unnecessary exposure of your personal details',
        'Protects you from unwanted or fake contacts',
        'Photos, full name, and phone number unlock only on mutual interest',
      ];
  return (
    <section
      id="hv2-privacy"
      className="bg-white border-t border-[#E3E7F2] py-12 sm:py-16 lg:py-24 px-4 sm:px-6 lg:px-8"
      aria-label={lang === 'bn' ? 'গোপনীয়তাই আগে' : 'Privacy First'}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-12 lg:gap-16">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl sm:rounded-3xl bg-[#F0EEE9] border border-[#E5E2DC] shadow-[0_18px_48px_-28px_rgba(17,22,90,0.22)]">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_2bd7f4a2faba20ea_2afdd444.jpeg"
              alt={
                lang === 'bn'
                  ? 'Shadikabbo.com ভেরিফাইড প্রোফাইল — ম্যাচের আগে নাম, যোগাযোগের তথ্য ও আরও ছবি গোপন থাকে'
                  : 'Shadikabbo.com verified profile showing name, contact details, and extra photos kept private before mutual interest'
              }
              className="w-full h-auto block"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5 sm:space-y-6">
          <span
            className="inline-block text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#1F2687]"
            style={{ fontFamily: lang === 'bn' ? "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif" : "'Plus Jakarta Sans',system-ui,sans-serif" }}
          >
            {lang === 'bn' ? 'গোপনীয়তাই আগে' : 'Privacy First'}
          </span>

          <h2
            className="text-3xl sm:text-4xl lg:text-[50px] font-bold leading-[1.22] tracking-tight text-[#11165A]"
            style={{ fontFamily: lang === 'bn' ? "'Noto Serif Bengali','Cormorant Garamond',Georgia,serif" : "'Cormorant Garamond',Georgia,serif" }}
          >
            {lang === 'bn'
              ? 'আপনার ব্যক্তিগত তথ্য সবার জন্য খোলা থাকা উচিত নয়'
              : 'Your personal information should not be open to everyone'}
          </h2>

          <p
            className="text-base sm:text-[17px] leading-[1.75] text-[#555E7A] max-w-xl"
            style={{ fontFamily: lang === 'bn' ? "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif" : "'Plus Jakarta Sans',system-ui,sans-serif" }}
          >
            {lang === 'bn' ? (
              <>
                <strong className="font-bold text-[#11165A]">Shadikabbo</strong> গোপনীয়তা মাথায় রেখেই তৈরি। ব্যবহারকারীরা প্রথমে প্রোফাইলের সীমিত তথ্য দেখেন, আর বাকি তথ্য কেবল দুজনের আগ্রহ থাকলেই দেখা যায়।
              </>
            ) : (
              <>
                <strong className="font-bold text-[#11165A]">Shadikabbo</strong> is built with privacy at its core. Members only see limited profile details at first, and full information unlocks only after mutual interest.
              </>
            )}
          </p>

          <ul
            className="pt-5 border-t border-[#E3E7F2] space-y-3.5"
            style={{ fontFamily: lang === 'bn' ? "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif" : "'Plus Jakarta Sans',system-ui,sans-serif" }}
          >
            {privacyPoints.map((point) => (
              <li key={point} className="flex items-start gap-3.5">
                <span className="mt-0.5 w-6 h-6 rounded-full bg-[#EEF1FA] border border-[#DCE1F0] text-[#1F2687] flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
                <span className="text-sm sm:text-base font-medium text-[#1F2687] leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <a
              href="/register"
              onClick={reg}
              className="inline-flex items-center justify-center min-h-[46px] px-7 rounded-full bg-[#D91B2B] hover:bg-[#b91422] text-white text-sm font-bold shadow-[0_10px_24px_-12px_rgba(217,27,43,0.6)] transition-all duration-200 hover:-translate-y-0.5"
              style={{ fontFamily: lang === 'bn' ? "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif" : "'Plus Jakarta Sans',system-ui,sans-serif" }}
            >
              {lang === 'bn' ? 'নিরাপদে শুরু করুন' : 'Start Safely'}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export const HomeStoryIntro: React.FC<StoryProps> = ({ onOpenRegister, onOpenLogin, onLoginIntent, featuredProfilesSlot }) => {
  const { lang, t } = useHomeLang();
  const design = useHomeDesign();
  const loginBanner = onOpenLogin ? (
    <section
      className="bg-white py-5 sm:py-8 md:py-10 px-3 sm:px-6 lg:px-8 border-t border-[#E3E7F2]"
      aria-label={lang === 'bn' ? 'বিশ্বাসের সাথে নতুন শুরু — প্রোফাইল দেখুন' : 'A new beginning with trust — view profiles'}
    >
      <div className="max-w-7xl mx-auto">
        <button
          type="button"
          onClick={onOpenLogin}
          onMouseEnter={onLoginIntent}
          onFocus={onLoginIntent}
          data-testid="button-home-login-banner"
          aria-label={lang === 'bn' ? 'লগইন করুন এবং প্রোফাইল দেখুন' : 'Log in to view profiles'}
          className="group relative block w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-[#E3E7F2] bg-[#1a130e] shadow-[0_18px_45px_-24px_rgba(17,22,90,0.28)] cursor-pointer transition-all duration-300 hover:shadow-[0_24px_55px_-22px_rgba(31,38,135,0.34)] hover:border-[#C7CEE8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1F2687]/35 focus-visible:ring-offset-2"
        >
          <img
            src="/assets/aistudio/Gemini_Generated_Image_dc604a052bbb5b18_2fd8df7e.jpeg"
            alt={lang === 'bn' ? 'বিশ্বাসের সাথে নতুন শুরু। Shadikabbo-তে আজই যুক্ত হোন, আর ভেরিফাইড প্রোফাইল থেকে খুঁজে নিন উপযুক্ত জীবনসঙ্গী। প্রোফাইল দেখুন।' : 'A new beginning with trust. Join Shadikabbo today and find a suitable life partner from verified profiles. View profiles.'}
            className="w-full h-auto block transition-transform duration-500 ease-out group-hover:scale-[1.015]"
            loading="lazy"
            decoding="async"
          />
        </button>
      </div>
    </section>
  ) : null;
  if (design.sections?.story === false) {
    return (
      <>
        {loginBanner}
        <PrivacyFirstSection onOpenRegister={onOpenRegister} />
        {featuredProfilesSlot}
      </>
    );
  }
  const reg = (e: React.MouseEvent) => { e.preventDefault(); onOpenRegister(); };
  return (
    <>
    <HV2 className="hv2-light">
      <section className="band" id="hv2-why">
        <div className="wrap why">
          <div className="pic arch rv wipe"><img src={design.whyImage?.trim() || IMG('why-story.webp')} alt={lang === 'bn' ? 'ফোন ব্যবহার করছেন এমন এক তরুণী ও তরুণ' : 'A young woman and man using their phones'} width={800} height={1000} loading="lazy" decoding="async" /></div>
          <div className="rv">
            <span className="kicker">{t('কেন শাদী কাব্য')}</span>
            <h2>{t('বিয়ের খোঁজ, দুশ্চিন্তা আর ঝুঁকি ছাড়াই')}</h2>
            <p className="lead">{t('আমরা অ্যাপের মতো সোয়াইপ করাই না। মানুষ দিয়ে যাচাই করি, পরিবারকে সাথে রাখি।')}</p>
            <ul className="checks">
              {CHECKS.map(([i, ti, d], n) => (
                <li key={ti} style={{ ['--d' as string]: `${n * 0.09}s` }}>
                  <span className="ico"><Svg d={P[i]} /></span>
                  <div><b>{t(ti)}</b><span>{t(d)}</span></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </HV2>

    {loginBanner}

    <HV2 className="hv2-light">
      {design.sections?.journey !== false && (
        <section className="stack" id="hv2-stack" aria-label={t('পরিচয় থেকে পরিণয়, সম্মানের সাথে')}>
          {PANELS.map((p, i) => (
            <div className={`panel ${p.cls}`} key={p.cls}>
              <div className="inner">
                <div className="pimg"><img src={pick(design.panelImages, i, IMG(`couple-${p.img}.webp`))} alt="" loading="lazy" decoding="async" /></div>
                <div className="ptext">
                  <span className="num">{p.num}</span>
                  <div className="script">{t(p.script)}</div>
                  <small>{t(p.small)}</small>
                  <q>{t(p.q)}</q>
                  <span className="line" />
                  {p.cta && <a className="btn btn-red" href="/register" onClick={reg} style={{ marginTop: 28, alignSelf: 'flex-start' }}>{t('বিনামূল্যে শুরু করুন')}</a>}
                </div>
                <span className="shade" />
              </div>
            </div>
          ))}
        </section>
      )}
    </HV2>

    <PrivacyFirstSection onOpenRegister={onOpenRegister} />

    {featuredProfilesSlot}

    <HV2 className="hv2-light">
      <section className="statement">
        <div className="wrap">
          <svg className="say-mark" viewBox="0 0 54 54" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="20" cy="27" r="13" /><circle cx="34" cy="27" r="13" /><path d="M27 6l3 4-3 3-3-3z" fill="currentColor" /></svg>
          <p className="say" id="hv2-say" key={lang}>
            {SAY[lang].split(' ').map((w, i) => (
              <React.Fragment key={i}>
                <span className={w.startsWith('*') ? 'w k' : 'w'}>{w.replace(/^\*/, '')}</span>{' '}
              </React.Fragment>
            ))}
          </p>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="rv" style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
            <span className="kicker">{t('সমস্যাটা কোথায়')}</span>
            <h2>{t('বিয়ের খোঁজ এত কষ্টের হওয়ার কথা না')}</h2>
          </div>
          <div className="probs">
            {PROBS.map(([ic, ti, d], i) => (
              <article className="prob rv" key={ti} style={{ ['--d' as string]: `${i * 0.09}s` }}>
                <span className="no">0{i + 1}</span>
                <div className="ico"><Svg d={ic} /></div>
                <h3>{t(ti)}</h3>
                <p>{t(d)}</p>
              </article>
            ))}
          </div>
          <div className="quotes">
            {QUOTES.map(([q, ti], i) => (
              <div className="qt rv" key={ti} style={{ ['--d' as string]: `${i * 0.09}s` }}><q>{t(q)}</q><span>{t(ti)}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="band compare">
        <div className="wrap">
          <div className="rv" style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
            <span className="kicker">{t('পুরনো পদ্ধতি বনাম শাদী কাব্য')}</span>
            <h2>{t('ঘটকের দৌড়ঝাঁপ নয়, এবার নিশ্চিন্ত খোঁজ')}</h2>
          </div>
          <div className="cmp">
            <div className="col old rv"><h3>{t('পুরনো পদ্ধতি')}</h3><ul>{OLD.map((x) => <li key={x}><span className="x"><Svg d={P.x} /></span>{t(x)}</li>)}</ul></div>
            <div className="col new rv" style={{ ['--d' as string]: '.09s' }}><h3>{t('শাদী কাব্যে')}</h3><ul>{NEW.map((x) => <li key={x}><span className="ok"><Svg d={P.check} /></span>{t(x)}</li>)}</ul></div>
          </div>
        </div>
      </section>

      <section className="window" aria-label={t('শাদী কাব্য')}>
        <div className="win-bg" aria-hidden="true">
          {['bd', 'uk', 'us', 'ca'].map((c, i) => <img key={c} src={pick(design.windowImages, i, IMG(`couple-${c}.webp`))} alt="" loading="lazy" decoding="async" />)}
        </div>
        <div className="wrap win-text rv">
          <span className="kicker" style={{ color: 'var(--gold-l)' }}>{t('শাদী কাব্য')}</span>
          {lang === 'bn' ? <h2>বিয়ের খোঁজ, এবার <em>সম্মানের সাথে</em></h2> : <h2>Finding a spouse, now <em>with respect</em></h2>}
          <p>{t('যাচাই করা মানুষ, পরিবারকে সাথে নিয়ে, আপনার গোপনীয়তা রেখে।')}</p>
          <a className="btn btn-red" href="#hv2-how" onClick={go('hv2-how')}>{t('দেখুন কীভাবে')}</a>
        </div>
      </section>
    </HV2>
    </>
  );
};

/* ================= 2. Countries ribbon (flags marquee + audience) ================= */
const C1: Array<[string, string]> = [['bd', 'বাংলাদেশ'], ['sa', 'সৌদি আরব'], ['my', 'মালয়েশিয়া'], ['ae', 'সংযুক্ত আরব আমিরাত'], ['qa', 'কাতার'], ['it', 'ইতালি'], ['sg', 'সিঙ্গাপুর'], ['om', 'ওমান'], ['kw', 'কুয়েত'], ['gb', 'যুক্তরাজ্য']];
const C2: Array<[string, string]> = [['fr', 'ফ্রান্স'], ['mv', 'মালদ্বীপ'], ['us', 'যুক্তরাষ্ট্র'], ['jp', 'জাপান'], ['au', 'অস্ট্রেলিয়া'], ['ca', 'কানাডা'], ['de', 'জার্মানি'], ['se', 'সুইডেন'], ['ie', 'আয়ারল্যান্ড'], ['nl', 'নেদারল্যান্ডস'], ['nz', 'নিউজিল্যান্ড']];
const AUD = ['অবিবাহিত', 'ডিভোর্সি', 'বিধবা / বিপত্নীক', 'সিঙ্গেল প্যারেন্ট', 'দেশে থাকেন', 'প্রবাসে থাকেন', 'সন্তানের জন্য খুঁজছেন এমন বাবা-মা', 'পেশাজীবী', 'ডাক্তার ও ইঞ্জিনিয়ার', 'সব ধর্ম ও সম্প্রদায়'];

export const HomeCountriesRibbon: React.FC = () => {
  const { t } = useHomeLang();
  const design = useHomeDesign();
  if (design.sections?.ribbon === false) return null;
  const row = (L: Array<[string, string]>, hidden: boolean) =>
    L.map(([f, n]) => <span className="it" key={(hidden ? 'h' : '') + f} aria-hidden={hidden || undefined}><Flag code={f} />{t(n)}</span>);
  return (
    <HV2 className="hv2-light hv2-ribbon">
      <div className="wrap"><p className="marq-title">{t('আমাদের সদস্যরা যেসব দেশে থাকেন')}</p></div>
      <div className="marq"><div className="track">{row(C1, false)}{row(C1, true)}</div></div>
      <div className="marq rev" style={{ marginTop: 12 }}><div className="track">{row(C2, false)}{row(C2, true)}</div></div>
      <div className="aud" aria-label={t('কাদের জন্য')}>
        <div className="track">
          {[false, true].map((h) => AUD.map((a) => (
            <React.Fragment key={(h ? 'h' : '') + a}>
              <span aria-hidden={h || undefined}>{t(a)}</span><i aria-hidden="true"><svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: HEART }} /></i>
            </React.Fragment>
          )))}
        </div>
      </div>
    </HV2>
  );
};

/* ================= 3. Steps · Privacy · Stack · Horizontal features ================= */
const STEPS: Array<[string, string]> = [
  ['প্রোফাইল খুলুন', 'নিজের বা পরিবারের সদস্যের বায়োডাটা দিন।'],
  ['যাচাই', 'NID আর তথ্য যাচাই করেন আমাদের টিম।'],
  ['প্রস্তাব পাঠান', 'পছন্দের প্রার্থীকে আগ্রহ জানান।'],
  ['পরিবারের আলাপ', 'ম্যাচমেকার দুই পরিবারের সাথে কথা বলিয়ে দেন।'],
  ['শুভ বিবাহ', 'দুই পরিবারের সম্মতিতে নতুন জীবন।'],
];
const PANELS = [
  { cls: 'p1', img: 'uk', num: '01 / 03', script: 'পরিচয়', small: 'পারস্পরিক আগ্রহ আগে', q: 'আগ্রহ না মিললে কেউ আপনার পুরো প্রোফাইল দেখতে পারবে না।', cta: false },
  { cls: 'p2', img: 'bd', num: '02 / 03', script: 'পছন্দ', small: 'পরিবারকে সাথে নিয়ে', q: 'ম্যাচমেকার দুই পরিবারের সাথে সম্মানের সাথে আলাপ করিয়ে দেন।', cta: false },
  { cls: 'p3', img: 'ca', num: '03 / 03', script: 'পরিণয়', small: 'বিয়ের জন্য সঠিক মানুষ', q: 'একটি সঠিক প্রস্তাব বদলে দিতে পারে পুরো জীবন।', cta: true },
];
const FEATS: Array<[string, string, string]> = [
  [P.heart, 'পারস্পরিক ম্যাচ', 'দুই পক্ষ আগ্রহ দেখালে তবেই যোগাযোগ খোলে।'],
  [LOCK, 'গোপনীয় প্রোফাইল', 'গুরুত্বপূর্ণ তথ্য সুরক্ষিত থাকে আগ্রহ মেলা পর্যন্ত।'],
  [P.shield, 'যাচাইকৃত ও সক্রিয়', 'আসল মানুষ, আসল উদ্দেশ্য। ভুয়া প্রোফাইল নয়।'],
  [P.user, 'ব্যক্তিগত ম্যাচমেকার', 'অভিজ্ঞ একজন পুরো পথটা আপনার সাথে থাকবেন।'],
  ['<path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>', 'অফিসে সরাসরি সাক্ষাৎ', 'ধানমন্ডি ও উত্তরা অফিসে এসে কথা বলতে পারেন।'],
  [P.globe, 'প্রবাসী ডেস্ক', 'বিশ্বজুড়ে বাঙালি পরিবারের জন্য আলাদা সেবা।'],
  ['<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>', 'পরিবারকে সাথে নিয়ে', 'অভিভাবকেরা শুরু থেকেই যুক্ত থাকতে পারেন।'],
  ['<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>', 'নিরাপদ পেমেন্ট', 'বিকাশ, নগদ, রকেট বা কার্ডে নিরাপদে পেমেন্ট।'],
];

export const HomeJourney: React.FC<StoryProps> = ({ onOpenRegister }) => {
  const { lang, t } = useHomeLang();
  const design = useHomeDesign();
  if (design.sections?.journey === false) return null;
  const reg = (e: React.MouseEvent) => { e.preventDefault(); onOpenRegister(); };
  return (
    <>
    <HV2 className="hv2-light">
      <section className="band steps-band" id="hv2-how">
        <div className="wrap" style={{ position: 'relative' }}>
          <div className="rv" style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
            <span className="kicker" style={{ color: '#FF8A90' }}>{t('কীভাবে কাজ করে')}</span>
            <h2>{t('পাঁচ ধাপে বিয়ে পর্যন্ত')}</h2>
            <p className="lead" style={{ marginInline: 'auto' }}>{t('প্রতিটি ধাপে আপনার ম্যাচমেকার পাশে থাকবেন।')}</p>
          </div>
          <div className="steps" id="hv2-steps">
            {STEPS.map(([ti, d], i) => (
              <div className="step rv" key={ti} style={{ ['--d' as string]: `${i * 0.09}s` }}>
                <div className="n">{lang === 'bn' ? bnNum(i + 1) : i + 1}</div>
                <div><h3>{t(ti)}</h3><p>{t(d)}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </HV2>

    <HV2 className="hv2-light">
      <section className="hscroll" id="hv2-hs">
        <div className="hs-pin">
          <div className="wrap" style={{ width: '100%' }}>
            <div className="head rv">
              <div><span className="kicker">{t('কেন আলাদা')}</span><h2>{t('প্রথম ক্লিক থেকে বিয়ের দিন পর্যন্ত, যত্ন নিয়ে বানানো')}</h2></div>
              <a className="btn btn-red" href="/register" onClick={reg}>{t('বিনামূল্যে শুরু করুন')}</a>
            </div>
            <div className="hs-bar"><i /></div>
          </div>
          <div className="hs-track" id="hv2-feats">
            {FEATS.map(([ic, ti, d], i) => (
              <div className="feat" key={ti}><span className="fn">0{i + 1}</span><div className="ico"><Svg d={ic} /></div><h3>{t(ti)}</h3><p>{t(d)}</p></div>
            ))}
          </div>
        </div>
      </section>
    </HV2>
    </>
  );
};

/* ================= 4. FAQ · Closing CTA ================= */
const FAQS: Array<[string, string]> = [
  ['শাদী কাব্য কি ডেটিং অ্যাপ?', 'না। এটি শুধু বিয়ের জন্য, পরিবারকে সাথে রেখে কাজ করা একটি ম্যাট্রিমোনিয়াল ও ম্যাচমেকিং সেবা।'],
  ['প্রোফাইল খুলতে কি টাকা লাগে?', 'প্রোফাইল খোলা বিনামূল্যে। প্রস্তাব পাঠানো, যোগাযোগ আনলক আর ম্যাচমেকার সেবার জন্য মেম্বারশিপ প্যাকেজ নিতে হয়।'],
  ['আমার ছবি আর নম্বর কারা দেখবে?', 'পারস্পরিক আগ্রহ না হওয়া পর্যন্ত কেউ আপনার ছবি, পুরো নাম বা নম্বর দেখতে পারবে না।'],
  ['প্রোফাইল কীভাবে যাচাই হয়?', 'NID, শিক্ষাগত যোগ্যতা আর পারিবারিক তথ্য আমাদের টিম ফোনে ও কাগজপত্রে যাচাই করে।'],
  ['প্রবাসে থাকলে কি সেবা নেওয়া যাবে?', 'হ্যাঁ। যুক্তরাজ্য, আমেরিকা, কানাডা, অস্ট্রেলিয়া ও মধ্যপ্রাচ্যের প্রবাসী পরিবারের জন্য আলাদা ডেস্ক আছে।'],
  ['কীভাবে পেমেন্ট করব?', 'বিকাশ, নগদ, রকেট বা কার্ড দিয়ে নিরাপদে অনলাইনে পেমেন্ট করা যায়।'],
];

export const HomeClosing: React.FC<StoryProps> = ({ onOpenRegister }) => {
  const { lang, t } = useHomeLang();
  const design = useHomeDesign();
  if (design.sections?.closing === false) return null;
  return (
    <HV2 className="hv2-light">
      <section className="band" id="hv2-faq" style={{ background: 'var(--mist)' }}>
        <div className="wrap faq">
          <div className="rv">
            <span className="kicker">{t('প্রশ্নোত্তর')}</span>
            <h2>{t('সাধারণ কিছু প্রশ্ন')}</h2>
            <p className="lead">{t('আরও কিছু জানতে চাইলে আমাদের অফিসে যোগাযোগ করুন।')}</p>
          </div>
          <div className="rv hv2-faq-list">
            {FAQS.map(([q, a], i) => (
              <details key={q} open={i === 0}><summary>{t(q)}</summary><p>{t(a)}</p></details>
            ))}
          </div>
        </div>
      </section>
      <section className="band cta">
        <div className="wrap" style={{ position: 'relative' }}>
          {lang === 'bn' ? <h2 className="rv">পরিচয় · পছন্দ · <span>পরিণয়</span></h2> : <h2 className="rv">Meet · Choose · <span>Marry</span></h2>}
          <p className="rv">{t('একটি সঠিক প্রস্তাব বদলে দিতে পারে পুরো জীবন। আজই প্রথম ধাপটা নিন।')}</p>
          <div className="ctas rv">
            <a className="btn btn-red" href="/register" onClick={(e) => { e.preventDefault(); onOpenRegister(); }}>{t('বিনামূল্যে রেজিস্ট্রেশন')}</a>
            <a className="btn btn-ghost" href="#hv2-how" onClick={go('hv2-how')}>{t('কীভাবে কাজ করে')}</a>
          </div>
        </div>
      </section>
    </HV2>
  );
};
