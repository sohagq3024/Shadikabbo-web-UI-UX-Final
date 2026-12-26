import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileText,
  Globe2,
  HeartHandshake,
  MapPin,
  Search,
  Scale,
  UsersRound,
} from 'lucide-react';

import { useHomeLang } from '../home-v2/HomeLang';
import { TeamSection } from './TeamSection';

const SECTIONS = [
  { id: 'company', label: { bn: 'কোম্পানি', en: 'Company' } },
  { id: 'services', label: { bn: 'সেবাসমূহ', en: 'Services' } },
  { id: 'how-it-works', label: { bn: 'কীভাবে কাজ করে', en: 'How it works' } },
  { id: 'leadership', label: { bn: 'নেতৃত্ব', en: 'Leadership' } },
  { id: 'team', label: { bn: 'টিম', en: 'Team' } },
  { id: 'branches', label: { bn: 'শাখাসমূহ', en: 'Branches' } },
  { id: 'terms', label: { bn: 'শর্তাবলি', en: 'Terms' } },
] as const;

const SELF_SERVICE_PLANS = [
  {
    name: { bn: 'বেসিক', en: 'Basic' },
    duration: { bn: '৩ মাস', en: '3 months' },
    proposalsPerDay: { bn: '১০', en: '10' },
    messages: { bn: '১০০', en: '100' },
    profileViews: { bn: '১০০', en: '100' },
  },
  {
    name: { bn: 'স্ট্যান্ডার্ড', en: 'Standard' },
    duration: { bn: '৬ মাস', en: '6 months' },
    proposalsPerDay: { bn: '২০', en: '20' },
    messages: { bn: '২৫০', en: '250' },
    profileViews: { bn: '২৫০', en: '250' },
    highlight: true,
  },
  {
    name: { bn: 'প্রিমিয়াম', en: 'Premium' },
    duration: { bn: '১২ মাস', en: '12 months' },
    proposalsPerDay: { bn: '৩০', en: '30' },
    messages: { bn: '৬০০', en: '600' },
    profileViews: { bn: '৬০০', en: '600' },
  },
];

const MATCHMAKING_PLANS = [
  {
    name: { bn: 'বেসিক', en: 'Basic' },
    duration: { bn: '১ বছর', en: '1 year' },
    matchmakers: { bn: '১', en: '1' },
    serviceDays: { bn: '২ দিন', en: '2 days' },
  },
  {
    name: { bn: 'স্ট্যান্ডার্ড', en: 'Standard' },
    duration: { bn: '১ বছর', en: '1 year' },
    matchmakers: { bn: '২', en: '2' },
    serviceDays: { bn: '৪ দিন', en: '4 days' },
    highlight: true,
  },
  {
    name: { bn: 'প্রিমিয়াম', en: 'Premium' },
    duration: { bn: '১ বছর', en: '1 year' },
    matchmakers: { bn: '৩', en: '3' },
    serviceDays: { bn: '৬ দিন', en: '6 days' },
  },
];

const LEADERSHIP = [
  {
    name: 'Esha Jahan',
    role: {
      en: 'Owner & Chief Executive Officer',
      bn: 'মালিক ও প্রধান নির্বাহী কর্মকর্তা (CEO)',
    },
    detail: {
      en: 'A young entrepreneur with an MBA from a university in Bangladesh and businesses that include matrimonial media.',
      bn: 'বাংলাদেশের একটি বিশ্ববিদ্যালয় থেকে এমবিএ ডিগ্রিধারী একজন তরুণ উদ্যোক্তা; ম্যাট্রিমোনিয়াল মিডিয়াসহ একাধিক ব্যবসায় যুক্ত।',
    },
    mark: 'EJ',
  },
  {
    name: 'Atik Hasan',
    role: {
      en: 'Managing Director',
      bn: 'ব্যবস্থাপনা পরিচালক (Managing Director)',
    },
    detail: {
      en: 'Managing Director of Shadikabbo.',
      bn: 'শাদীকাব্যের ব্যবস্থাপনা পরিচালক।',
    },
    mark: 'AH',
  },
  {
    name: 'Ahsan Habib Sohag',
    role: {
      en: 'General Manager · Both branches',
      bn: 'জেনারেল ম্যানেজার · উভয় শাখা',
    },
    detail: {
      en: 'Oversees general management across the Uttara and Dhanmondi branches.',
      bn: 'উত্তরা ও ধানমন্ডি উভয় শাখার সার্বিক ব্যবস্থাপনা তদারকি করেন।',
    },
    mark: 'AS',
  },
];

const BRANCHES = [
  {
    key: 'uttara',
    name: { en: 'Uttara', bn: 'উত্তরা' },
    label: { en: 'Head office', bn: 'প্রধান কার্যালয়' },
    manager: 'Marufa Akter',
    address: {
      en: 'House #15, Sonargaon Janapath Road, 3rd Floor, Apartment 3/A, Sector #12, Uttara, Dhaka 1230, Bangladesh.',
      bn: 'বাড়ি #১৫, সোনারগাঁও জনপথ রোড, ৩য় তলা, অ্যাপার্টমেন্ট ৩/এ, সেক্টর #১২, উত্তরা, ঢাকা ১২৩০, বাংলাদেশ।',
    },
    marker: '01',
  },
  {
    key: 'dhanmondi',
    name: { en: 'Dhanmondi', bn: 'ধানমন্ডি' },
    label: { en: 'Dhaka branch', bn: 'ঢাকা শাখা' },
    manager: 'Sumaiya Akter',
    address: {
      en: '2nd Floor, Mohammadia Super Market, 4 Sobhanbag Road, Dhaka 1209, Bangladesh.',
      bn: '২য় তলা, মোহাম্মদীয়া সুপার মার্কেট, ৪ সোবহানবাগ রোড, ঢাকা ১২০৯, বাংলাদেশ।',
    },
    marker: '02',
  },
];

const HOW_IT_WORKS_SELF = [
  {
    en: 'Register and complete your profile.',
    bn: 'রেজিস্ট্রেশন করে আপনার প্রোফাইল সম্পূর্ণ করুন।',
  },
  {
    en: 'Choose a package.',
    bn: 'একটি প্যাকেজ বেছে নিন।',
  },
  {
    en: 'Browse profiles and send proposals.',
    bn: 'প্রোফাইল দেখুন এবং প্রস্তাব পাঠান।',
  },
  {
    en: 'Talk with the other family and decide.',
    bn: 'অপর পরিবারের সাথে কথা বলে সিদ্ধান্ত নিন।',
  },
];

const HOW_IT_WORKS_MATCHMAKING = [
  {
    en: 'Register and tell us what you are looking for.',
    bn: 'রেজিস্ট্রেশন করুন এবং আপনি কেমন পাত্র-পাত্রী খুঁজছেন তা জানান।',
  },
  {
    en: 'Choose a package and your matchmaker is assigned.',
    bn: 'একটি প্যাকেজ নিন, আপনার জন্য ম্যাচমেকার নির্ধারণ করা হবে।',
  },
  {
    en: 'Receive CVs and updates on your service days.',
    bn: 'আপনার সার্ভিস ডে-তে সিভি ও নিয়মিত আপডেট পান।',
  },
  {
    en: 'Both families talk and decide.',
    bn: 'উভয় পরিবার কথা বলে সিদ্ধান্ত নিন।',
  },
];

const TERMS_LIST = [
  {
    en: 'ShadiKabbo.com tries to find suitable matches but does not guarantee marriage.',
    bn: 'ShadiKabbo.com উপযুক্ত পাত্র-পাত্রী খুঁজে দেওয়ার চেষ্টা করে, তবে বিয়ের নিশ্চয়তা দেয় না।',
  },
  {
    en: 'Clients are responsible for verifying the accuracy of personal and family information.',
    bn: 'ব্যক্তিগত ও পারিবারিক তথ্যের সত্যতা যাচাই করার দায়িত্ব গ্রাহকের।',
  },
  {
    en: 'Registration fees are strictly non-refundable and non-transferable.',
    bn: 'রেজিস্ট্রেশন ফি কোনোভাবেই ফেরতযোগ্য বা হস্তান্তরযোগ্য নয়।',
  },
  {
    en: 'Registration does not guarantee a successful match or marriage.',
    bn: 'রেজিস্ট্রেশন করলেই ম্যাচ বা বিয়ে হবে, এমন নিশ্চয়তা নেই।',
  },
  {
    en: 'Applicable matching fees must be paid within the specified period.',
    bn: 'প্রযোজ্য ম্যাচিং ফি নির্ধারিত সময়ের মধ্যে পরিশোধ করতে হবে।',
  },
  {
    en: 'Final decisions, mutual consent, and personal information verification are the responsibility of the concerned parties.',
    bn: 'চূড়ান্ত সিদ্ধান্ত, পারস্পরিক সম্মতি ও ব্যক্তিগত তথ্য যাচাইয়ের দায়িত্ব সংশ্লিষ্ট পক্ষের।',
  },
  {
    en: 'Matchmaking packages are valid for 1 year and must be renewed to continue the service.',
    bn: 'ম্যাচমেকিং প্যাকেজের মেয়াদ ১ বছর; সেবা চালু রাখতে নবায়ন করতে হবে।',
  },
];

export interface AboutPageProps {
  onOpenRegister?: () => void;
  initialSection?: string | null;
  onInitialSectionHandled?: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  onOpenRegister,
  initialSection,
  onInitialSectionHandled,
}) => {
  const { lang, setLang } = useHomeLang();
  const [activeSection, setActiveSection] = useState<string>('company');

  const changeLang = (next: 'bn' | 'en') => {
    setLang(next);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveSection(id);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const targetId =
      initialSection ||
      (window.location.hash ? window.location.hash.replace(/^#/, '') : null);
    if (!targetId) return;
    if (!SECTIONS.some((s) => s.id === targetId)) return;

    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        setActiveSection(targetId);
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      onInitialSectionHandled?.();
    }, 60);

    return () => window.clearTimeout(timer);
  }, [initialSection, onInitialSectionHandled]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-84px 0px -55% 0px',
        threshold: [0, 0.15, 0.5],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const t = (bn: string, en: string) => (lang === 'bn' ? bn : en);
  const sectionScrollMargin = 'scroll-mt-[68px] sm:scroll-mt-[72px]';

  return (
    <div
      className="min-h-[100dvh] w-full overflow-x-clip bg-[#f4f6fb] text-[#11165a]"
      data-testid="page-about"
      data-lang={lang}
      lang={lang}
    >
      {/* 1. Intro */}
      <section
        aria-labelledby="about-title"
        className="relative isolate overflow-hidden bg-[#11165a] text-[#ffffff]"
        data-testid="section-about-intro"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full border border-white/[0.08]" />
          <div className="absolute -right-20 -top-28 h-[24rem] w-[24rem] rounded-full border border-white/[0.08]" />
          <div className="absolute right-[10%] top-1/2 hidden h-px w-[42%] bg-gradient-to-r from-transparent via-[#d91b2b]/50 to-transparent lg:block" />
          <div className="absolute bottom-0 left-0 h-1 w-36 bg-[#d91b2b]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-8 sm:pb-16 sm:pt-7 lg:px-12 lg:pb-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">
              {t('আমাদের সম্পর্কে', 'About the company')}
            </span>

            {/* Language Switch */}
            <div
              role="group"
              aria-label={t('ভাষা নির্বাচন করুন', 'Select language')}
              data-testid="about-lang-toggle"
              className="inline-flex shrink-0 items-center rounded-full border border-white/25 bg-white/10 p-1 backdrop-blur-xs"
            >
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => changeLang('en')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors active:scale-[0.96] cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-[#11165a] shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={lang === 'bn'}
                onClick={() => changeLang('bn')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors active:scale-[0.96] cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-white text-[#11165a] shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          <div className="mt-8 grid items-end gap-8 sm:mt-10 lg:mt-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
            <div className="max-w-3xl">
              <p className="mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-[#f18b91]">
                <span className="h-px w-8 shrink-0 bg-[#d91b2b]" />
                <span>
                  {t('বাংলাদেশি ম্যাট্রিমোনিয়াল মিডিয়া সেবা', 'A Bangladeshi matrimonial media service')}
                </span>
              </p>
              <h1
                id="about-title"
                className={`font-display text-[2.15rem] font-semibold leading-[1.15] text-[#ffffff] sm:text-5xl lg:text-[4rem] ${
                  lang === 'en' ? 'tracking-[-0.03em]' : 'tracking-normal'
                }`}
                data-testid="heading-about"
              >
                {t('শাদীকাব্য সম্পর্কে', 'About Shadikabbo')}
              </h1>
              <p className="mt-3 font-display text-xl text-[#e6b8b6] sm:text-2xl">
                {t('গুরুত্বপূর্ণ পরিচয়। সম্মানজনক শুরু।', 'Serious introductions. Respectful beginnings.')}
              </p>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-[#e0e3ec]/85 sm:text-base sm:leading-8">
                {t(
                  'শাদীকাব্য এমন মানুষ ও পরিবারের জন্য কাজ করে যারা সম্মানজনক ও গুরুত্বসহকারে পাত্র-পাত্রী খুঁজছেন—প্রতিটি সিদ্ধান্তে ব্যক্তি ও পরিবারের মর্যাদাকে গুরুত্ব দিয়ে।',
                  'Shadikabbo serves people and families seeking a thoughtful, serious approach to matchmaking—grounded in respect for the people and families behind every decision.',
                )}
              </p>
            </div>

            <div className="relative border-l border-white/20 pb-1 pl-5 sm:pl-6 lg:mb-1 lg:ml-auto lg:max-w-xs">
              <span className="font-display text-5xl leading-none text-[#df7078] sm:text-6xl">
                {t('২০১৫', '2015')}
              </span>
              <p className="mt-3 text-sm leading-6 text-white/75">
                {lang === 'bn' ? (
                  <>
                    প্রতিষ্ঠানটি শুরু হয় <strong className="font-semibold text-white">২০ মে, ২০১৫</strong> তারিখে। ট্রেড লাইসেন্স ইস্যু করা হয় ২০১৫ সালে।
                  </>
                ) : (
                  <>
                    The business began on <strong className="font-semibold text-white">May 20, 2015</strong>. Its trade license was issued in 2015.
                  </>
                )}
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/65">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#e87880]" aria-hidden="true" />
                <span>{t('ঢাকা, বাংলাদেশে প্রতিষ্ঠিত', 'Established in Dhaka, Bangladesh')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sticky section menu */}
      <nav
        aria-label={t('পৃষ্ঠার অংশসমূহ', 'Page sections')}
        data-testid="about-section-nav"
        className="sticky top-0 z-30 border-b border-[#e3e6f2] bg-white/95 shadow-[0_6px_18px_-14px_rgba(17,22,90,0.2)] backdrop-blur-xs"
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-8 lg:px-12">
          <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-[13px] ${
                    isActive
                      ? 'bg-[#11165a] text-white'
                      : 'text-[#333b5c] hover:bg-[#eef1fa] hover:text-[#1f2687]'
                  }`}
                >
                  {sec.label[lang]}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* 3. Company facts */}
      <section
        id="company"
        className={`relative mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20 ${sectionScrollMargin}`}
        aria-labelledby="about-practice-title"
      >
        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
              {t('আমাদের দৃষ্টিভঙ্গি', 'Our perspective')}
            </p>
            <h2
              id="about-practice-title"
              className={`mt-3 max-w-sm font-display text-2xl leading-snug text-[#11165a] sm:text-4xl ${
                lang === 'en' ? 'tracking-tight' : ''
              }`}
            >
              {t('বিয়ে একটি পারিবারিক বিষয়। এতে যত্ন ও গুরুত্ব প্রয়োজন।', 'Matchmaking is a family matter. It deserves care.')}
            </h2>
          </div>
          <div className="max-w-2xl border-t border-[#e3e6f2] pt-5 sm:pt-6">
            <p className="text-sm leading-7 text-[#52596a] sm:text-base sm:leading-8">
              {t(
                'শাদীকাব্য একটি বাংলাদেশি ম্যাট্রিমোনিয়াল মিডিয়া সেবা, যা গুরুতর ও স্থায়ী সম্পর্ক সন্ধানী ব্যক্তি ও পরিবারের জন্য কাজ করে। সম্মানজনক পরিচয় এবং সুচিন্তিত আলোচনাই আমাদের কাজের কেন্দ্রবিন্দু।',
                'Shadikabbo is a Bangladeshi matrimonial media service for individuals and families seeking serious matches. Our work is centered on respectful introductions and considered conversations.',
              )}
            </p>
            <p className="mt-4 text-sm leading-7 text-[#52596a] sm:text-base sm:leading-8">
              {t(
                'ম্যাচমেকিং সেবার মাধ্যমে মানুষ ও পরিবারকে যুক্ত করার ক্ষেত্রে শাদীকাব্য বাংলাদেশের অন্যতম বৃহৎ ম্যাট্রিমোনিয়াল মিডিয়া সেবা।',
                'Shadikabbo is among Bangladesh’s larger matrimonial media services, connecting people and families through its matchmaking work.',
              )}
            </p>
          </div>
        </div>

        <div
          className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-[#e3e6f2] bg-[#e3e6f2] sm:mt-12 sm:grid-cols-3"
          data-testid="about-facts"
        >
          <div className="bg-white p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[#b51e2b]">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
                {t('ঢাকায় উপস্থিতি', 'Dhaka presence')}
              </span>
            </div>
            <p className="mt-3 font-display text-2xl text-[#11165a] sm:text-3xl">
              {t('দুটি শাখা', 'Two branches')}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#646a78]">
              {t(
                'উত্তরা আমাদের প্রধান কার্যালয়; ধানমন্ডি আমাদের দ্বিতীয় ঢাকা শাখা।',
                'Uttara is the head office; Dhanmondi is our second Dhaka branch.',
              )}
            </p>
          </div>
          <div className="bg-white p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[#b51e2b]">
              <UsersRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
                {t('সেবার পেছনের মানুষ', 'People behind the service')}
              </span>
            </div>
            <p className="mt-3 font-display text-2xl text-[#11165a] sm:text-3xl">
              {t('প্রায় ৪৫–৪৮ জন', 'Approx. 45–48')}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#646a78]">
              {t(
                'কর্মী, সাথে প্রায় ৬০–৬৫ জন সংশ্লিষ্ট ব্যক্তি।',
                'Staff, with approximately 60–65 affiliated people.',
              )}
            </p>
          </div>
          <div className="bg-white p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[#b51e2b]">
              <Globe2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
                {t('বিস্তৃত পরিসর', 'A wider reach')}
              </span>
            </div>
            <p className="mt-3 font-display text-2xl text-[#11165a] sm:text-3xl">
              {t('সারা বিশ্বজুড়ে', 'Worldwide')}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#646a78]">
              {t(
                'অস্ট্রেলিয়া ও স্পেনে প্রতিনিধি রয়েছে; বিশ্বজুড়ে পরিবারগুলোকে সেবা দেওয়া হয়।',
                'Representatives in Australia and Spain; serving families worldwide.',
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 4. Our services */}
      <section
        id="services"
        className={`border-y border-[#e3e6f2] bg-white ${sectionScrollMargin}`}
        aria-labelledby="about-services-title"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
              {t('আমাদের সেবাসমূহ', 'Our services')}
            </p>
            <h2
              id="about-services-title"
              className={`mt-3 font-display text-2xl leading-snug text-[#11165a] sm:text-4xl ${
                lang === 'en' ? 'tracking-tight' : ''
              }`}
            >
              {t('দুটি সেবা, আপনার সুবিধা অনুযায়ী বেছে নিন', 'Two ways to find your match')}
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#52596a] sm:text-base">
              {t(
                'আপনি নিজে খুঁজতে চাইলে সেলফ সার্ভিস, অথবা আমাদের ম্যাচমেকারের সহায়তা চাইলে ম্যাচমেকিং সার্ভিস বেছে নিতে পারেন।',
                'Choose Self Service to search independently, or Matchmaking Service if you prefer personal help from our team.',
              )}
            </p>
          </div>

          {/* Two large service overview cards */}
          <div className="mt-8 grid gap-5 lg:mt-10 lg:grid-cols-2 lg:gap-6">
            {/* Self Service Card */}
            <article
              className="flex flex-col justify-between rounded-2xl border border-[#e3e6f2] bg-[#f4f6fb] p-5 sm:p-8"
              data-testid="card-service-self"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1f2687] shadow-2xs ring-1 ring-[#e3e6f2]">
                    <Search className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#1f2687] ring-1 ring-[#e3e6f2]">
                    {t('নিজে খুঁজুন', 'Search yourself')}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl text-[#11165a] sm:text-[1.75rem]">
                  {t('সেলফ সার্ভিস', 'Self Service')}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#454d63] sm:text-[15px]">
                  {t(
                    'নিজের জন্য নিজেই খুঁজুন। ওয়েবসাইটে রেজিস্ট্রেশন করে প্রোফাইল সম্পূর্ণ করুন, একটি প্যাকেজ নিন, তারপর কারও সাহায্য ছাড়াই প্রোফাইল দেখুন ও প্রস্তাব পাঠান।',
                    "You search for yourself. Register on our website, complete your profile, choose a package, then browse profiles and send proposals on your own, without anyone's help.",
                  )}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-[#e3e6f2] bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1f2687]">
                  {t('যাদের জন্য', 'Best for')}
                </p>
                <p className="mt-1 text-sm leading-6 text-[#52596a]">
                  {t(
                    'যারা নিজের সময়মতো নিজে পছন্দ করতে চান',
                    'People who want to choose for themselves, at their own pace',
                  )}
                </p>
              </div>
            </article>

            {/* Matchmaking Service Card */}
            <article
              className="flex flex-col justify-between rounded-2xl border border-[#1f2687]/25 bg-[#11165a] p-5 text-white sm:p-8"
              data-testid="card-service-matchmaking"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#f5b4b9] ring-1 ring-white/15">
                    <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-[#d91b2b] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-white">
                    {t('ব্যক্তিগত সহায়তা', 'Personal help')}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl text-white sm:text-[1.75rem]">
                  {t('ম্যাচমেকিং সার্ভিস', 'Matchmaking Service')}
                </h3>
                <p className="mt-3 text-sm leading-7 text-white/85 sm:text-[15px]">
                  {t(
                    'আপনার হয়ে আমরা খুঁজি। আমাদের ম্যাচমেকার উপযুক্ত পাত্র-পাত্রী খোঁজেন, সিভি পাঠান এবং নিয়মিত আপডেট জানান। আপনাকে নিজে কিছু খুঁজতে হয় না।',
                    'We search for you. Our matchmakers look for suitable matches, send you CVs and keep you updated, so you do not have to search yourself.',
                  )}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5b4b9]">
                  {t('যাদের জন্য', 'Best for')}
                </p>
                <p className="mt-1 text-sm leading-6 text-white/90">
                  {t(
                    'ব্যস্ত মানুষ ও যেসব পরিবার ব্যক্তিগত সহায়তা চান',
                    'Busy people and families who want personal help',
                  )}
                </p>
              </div>
            </article>
          </div>

          {/* Self Service Packages */}
          <div className="mt-12 sm:mt-14">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-display text-xl text-[#11165a] sm:text-2xl">
                  {t('সেলফ সার্ভিস প্যাকেজসমূহ', 'Self Service packages')}
                </h3>
                <p className="mt-1 text-sm text-[#646a78]">
                  {t('প্যাকেজের বিস্তারিত দেখতে ফ্রি রেজিস্ট্রেশন করুন।', 'Register free to see package details.')}
                </p>
              </div>
            </div>

            {/* Desktop table */}
            <div className="mt-5 hidden overflow-hidden rounded-2xl border border-[#e3e6f2] md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e3e6f2] bg-[#f4f6fb]">
                    <th scope="col" className="px-6 py-4 font-semibold text-[#52596a]">
                      {t('বৈশিষ্ট্য', 'Feature')}
                    </th>
                    {SELF_SERVICE_PLANS.map((plan) => (
                      <th
                        key={plan.name.en}
                        scope="col"
                        className={`px-6 py-4 text-center font-display text-lg font-semibold ${
                          plan.highlight ? 'bg-[#eef1fa] text-[#1f2687]' : 'text-[#11165a]'
                        }`}
                      >
                        {plan.name[lang]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e6f2] bg-white">
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('মেয়াদ', 'Duration')}
                    </th>
                    {SELF_SERVICE_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.duration[lang]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('দৈনিক প্রস্তাব', 'Proposals per day')}
                    </th>
                    {SELF_SERVICE_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.proposalsPerDay[lang]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('মেসেজ', 'Messages')}
                    </th>
                    {SELF_SERVICE_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.messages[lang]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('প্রোফাইল ভিউ', 'Profile views')}
                    </th>
                    {SELF_SERVICE_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.profileViews[lang]}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {SELF_SERVICE_PLANS.map((plan) => (
                <div
                  key={plan.name.en}
                  className={`rounded-2xl border p-4 ${
                    plan.highlight
                      ? 'border-[#1f2687]/35 bg-[#f4f6fb]'
                      : 'border-[#e3e6f2] bg-white'
                  }`}
                >
                  <h4 className="font-display text-lg font-semibold text-[#11165a]">
                    {plan.name[lang]}
                  </h4>
                  <dl className="mt-3 divide-y divide-[#e3e6f2] text-sm">
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('মেয়াদ', 'Duration')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.duration[lang]}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('দৈনিক প্রস্তাব', 'Proposals per day')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.proposalsPerDay[lang]}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('মেসেজ', 'Messages')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.messages[lang]}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('প্রোফাইল ভিউ', 'Profile views')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.profileViews[lang]}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            <p className="mt-3 text-xs leading-6 text-[#646a78] sm:text-sm">
              {t(
                'কোন তথ্য দেখা যাবে তা প্রত্যেক সদস্যের গোপনীয়তা সেটিংয়ের ওপরও নির্ভর করে।',
                "What you can see also depends on each member's privacy settings.",
              )}
            </p>
          </div>

          {/* Matchmaking Service Packages */}
          <div className="mt-12 sm:mt-14">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-display text-xl text-[#11165a] sm:text-2xl">
                  {t('ম্যাচমেকিং সার্ভিস প্যাকেজসমূহ', 'Matchmaking Service packages')}
                </h3>
                <p className="mt-1 text-sm text-[#646a78]">
                  {t('প্যাকেজের বিস্তারিত দেখতে ফ্রি রেজিস্ট্রেশন করুন।', 'Register free to see package details.')}
                </p>
              </div>
            </div>

            {/* Desktop table */}
            <div className="mt-5 hidden overflow-hidden rounded-2xl border border-[#e3e6f2] md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e3e6f2] bg-[#f4f6fb]">
                    <th scope="col" className="px-6 py-4 font-semibold text-[#52596a]">
                      {t('বৈশিষ্ট্য', 'Feature')}
                    </th>
                    {MATCHMAKING_PLANS.map((plan) => (
                      <th
                        key={plan.name.en}
                        scope="col"
                        className={`px-6 py-4 text-center font-display text-lg font-semibold ${
                          plan.highlight ? 'bg-[#eef1fa] text-[#1f2687]' : 'text-[#11165a]'
                        }`}
                      >
                        {plan.name[lang]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e6f2] bg-white">
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('মেয়াদ', 'Duration')}
                    </th>
                    {MATCHMAKING_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.duration[lang]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('আপনার জন্য ম্যাচমেকার', 'Matchmakers for you')}
                    </th>
                    {MATCHMAKING_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.matchmakers[lang]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium text-[#333b5c]">
                      {t('সপ্তাহে সেবার দিন', 'Service days per week')}
                    </th>
                    {MATCHMAKING_PLANS.map((plan) => (
                      <td
                        key={plan.name.en}
                        className={`px-6 py-4 text-center font-semibold text-[#11165a] ${
                          plan.highlight ? 'bg-[#f8f9fd]' : ''
                        }`}
                      >
                        {plan.serviceDays[lang]}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[#f4f6fb]/60">
                    <td colSpan={4} className="px-6 py-4 text-sm text-[#333b5c]">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1f2687]" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold text-[#11165a]">
                            {t('সব প্যাকেজেই থাকছে:', 'Included in all:')}
                          </strong>{' '}
                          {t(
                            'উপযুক্ত পাত্র-পাত্রীর সিভি পাঠানো হয় এবং নিয়মিত আপডেট দেওয়া হয়',
                            'CVs of suitable matches sent to you, regular updates',
                          )}
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {MATCHMAKING_PLANS.map((plan) => (
                <div
                  key={plan.name.en}
                  className={`rounded-2xl border p-4 ${
                    plan.highlight
                      ? 'border-[#1f2687]/35 bg-[#f4f6fb]'
                      : 'border-[#e3e6f2] bg-white'
                  }`}
                >
                  <h4 className="font-display text-lg font-semibold text-[#11165a]">
                    {plan.name[lang]}
                  </h4>
                  <dl className="mt-3 divide-y divide-[#e3e6f2] text-sm">
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('মেয়াদ', 'Duration')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.duration[lang]}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('আপনার জন্য ম্যাচমেকার', 'Matchmakers for you')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.matchmakers[lang]}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-[#52596a]">{t('সপ্তাহে সেবার দিন', 'Service days per week')}</dt>
                      <dd className="font-semibold text-[#11165a]">{plan.serviceDays[lang]}</dd>
                    </div>
                  </dl>
                </div>
              ))}
              <div className="rounded-xl border border-[#e3e6f2] bg-[#f4f6fb] p-3.5 text-xs leading-6 text-[#333b5c]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1f2687]" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-[#11165a]">
                      {t('সব প্যাকেজেই থাকছে:', 'Included in all:')}
                    </strong>{' '}
                    {t(
                      'উপযুক্ত পাত্র-পাত্রীর সিভি পাঠানো হয় এবং নিয়মিত আপডেট দেওয়া হয়',
                      'CVs of suitable matches sent to you, regular updates',
                    )}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-6 text-[#646a78] sm:text-sm">
              {t(
                'ম্যাচমেকিং সার্ভিসের সব প্যাকেজের মেয়াদ ১ বছর। এরপর সেবা চালু রাখতে নবায়ন করতে হবে।',
                'Every matchmaking package runs for 1 year. To continue after that, the service must be renewed.',
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 5. How it works */}
      <section
        id="how-it-works"
        className={`mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20 ${sectionScrollMargin}`}
        aria-labelledby="about-how-title"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
            {t('কীভাবে কাজ করে', 'How it works')}
          </p>
          <h2
            id="about-how-title"
            className={`mt-3 font-display text-2xl leading-snug text-[#11165a] sm:text-4xl ${
              lang === 'en' ? 'tracking-tight' : ''
            }`}
          >
            {t('চারটি সহজ ধাপে শুরু করুন', 'Simple steps for each service')}
          </h2>
        </div>

        <div className="mt-8 grid gap-5 lg:mt-10 lg:grid-cols-2 lg:gap-6">
          <div className="rounded-2xl border border-[#e3e6f2] bg-white p-5 sm:p-8">
            <div className="flex items-center gap-3 border-b border-[#e3e6f2] pb-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef1fa] text-[#1f2687]">
                <Search className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="font-display text-xl text-[#11165a]">
                {t('সেলফ সার্ভিস', 'Self Service')}
              </h3>
            </div>
            <ol className="mt-5 space-y-4">
              {HOW_IT_WORKS_SELF.map((step, index) => (
                <li key={step.en} className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1f2687] text-xs font-bold text-white">
                    {lang === 'bn' ? ['১', '২', '৩', '৪'][index] : index + 1}
                  </span>
                  <p className="pt-0.5 text-sm leading-6 text-[#454d63] sm:text-[15px]">
                    {step[lang]}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-[#e3e6f2] bg-white p-5 sm:p-8">
            <div className="flex items-center gap-3 border-b border-[#e3e6f2] pb-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-[#d91b2b]">
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="font-display text-xl text-[#11165a]">
                {t('ম্যাচমেকিং সার্ভিস', 'Matchmaking Service')}
              </h3>
            </div>
            <ol className="mt-5 space-y-4">
              {HOW_IT_WORKS_MATCHMAKING.map((step, index) => (
                <li key={step.en} className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d91b2b] text-xs font-bold text-white">
                    {lang === 'bn' ? ['১', '২', '৩', '৪'][index] : index + 1}
                  </span>
                  <p className="pt-0.5 text-sm leading-6 text-[#454d63] sm:text-[15px]">
                    {step[lang]}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 6. Leadership */}
      <section
        id="leadership"
        className={`border-y border-[#e3e6f2] bg-white ${sectionScrollMargin}`}
        aria-labelledby="about-people-title"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
                {t('মানুষ ও নেতৃত্ব', 'People & leadership')}
              </p>
              <h2
                id="about-people-title"
                className={`mt-3 font-display text-2xl text-[#11165a] sm:text-4xl ${
                  lang === 'en' ? 'tracking-tight' : ''
                }`}
              >
                {t('যাঁরা কাজটি পরিচালনা করেন', 'The people guiding the work')}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#626878]">
              {t(
                'কোম্পানির নেতৃত্ব ও শাখা ব্যবস্থাপনা ঢাকার উভয় অফিসের সেবা পরিচালনা করে।',
                'Company leadership and branch management support the service across both Dhaka offices.',
              )}
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:mt-10 lg:grid-cols-3">
            {LEADERSHIP.map((person) => (
              <article
                key={person.name}
                className="flex flex-col rounded-2xl border border-[#e3e6f2] bg-[#f4f6fb] p-5 sm:p-7"
                data-testid={`card-leadership-${person.mark.toLowerCase()}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#11165a] font-display text-sm text-[#f5e9dc]">
                    {person.mark}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#b51e2b]">
                    {t('নেতৃত্ব', 'Leadership')}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-xl text-[#11165a] sm:text-2xl">
                  {person.name}
                </h3>
                <p className="mt-1 text-xs font-bold text-[#545b6d]">{person.role[lang]}</p>
                <p className="mt-3 text-sm leading-6 text-[#646a78]">{person.detail[lang]}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Team */}
      <TeamSection />

      {/* 8. Branches */}
      <section
        id="branches"
        className={`mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20 ${sectionScrollMargin}`}
        aria-labelledby="about-offices-title"
      >
        <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
              {t('আমাদের অফিস', 'Visit our offices')}
            </p>
            <h2
              id="about-offices-title"
              className={`mt-3 font-display text-2xl leading-snug text-[#11165a] sm:text-4xl ${
                lang === 'en' ? 'tracking-tight' : ''
              }`}
            >
              {t('ঢাকায় দুটি শাখা।', 'Two Dhaka branches.')}
              <span className="block text-[#7e8490]">
                {t('একই লক্ষ্য ও অঙ্গীকার।', 'One shared purpose.')}
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-[#666d7c]">
              {t(
                'উত্তরা আমাদের প্রধান কার্যালয়। প্রতিটি শাখায় একজন নির্ধারিত ব্যবস্থাপক রয়েছেন।',
                'Uttara is the head office. Each branch has a dedicated manager.',
              )}
            </p>
          </div>

          <div className="space-y-4">
            {BRANCHES.map((branch) => (
              <article
                key={branch.key}
                className="grid gap-4 rounded-2xl border border-[#e3e6f2] bg-white p-5 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:gap-5 sm:p-7"
                data-testid={`card-branch-${branch.key}`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d8c5c2] font-mono text-xs font-semibold text-[#b51e2b]">
                  {branch.marker}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <h3 className="font-display text-xl text-[#11165a] sm:text-2xl">
                      {branch.name[lang]}
                    </h3>
                    <span className="rounded-full bg-[#f0e4e1] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#9c2630]">
                      {branch.label[lang]}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#626878]">
                    {t('শাখা ব্যবস্থাপক:', 'Branch manager:')} {branch.manager}
                  </p>
                  <address className="mt-3 not-italic text-sm leading-6 text-[#646a78] break-words">
                    {branch.address[lang]}
                  </address>
                </div>
                <MapPin className="hidden h-5 w-5 shrink-0 text-[#b51e2b] sm:block" aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Terms & Conditions */}
      <section
        id="terms"
        className={`border-y border-[#e3e6f2] bg-white ${sectionScrollMargin}`}
        aria-labelledby="about-terms-title"
        data-testid="section-about-terms"
      >
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-16 lg:py-20">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4f6fb] text-[#1f2687] ring-1 ring-[#e3e6f2]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
                {t('শর্তাবলি', 'Terms')}
              </p>
              <h2
                id="about-terms-title"
                className="mt-1 font-display text-2xl leading-snug text-[#11165a] sm:text-3xl"
              >
                {t('ShadiKabbo.com – শর্তাবলি', 'ShadiKabbo.com – Terms & Conditions')}
              </h2>
            </div>
          </div>

          <ol className="mt-8 space-y-3 sm:space-y-4">
            {TERMS_LIST.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3.5 rounded-xl border border-[#e3e6f2] bg-[#f4f6fb] px-4 py-3.5 sm:px-5 sm:py-4"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#11165a] ring-1 ring-[#d7dcea]">
                  {lang === 'bn' ? ['১', '২', '৩', '৪', '৫', '৬', '৭'][idx] : idx + 1}
                </span>
                <p className="pt-0.5 text-sm leading-6 text-[#333b5c] sm:text-[15px] sm:leading-7">
                  {item[lang]}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 9. Closing CTA */}
      <section className="bg-[#11165a] text-[#ffffff]" aria-labelledby="about-worldwide-title">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ed969b]">
                {t('ঢাকা থেকে বিশ্বজুড়ে পরিবারগুলোর জন্য', 'From Dhaka, for families worldwide')}
              </p>
              <h2
                id="about-worldwide-title"
                className="mt-3 max-w-2xl font-display text-2xl leading-snug text-[#ffffff] sm:text-4xl"
              >
                {t('শুরু করুন আজই।', 'A local foundation with an international reach.')}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75">
                {t(
                  'ঢাকায় দুটি শাখা, অস্ট্রেলিয়া ও স্পেনে প্রতিনিধি এবং বিশ্বজুড়ে পরিবারগুলোর জন্য আমাদের সেবা চালু রয়েছে। প্যাকেজের বিস্তারিত দেখতে ফ্রি রেজিস্ট্রেশন করুন।',
                  'Shadikabbo has two branches in Dhaka, representatives in Australia and Spain, and serves families worldwide. Register free to see package details.',
                )}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  data-testid="button-about-register"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#D91B2B] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#b91422] cursor-pointer"
                >
                  <span>{t('ফ্রি রেজিস্ট্রেশন করুন', 'Register free')}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <Scale className="h-5 w-5 shrink-0 text-[#e87981]" aria-hidden="true" />
              <p className="max-w-xs text-xs leading-5 text-white/70">
                {t(
                  'ব্যক্তি ও পরিবারের জন্য গুরুত্ব ও সম্মানের ওপর ভিত্তি করে গড়ে ওঠা একটি সেবা।',
                  'A service built around serious, respectful matchmaking for individuals and families.',
                )}
              </p>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#e87981]" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
