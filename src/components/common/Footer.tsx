import React from 'react';
import { BrandLogo } from './BrandLogo';
import { ShieldCheck, PhoneCall, Mail, MapPin, Heart, Lock, CheckCircle2, Globe2 } from 'lucide-react';
import { SiteSettings } from '../../types';
import { useHomeLang } from '../home-v2/HomeLang';

const HELPLINE = '+880 1932-544011';
const SUPPORT_EMAIL = 'care@eshadikabbo.com';
const OFFICE_ADDRESSES = [
  'Dhanmondi Branch: 2nd Floor, Mohammadia Super Market, Dhanmondi-27, 4 Sobhanbag Rd, Dhaka 1209, Bangladesh',
  'Uttara Branch: House 15, Sonargaon Janapath, 3rd Floor, Apartment 3/A, Sector-12, Uttara, Dhaka 1230, Bangladesh',
].join('\n');

interface FooterProps {
  onNavigate: (tab: string) => void;
  onOpenRegister: () => void;
  onOpenTerms?: () => void;
  siteSettings?: SiteSettings;
  showMembershipLink?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenRegister, onOpenTerms, siteSettings, showMembershipLink = true }) => {
  const { lang } = useHomeLang();
  const tx = (en: string, bn: string) => (lang === 'bn' ? bn : en);
  const savedOfficeAddress = siteSettings?.officeAddress?.trim() || '';
  const savedHelpline = siteSettings?.helplinePhone1?.trim() || '';
  const savedSupportEmail = siteSettings?.supportEmail?.trim() || '';
  const normalizedOfficeAddress = savedOfficeAddress.replace(/\s+(UTTARA OFFICE:)/i, '\n$1');
  const officeAddress = savedOfficeAddress && !savedOfficeAddress.includes('Concord Tower')
    ? normalizedOfficeAddress
    : OFFICE_ADDRESSES;
  const helpline = savedHelpline && savedHelpline !== '+880 1711-009988' ? savedHelpline : HELPLINE;
  const supportEmail = savedSupportEmail
    && !['support@shadikabbo.com', 'eshadikabbo@gmail.com'].includes(savedSupportEmail.toLowerCase())
    ? savedSupportEmail
    : SUPPORT_EMAIL;
  const secondaryHelpline = helpline === HELPLINE ? '' : siteSettings?.helplinePhone2;

  return (
    <footer className="bg-[#F7F9FD] text-slate-600 pt-16 pb-12 border-t border-[#E3E7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Trust Pillars Banner */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 pb-12 border-b border-[#E3E7F2]">
          <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#E3E7F2]">
            <div className="w-10 h-10 rounded-xl bg-[#EEF1FA] text-[#1F2687] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#11165A]">{tx('100% Verified Profiles', '১০০% যাচাইকৃত প্রোফাইল')}</h4>
              <p className="text-xs text-slate-500">{tx('National ID & education verified', 'NID ও শিক্ষাগত তথ্য যাচাইকৃত')}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#E3E7F2]">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#D91B2B] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#11165A]">{tx('Total Privacy Control', 'সম্পূর্ণ গোপনীয়তা সুরক্ষা')}</h4>
              <p className="text-xs text-slate-500">{tx('Photos & numbers on consent', 'সম্মতিতে ছবি ও নম্বর দেখায়')}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#E3E7F2]">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#D91B2B] flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#11165A]">{tx('Dedicated Matchmakers', 'অভিজ্ঞ ম্যাচমেকার')}</h4>
              <p className="text-xs text-slate-500">{tx('Human advisors guide families', 'পরিবারকে সরাসরি সহায়তা')}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#E3E7F2]">
            <div className="w-10 h-10 rounded-xl bg-[#EEF1FA] text-[#1F2687] flex items-center justify-center shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#11165A]">{tx('Global Bengali Diaspora', 'দেশ ও প্রবাসের বাঙালি')}</h4>
              <p className="text-xs text-slate-500">{tx('Bangladesh, USA, UK, Canada, AUS', 'বাংলাদেশ, যুক্তরাষ্ট্র, যুক্তরাজ্য, কানাডা, অস্ট্রেলিয়া')}</p>
            </div>
          </div>
        </div>

        {/* Main Footer Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 py-12">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo size="lg" inverted={false} onClick={() => onNavigate('home')} />
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              {tx(
                'Shadikabbo.com is a premier matrimonial media platform dedicated to uniting educated, dignified, and family-oriented individuals across Bangladesh and around the world.',
                'Shadikabbo.com বাংলাদেশ ও বিশ্বজুড়ে শিক্ষিত, সম্মানজনক এবং পরিবারকেন্দ্রিক মানুষদের জন্য একটি নির্ভরযোগ্য ম্যাট্রিমোনিয়াল মিডিয়া প্ল্যাটফর্ম।',
              )}
            </p>
            <div className="pt-2 space-y-2 text-xs text-slate-600">
              {/* Business details are shown on separate lines for merchant verification. */}
              {officeAddress.split('\n').filter(Boolean).map((line) => (
                <p key={line} className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#D91B2B] shrink-0 mt-0.5" />
                  {line}
                </p>
              ))}
              <p className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#D91B2B]" />
                <a
                  href={`tel:${helpline.replace(/[^\d+]/g, '')}`}
                  className="hover:text-[#1F2687] font-medium"
                >
                  {helpline}
                </a>
                {secondaryHelpline ? ` | ${secondaryHelpline}` : ''}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#D91B2B]" />
                <a href={`mailto:${supportEmail}`} className="hover:text-[#1F2687] font-medium">
                  {supportEmail}
                </a>
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#11165A] mb-4">
              {tx('Explore & Match', 'খুঁজুন ও দেখুন')}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li>
                <button onClick={() => onNavigate('profiles')} className="hover:text-[#D91B2B] transition-colors cursor-pointer">
                  {tx('Browse All Biodatas', 'সব বায়োডাটা দেখুন')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('profiles')} className="hover:text-[#D91B2B] transition-colors cursor-pointer">
                  {tx('Doctor & Engineer Profiles', 'ডাক্তার ও ইঞ্জিনিয়ার প্রোফাইল')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('profiles')} className="hover:text-[#D91B2B] transition-colors cursor-pointer">
                  {tx('BCS Cadre & Govt Officers', 'বিসিএস ও সরকারি কর্মকর্তা')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('review')} className="hover:text-[#D91B2B] transition-colors cursor-pointer">
                  {tx('Timeline Reviews & Video Reels', 'রিভিউ ও ভিডিও গল্প')}
                </button>
              </li>
              {showMembershipLink && (
                <li>
                  <button onClick={() => onNavigate('membership')} className="hover:text-[#D91B2B] transition-colors cursor-pointer">
                    {tx('Pricing & Membership', 'প্যাকেজ ও মেম্বারশিপ')}
                  </button>
                </li>
              )}
              <li>
                <button onClick={() => onNavigate('stories')} className="hover:text-[#D91B2B] transition-colors cursor-pointer">
                  {tx('Happy Matrimonial Stories', 'সফল বিয়ের গল্প')}
                </button>
              </li>
            </ul>
          </div>

          {/* By Location / NRI Desks */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#11165A] mb-4">
              {tx('Country Desks', 'দেশভিত্তিক ডেস্ক')}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li>
                <span className="hover:text-[#D91B2B] cursor-pointer transition-colors">
                  {tx('Dhaka & All Districts', 'ঢাকা ও সব জেলা')}
                </span>
              </li>
              <li>
                <span className="hover:text-[#D91B2B] cursor-pointer transition-colors">
                  {tx('USA Bengali Matrimony', 'যুক্তরাষ্ট্র বাঙালি ম্যাট্রিমনি')}
                </span>
              </li>
              <li>
                <span className="hover:text-[#D91B2B] cursor-pointer transition-colors">
                  {tx('UK British-Bangladeshi', 'যুক্তরাজ্য ব্রিটিশ-বাংলাদেশি')}
                </span>
              </li>
              <li>
                <span className="hover:text-[#D91B2B] cursor-pointer transition-colors">
                  {tx('Canada PR & Citizens', 'কানাডা পিআর ও নাগরিক')}
                </span>
              </li>
              <li>
                <span className="hover:text-[#D91B2B] cursor-pointer transition-colors">
                  {tx('Australia Matrimony', 'অস্ট্রেলিয়া ম্যাট্রিমনি')}
                </span>
              </li>
              <li>
                <span className="hover:text-[#D91B2B] cursor-pointer transition-colors">
                  {tx('Middle East & Gulf Expats', 'মধ্যপ্রাচ্য ও প্রবাসী')}
                </span>
              </li>
            </ul>
          </div>

          {/* Trust & Safe Search */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#11165A] mb-4">
              {tx('Trust & Security', 'বিশ্বাস ও নিরাপত্তা')}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1F2687]" />
                <span>{tx('NID Verification System', 'NID যাচাই ব্যবস্থা')}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1F2687]" />
                <span>{tx('Anti-Harassment Shield', 'হয়রানি-বিরোধী সুরক্ষা')}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1F2687]" />
                <span>{tx('Parent-Controlled Biodatas', 'অভিভাবক-নিয়ন্ত্রিত বায়োডাটা')}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1F2687]" />
                <span>{tx('Confidential Executive Desk', 'গোপনীয় এক্সিকিউটিভ ডেস্ক')}</span>
              </li>
            </ul>
            <div className="mt-5 p-3.5 rounded-xl bg-white border border-[#E3E7F2]">
              <p className="text-[11px] text-[#11165A] font-semibold mb-2">
                {tx('Ready to find your life partner?', 'জীবনসঙ্গী খুঁজতে প্রস্তুত?')}
              </p>
              <button
                onClick={onOpenRegister}
                className="w-full bg-[#D91B2B] hover:bg-[#b51422] text-white py-2 rounded-lg text-xs font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer"
              >
                {tx('Create Biodata Now', 'এখনই বায়োডাটা খুলুন')}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 border-t border-[#E3E7F2] flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>
            © {new Date().getFullYear()} Shadikabbo.com.{' '}
            {tx('All Rights Reserved. Designed for Dignified Bengali Matrimony.', 'সর্বস্বত্ব সংরক্ষিত। সম্মানজনক বাঙালি বিয়ের জন্য নির্মিত।')}
          </p>
          <div className="flex items-center gap-6">
            <span className="hover:text-[#1F2687] cursor-pointer">{tx('Privacy Policy', 'গোপনীয়তা নীতি')}</span>
            <button
              type="button"
              onClick={() => (onOpenTerms ? onOpenTerms() : onNavigate('about'))}
              data-testid="button-footer-terms"
              className="hover:text-[#1F2687] transition-colors cursor-pointer"
            >
              {tx('Terms of Service', 'শর্তাবলি')}
            </button>
            <span className="hover:text-[#1F2687] cursor-pointer">{tx('Security Guidelines', 'নিরাপত্তা নির্দেশিকা')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
