import React, { useEffect, useRef, useState } from 'react';
import { UserRole, UserAccount } from '../../types';
import { BrandLogo } from './BrandLogo';
import { publicRouteForTab } from '../../utils/appRoutes';
import { SiteLanguageToggle } from './SiteLanguageToggle';
import { useHomeLang } from '../home-v2/HomeLang';
import {
  Home,
  HeartHandshake,
  BookOpen,
  LayoutDashboard,
  User,
  Heart,
  Search,
  Crown,
  Shield,
  LogOut,
  ChevronDown,
  Sparkles,
  Inbox,
  UserCheck,
  MessageSquareHeart,
  Info,
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  currentUser: UserAccount | null;
  activeTab: string;
  isRegisterOpen?: boolean;
  onNavigate?: (tab: string) => void;
  onTabChange?: (tab: string) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onLoginIntent?: () => void;
  onRegisterIntent?: () => void;
  profileSearchQuery?: string;
  onProfileSearchSubmit?: (query: string) => void;
  onLogout: () => void;
  receivedProposalsCount?: number;
  /** 'home-v2' gives the top bar the maroon and gold homepage style. The logo is never changed. */
  variant?: 'default' | 'home-v2' | 'profile-v2';
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  currentUser,
  activeTab,
  isRegisterOpen = false,
  onNavigate,
  onTabChange,
  onOpenLogin,
  onOpenRegister,
  onLoginIntent,
  onRegisterIntent,
  profileSearchQuery = '',
  onProfileSearchSubmit,
  onLogout,
  receivedProposalsCount = 0,
  variant = 'default',
}) => {
  const isProfileV2 = variant === 'profile-v2';
  const isBrandV2 = true;
  const { lang } = useHomeLang();
  const isBn = lang === 'bn';
  const tx = (en: string, bn: string) => (isBn ? bn : en);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [manualSearchDraft, setManualSearchDraft] = useState(profileSearchQuery);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setManualSearchDraft(profileSearchQuery), [profileSearchQuery]);
  useEffect(() => {
    if (mobileSearchOpen) mobileSearchInputRef.current?.focus();
  }, [mobileSearchOpen]);

  const handleNavClick = (tab: string) => {
    if (onNavigate) {
      onNavigate(tab);
    } else if (onTabChange) {
      onTabChange(tab);
    }
    setProfileDropdownOpen(false);
  };
  const handlePublicLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, tab: string) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    handleNavClick(tab);
  };
  const handleActionLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, action: () => void) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    action();
  };
  const publicNavLink = (tab: string, label: string) => (
    <a
      key={tab}
      href={publicRouteForTab(tab)}
      onClick={(event) => handlePublicLinkClick(event, tab)}
      aria-current={isTabActive(tab) ? 'page' : undefined}
      data-testid={`link-nav-${tab}`}
      className={`group relative px-2 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
        isTabActive(tab) ? theme.navActive : theme.navDefault
      }`}
    >
      {label}
      {!isTabActive(tab) && (
        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-[#D91B2B] group-hover:w-1/2 transition-all duration-300 rounded-full" />
      )}
    </a>
  );

  // High Quality Luxury White-Themed Navigation Bar
  const getTheme = () => {
    if (isBrandV2) {
      return {
        isDark: false,
        headerClass: 'bg-transparent',
        innerClass: isProfileV2
          ? 'bg-white/95 border-b border-[#E3E7F2] shadow-sm text-[#11165A]'
          : 'bg-white/95 border border-[#E3E7F2] shadow-[0_8px_24px_-12px_rgba(17,22,90,0.16)] text-[#11165A]',
        ambientGlow: null,
        bottomBorder: null,
        navDefault:
          'text-[#333B5C] hover:text-[#1F2687] hover:bg-[#F4F6FB] transition-all font-medium text-[13px] rounded-full',
        navActive:
          'text-[#1F2687] bg-[#EEF1FA] font-semibold border border-[#C7CEE8] shadow-none text-[13px] rounded-full',
        loginButton:
          'text-[#11165A] hover:text-[#1F2687] hover:bg-[#F4F6FB] bg-white border border-[#D7DCEA] shadow-none font-semibold text-xs transition-all rounded-full',
        userMenuButton:
          'bg-[#F4F6FB] hover:bg-[#EEF1FA] border border-[#D7DCEA] text-[#11165A] shadow-none rounded-full',
        dropdown:
          'bg-white border border-[#E3E7F2] text-[#11165A] shadow-xl',
        dropdownDivider: 'border-[#EEF1FA]',
        dropdownItem:
          'text-[#333B5C] hover:text-[#1F2687] hover:bg-[#F4F6FB]',
        mobileDrawer:
          'bg-white text-[#11165A] border-t border-[#E3E7F2] shadow-2xl',
        mobileItemDefault: 'text-[#333B5C] hover:bg-[#F4F6FB]',
        mobileItemActive:
          'bg-[#EEF1FA] text-[#1F2687] font-semibold border border-[#C7CEE8]',
        mobileDivider: 'border-[#E3E7F2]',
        mobileToggle:
          'text-[#1F2687] hover:bg-[#F4F6FB] border border-[#D7DCEA]',
      };
    }
    return {
      isDark: false,
      headerClass: 'bg-transparent',
      innerClass: 'bg-white border border-[#1f2687]/15 shadow-[0_5px_18px_rgba(10,17,52,0.14)] text-slate-800',
      ambientGlow: null,
      bottomBorder: null,
      navDefault:
        'text-slate-600 hover:text-[#D91B2B] hover:bg-slate-50/90 transition-all font-medium text-[13px] rounded-full',
      navActive:
        'text-[#D91B2B] bg-rose-50/90 font-semibold border border-rose-200/70 shadow-2xs text-[13px] rounded-full',
      loginButton:
        'text-slate-700 hover:text-[#D91B2B] hover:bg-slate-50 hover:border-slate-300 bg-white border border-slate-200/90 shadow-2xs font-semibold text-xs transition-all rounded-full',
      userMenuButton:
        'bg-slate-50/90 hover:bg-slate-100 border border-slate-200/90 text-slate-800 shadow-2xs rounded-full',
      dropdown:
        'bg-white border border-slate-200 text-slate-800 shadow-xl',
      dropdownDivider: 'border-slate-100',
      dropdownItem:
        'text-slate-700 hover:text-[#D91B2B] hover:bg-slate-50',
      mobileDrawer:
        'bg-white text-slate-800 border-t border-slate-100 shadow-2xl',
      mobileItemDefault: 'text-slate-700 hover:bg-slate-50',
      mobileItemActive:
        'bg-rose-50 text-[#D91B2B] font-semibold border border-rose-200/60',
      mobileDivider: 'border-slate-100',
      mobileToggle:
        'text-slate-700 hover:bg-slate-100 border border-slate-200',
    };
  };

  const theme = getTheme();
  const submitManualSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onProfileSearchSubmit?.(manualSearchDraft.trim());
    setMobileSearchOpen(false);
    setProfileDropdownOpen(false);
  };

  // Helper to determine whether a tab or group of tabs is active
  const isTabActive = (tabId: string) => {
    if (tabId === 'dashboard') {
      return (
        activeTab === 'dashboard' ||
        activeTab === 'account' ||
        activeTab === 'user-dashboard' ||
        activeTab === 'user-proposals' ||
        activeTab === 'user-edit-profile'
      );
    }
    if (tabId === 'profiles') {
      return activeTab === 'profiles' || activeTab === 'profile';
    }
    if (tabId === 'review') {
      return activeTab === 'review' || activeTab === 'services';
    }
    if (tabId === 'admin') {
      return (
        activeTab === 'admin' ||
        activeTab === 'admin-dashboard' ||
        activeTab === 'admin-users' ||
        activeTab === 'admin-my-assign' ||
        activeTab === 'admin-account'
      );
    }
    if (tabId === 'super_admin') {
      return (
        activeTab === 'super_admin' ||
        activeTab === 'superadmin' ||
        activeTab === 'superadmin-dashboard' ||
        activeTab === 'superadmin-users' ||
        activeTab === 'superadmin-admins'
      );
    }
    return activeTab === tabId;
  };

  // Mobile native app bottom navigation items - streamlined
  const getMobileNavItems = () => {
    if (currentRole === 'guest') {
      return [
        { id: 'home', label: tx('Home', 'হোম'), Icon: Home },
        { id: 'profiles', label: tx('Profile', 'প্রোফাইল'), Icon: Search },
        { id: 'review', label: tx('Review', 'রিভিউ'), Icon: MessageSquareHeart },
        { id: 'about', label: tx('About', 'আমাদের কথা'), Icon: Info },
        { id: 'stories', label: tx('Stories', 'গল্প'), Icon: BookOpen },
      ];
    }
    if (currentRole === 'user') {
      return [
        { id: 'home', label: tx('Home', 'হোম'), Icon: Home },
        { id: 'profiles', label: tx('Profile', 'প্রোফাইল'), Icon: Search },
        { id: 'review', label: tx('Review', 'রিভিউ'), Icon: MessageSquareHeart },
        { id: 'about', label: tx('About', 'আমাদের কথা'), Icon: Info },
        {
          id: 'dashboard',
          label: tx('My Account', 'অ্যাকাউন্ট'),
          Icon: User,
          badge: receivedProposalsCount > 0 ? receivedProposalsCount : undefined,
        },
      ];
    }
    if (currentRole === 'admin') {
      return [
        { id: 'home', label: tx('Home', 'হোম'), Icon: Home },
        { id: 'profiles', label: tx('Profile', 'প্রোফাইল'), Icon: Search },
        { id: 'review', label: tx('Review', 'রিভিউ'), Icon: MessageSquareHeart },
        { id: 'about', label: tx('About', 'আমাদের কথা'), Icon: Info },
        { id: 'admin', label: tx('Admin Desk', 'অ্যাডমিন'), Icon: Shield },
      ];
    }
    // Superadmin
    return [
      { id: 'home', label: tx('Home', 'হোম'), Icon: Home },
      { id: 'profiles', label: tx('Profile', 'প্রোফাইল'), Icon: Search },
      { id: 'review', label: tx('Review', 'রিভিউ'), Icon: MessageSquareHeart },
      { id: 'about', label: tx('About', 'আমাদের কথা'), Icon: Info },
      { id: 'super_admin', label: tx('Super Console', 'কনসোল'), Icon: Shield },
    ];
  };

  return (
    <>
      <header
        id="main-header"
        className={`hv2-nav site-pill-nav ${isProfileV2 ? 'profile-v2-nav ' : ''}relative z-40 w-full px-2 sm:px-4 lg:px-6 pointer-events-none`}
      >
        {/* Rounded container on both sides with subtle bottom shadow and smart design elements */}
        <div
           className={`pointer-events-auto max-w-7xl mx-auto rounded-xl ${theme.innerClass} pl-2 pr-2 sm:px-4 lg:px-6 relative z-10`}
        >

          <div className="flex items-center justify-between gap-2.5 h-12 sm:h-[52px] lg:h-14">
            {/* Brand Logo - Pushed tightly to the far left corner */}
            <div className="flex items-center shrink-0 -ml-0.5 sm:ml-0">
              <a
                href="/"
                onClick={(event) => handlePublicLinkClick(event, 'home')}
                className={`flex items-center gap-3 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1f2687] ${isBrandV2 ? 'hv2-brand-link' : ''}`}
                title="Shadikabbo.com - Home"
                aria-label="Shadikabbo.com — Home"
              >
                {/* Desktop view */}
                <div className={`hidden sm:block ${isBrandV2 ? 'hv2-brand-plate' : ''}`}>
                  <BrandLogo size={isBrandV2 ? 'xs' : 'sm'} variant="horizontal" inverted={false} priority />
                </div>
                {/* Mobile view: Compact & placed snugly in the corner */}
                <div className={`block sm:hidden ${isBrandV2 ? 'hv2-brand-plate' : ''}`}>
                  <BrandLogo size="xs" variant="horizontal" inverted={false} priority />
                </div>
              </a>
            </div>

          {!isBrandV2 && <div className="hidden lg:flex xl:hidden shrink-0">
            <button
              type="button"
              aria-label={mobileSearchOpen ? 'Close profile search' : 'Open profile search'}
              aria-expanded={mobileSearchOpen}
              onClick={() => setMobileSearchOpen((open) => !open)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-slate-600 transition-colors ${mobileSearchOpen ? 'border-[#1f2687] bg-blue-50 text-[#1f2687]' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}
            >
              <Search className="w-4 h-4" />
            </button>
          </div>}

          {/* Full-width manual search on desktop */}
          <form
            role="search"
            onSubmit={submitManualSearch}
            className={isBrandV2 ? 'hidden' : 'hidden xl:flex relative min-w-[120px] max-w-[360px] flex-[1_1_220px] items-center'}
          >
            <Search aria-hidden="true" className="absolute left-3.5 w-4 h-4 text-slate-400" />
            <input
              type="search"
              aria-label="Search profiles by name, biodata ID, profession, education, or city"
              value={manualSearchDraft}
              onChange={(event) => setManualSearchDraft(event.target.value)}
              placeholder="Search profiles by name, ID, city…"
              className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-16 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/10"
            />
            <button
              type="submit"
              className="absolute right-1.5 inline-flex h-7 items-center gap-1 rounded-lg bg-[#1f2687] px-2.5 text-[10px] font-semibold text-white transition-colors hover:bg-[#0f1744]"
            >
              <Search aria-hidden="true" className="w-3 h-3" />
              Search
            </button>
          </form>

          {/* Desktop Navigation Links - Dynamically themed */}
          <nav aria-label="Main navigation" className="hidden lg:flex flex-1 items-center justify-center gap-0.5 whitespace-nowrap xl:gap-1.5">
            {currentRole === 'guest' && (
              <>
                {publicNavLink('home', tx('Home', 'হোম'))}
                {publicNavLink('profiles', tx('Profile', 'প্রোফাইল'))}
                {publicNavLink('review', tx('Review', 'রিভিউ'))}
                {publicNavLink('stories', tx('Success Stories', 'সফল গল্প'))}
                {publicNavLink('about', tx('About', 'আমাদের সম্পর্কে'))}
              </>
            )}

            {currentRole === 'user' && (
              <>
                <button
                  onClick={() => handleNavClick('home')}
                  className={`group relative px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150 active:scale-[0.96] cursor-pointer ${
                    isTabActive('home') ? theme.navActive : theme.navDefault
                  }`}
                >
                  {tx('Home', 'হোম')}
                  {!isTabActive('home') && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-[#D91B2B] group-hover:w-1/2 transition-all duration-300 rounded-full" />
                  )}
                </button>
                <button
                  onClick={() => handleNavClick('profiles')}
                  className={`group relative px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150 active:scale-[0.96] cursor-pointer ${
                    isTabActive('profiles') ? theme.navActive : theme.navDefault
                  }`}
                >
                  {tx('Profile', 'প্রোফাইল')}
                  {!isTabActive('profiles') && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-[#D91B2B] group-hover:w-1/2 transition-all duration-300 rounded-full" />
                  )}
                </button>
                <button
                  onClick={() => handleNavClick('review')}
                  className={`group relative px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150 active:scale-[0.96] cursor-pointer ${
                    isTabActive('review') ? theme.navActive : theme.navDefault
                  }`}
                >
                  {tx('Review', 'রিভিউ')}
                  {!isTabActive('review') && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-[#D91B2B] group-hover:w-1/2 transition-all duration-300 rounded-full" />
                  )}
                </button>
                {publicNavLink('about', tx('About', 'আমাদের সম্পর্কে'))}
                <button
                  onClick={() => handleNavClick('dashboard')}
                  className={`group relative px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150 active:scale-[0.96] flex items-center gap-1.5 cursor-pointer ${
                    isTabActive('dashboard') ? theme.navActive : theme.navDefault
                  }`}
                >
                  <span>{tx('My Account', 'আমার অ্যাকাউন্ট')}</span>
                  {receivedProposalsCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-black rounded-full bg-[#D91B2B] text-white shadow-2xs">
                      {receivedProposalsCount}
                    </span>
                  )}
                </button>
              </>
            )}

            {currentRole === 'admin' && (
              <>
                <button
                  onClick={() => handleNavClick('home')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('home') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Home
                </button>
                <button
                  onClick={() => handleNavClick('profiles')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('profiles') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Profile
                </button>
                <button
                  onClick={() => handleNavClick('review')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('review') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Review
                </button>
                {publicNavLink('about', 'About')}
                <button
                  onClick={() => handleNavClick('admin')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('admin') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Admin Desk
                </button>
              </>
            )}

            {(currentRole === 'superadmin' || currentRole === 'super_admin') && (
              <>
                <button
                  onClick={() => handleNavClick('home')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('home') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Home
                </button>
                <button
                  onClick={() => handleNavClick('profiles')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('profiles') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Profile
                </button>
                <button
                  onClick={() => handleNavClick('review')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('review') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Review
                </button>
                {publicNavLink('about', 'About')}
                <button
                  onClick={() => handleNavClick('super_admin')}
                  className={`group relative px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isTabActive('super_admin') ? theme.navActive : theme.navDefault
                  }`}
                >
                  Super Console
                </button>
              </>
            )}
          </nav>

          {/* Desktop Right CTA / User Area */}
          <div className="hidden lg:flex items-center gap-2">
            <SiteLanguageToggle variant="navbar" />
            {isBrandV2 && (
              <>
                <button
                  type="button"
                  aria-label={mobileSearchOpen ? tx('Close profile search', 'সার্চ বন্ধ করুন') : tx('Open profile search', 'প্রোফাইল খুঁজুন')}
                  aria-expanded={mobileSearchOpen}
                  onClick={() => setMobileSearchOpen((open) => !open)}
                  className="hv2-search-trigger inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-150 active:scale-[0.94] cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </>
            )}
            {currentRole === 'guest' ? (
              <>
                <a
                  href="/login"
                  onClick={(event) => handleActionLinkClick(event, onOpenLogin)}
                  onPointerEnter={onLoginIntent}
                  onFocus={onLoginIntent}
              className={`inline-flex items-center h-10 px-4 text-xs font-semibold transition-all duration-150 active:scale-[0.96] ${theme.loginButton} ${isBrandV2 ? 'hv2-login-link shrink-0 whitespace-nowrap' : ''}`}
                >
                  {tx('Log In', 'লগ ইন')}
                </a>
                <a
                  href="/register"
                  onClick={(event) => handleActionLinkClick(event, onOpenRegister)}
                  onPointerEnter={onRegisterIntent}
                  onFocus={onRegisterIntent}
                  className={`inline-flex h-10 items-center gap-2 bg-[#D91B2B] hover:bg-[#b91422] text-white px-5 rounded-xl font-bold text-xs shadow-sm shadow-rose-900/15 active:scale-[0.97] transition-all duration-150 ${isBrandV2 ? 'hv2-register-link' : ''}`}
                >
                  <UserCheck className="w-4 h-4 text-rose-100 shrink-0" />
                  <span className="tracking-wide whitespace-nowrap">{tx('Registration', 'রেজিস্ট্রেশন')}</span>
                </a>
              </>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className={`flex items-center gap-2.5 p-1 pr-3 rounded-full transition-all cursor-pointer ${theme.userMenuButton}`}
                >
                  <div className="relative">
                    <img
                      src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop'}
                      alt={currentUser?.name || 'User'}
                      className="w-7 h-7 rounded-full object-cover border border-slate-200 shadow-2xs"
                    />
                    <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border-2 border-white" />
                  </div>
                  <div className="text-left leading-tight hidden xl:block">
                    <p className="text-xs font-bold truncate max-w-[110px] text-slate-800">{currentUser?.name}</p>
                    <span className="text-[9px] font-semibold uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                      {currentUser?.role === 'superadmin' || currentUser?.role === 'super_admin'
                        ? 'Super Admin'
                        : currentUser?.role === 'admin'
                        ? 'Relationship Mgr'
                        : currentUser?.membershipPlan === 'free'
                        ? 'Free Member'
                        : `${currentUser?.membershipPlan} Member`}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Dropdown Menu */}
                {profileDropdownOpen && (
                  <div className={`absolute right-0 mt-2 w-56 rounded-2xl p-2 z-50 animate-in fade-in zoom-in-95 ${theme.dropdown}`}>
                    <div className={`p-2 border-b mb-1 ${theme.dropdownDivider}`}>
                      <p className="text-xs font-bold">{currentUser?.name}</p>
                      <p className="text-[11px] opacity-75 truncate">{currentUser?.email}</p>
                    </div>

                    {currentRole === 'user' && (
                      <>
                        <button
                          onClick={() => handleNavClick('dashboard')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <User className="w-3.5 h-3.5 text-blue-400" />
                          My Account Overview
                        </button>
                        <button
                          onClick={() => handleNavClick('user-edit-profile')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <Heart className="w-3.5 h-3.5 text-rose-400" />
                          Edit Matrimonial Biodata
                        </button>
                        <button
                          onClick={() => handleNavClick('user-proposals')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <Inbox className="w-3.5 h-3.5 text-sky-400" />
                          Proposal Requests
                        </button>
                        <button
                          onClick={() => handleNavClick('membership')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <Crown className="w-3.5 h-3.5 text-amber-400" />
                          Membership & Upgrades
                        </button>
                      </>
                    )}

                    {currentRole === 'admin' && (
                      <>
                        <button
                          onClick={() => handleNavClick('admin')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <Shield className="w-3.5 h-3.5 text-indigo-400" />
                          Admin Desk Overview
                        </button>
                        <button
                          onClick={() => handleNavClick('profiles')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          All Profiles
                        </button>
                      </>
                    )}

                    {(currentRole === 'superadmin' || currentRole === 'super_admin') && (
                      <>
                        <button
                          onClick={() => handleNavClick('super_admin')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <Crown className="w-3.5 h-3.5 text-rose-400" />
                          Super Admin Console
                        </button>
                        <button
                          onClick={() => handleNavClick('profiles')}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl text-left transition-colors cursor-pointer ${theme.dropdownItem}`}
                        >
                          <Shield className="w-3.5 h-3.5 text-amber-400" />
                          Profiles & Staff
                        </button>
                      </>
                    )}

                    <div className={`pt-2 border-t mt-1 ${theme.dropdownDivider}`}>
                      <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 rounded-xl text-left transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Log Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Right Actions: High-class smart pills and quick shortcuts */}
           <div className="flex lg:hidden items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={mobileSearchOpen ? 'Close profile search' : 'Open profile search'}
              aria-expanded={mobileSearchOpen}
              onClick={() => setMobileSearchOpen((open) => !open)}
              className={isBrandV2
                ? 'hv2-search-trigger inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors'
                : `inline-flex h-9 w-9 items-center justify-center rounded-xl border text-slate-600 transition-colors ${mobileSearchOpen ? 'border-[#1f2687] bg-blue-50 text-[#1f2687]' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}
            >
              <Search className="w-4 h-4" />
            </button>
            {currentRole === 'guest' ? (
              <>
                {/* Sleek Log In Pill */}
                <a
                  href="/login"
                  onClick={(event) => handleActionLinkClick(event, onOpenLogin)}
                  onPointerEnter={onLoginIntent}
                  onFocus={onLoginIntent}
                  className="inline-flex items-center px-2.5 py-2.5 text-[11px] font-semibold rounded-xl text-slate-700 hover:text-[#D91B2B] bg-slate-50 hover:bg-slate-100 border border-slate-200 shadow-2xs transition-all duration-150 active:scale-[0.96] whitespace-nowrap"
                >
                  {tx('Log In', 'লগ ইন')}
                </a>

                {/* Jewel Ruby Registration Pill with subtle sparkles */}
                <a
                  href="/register"
                  onClick={(event) => handleActionLinkClick(event, onOpenRegister)}
                  onPointerEnter={onRegisterIntent}
                  onFocus={onRegisterIntent}
                  className="inline-flex items-center gap-1 px-2.5 py-2.5 text-[11px] font-bold rounded-xl text-white bg-[#D91B2B] hover:bg-[#b91422] shadow-xs transition-all duration-150 active:scale-[0.96] whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3 text-rose-200 shrink-0" />
                  <span>{tx('Registration', 'রেজিস্ট্রেশন')}</span>
                </a>
              </>
            ) : (
              <div className="flex items-center gap-1 sm:gap-1.5">
                {/* Proposal quick button if candidate */}
                {currentRole === 'user' && (
                  <button
                    onClick={() => handleNavClick('user-proposals')}
                    className="site-pill-mobile-action relative p-1 text-slate-600 hover:text-[#D91B2B] rounded-full hover:bg-slate-100 transition-all active:scale-90"
                    title="Proposals"
                  >
                    <Inbox className="w-3.5 h-3.5" />
                    {receivedProposalsCount > 0 && (
                      <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-[#D91B2B] border border-white animate-pulse" />
                    )}
                  </button>
                )}

                {/* Smart User Profile Chip */}
                <button
                  onClick={() =>
                    handleNavClick(
                      currentRole === 'user'
                        ? 'dashboard'
                        : currentRole === 'admin'
                        ? 'admin'
                        : 'super_admin'
                    )
                  }
                  className="site-pill-mobile-user flex items-center gap-1.5 p-0.5 pr-2 rounded-full border border-slate-200/90 bg-slate-50/90 text-slate-800 shadow-2xs cursor-pointer active:scale-95"
                >
                  <div className="relative">
                    <img
                      src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop'}
                      alt={currentUser?.name}
                      className="w-5.5 h-5.5 rounded-full object-cover border border-white"
                    />
                    <span className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-emerald-500 border border-white" />
                  </div>
                  <span className="text-[10px] font-bold max-w-[65px] truncate text-slate-700">
                    {currentUser?.name?.split(' ')[0]}
                  </span>
                </button>

                <button
                  onClick={onLogout}
                  className="site-pill-mobile-action p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Log Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {mobileSearchOpen && (
          <form
            role="search"
            onSubmit={submitManualSearch}
            className={`absolute left-2 right-2 top-[calc(100%+6px)] z-20 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg ${isBrandV2 ? '' : 'xl:hidden'} lg:left-1/2 lg:right-auto lg:w-[min(32rem,90vw)] lg:-translate-x-1/2`}
          >
            <Search aria-hidden="true" className="ml-1 w-4 h-4 shrink-0 text-slate-400" />
            <input
              ref={mobileSearchInputRef}
              type="search"
              aria-label="Search profiles by name, biodata ID, profession, education, or city"
              value={manualSearchDraft}
              onChange={(event) => setManualSearchDraft(event.target.value)}
              placeholder="Name, biodata ID, city…"
              className="min-w-0 flex-1 bg-transparent py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none"
            />
            <button type="submit" className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-[#1f2687] px-3 text-[11px] font-semibold text-white">
              <Search aria-hidden="true" className="w-3 h-3" />
              Search
            </button>
          </form>
        )}
      </div>
    </header>

    {/* Mobile Native App Bottom Navigation Bar - Ultra-Slim Floating Luxury Dock (Hidden on web-only Super Admin console) */}
    {!isRegisterOpen && !isTabActive('super_admin') && (
      <nav
        id="mobile-bottom-bar"
        className={`${isBrandV2 ? 'hv2-dock ' : ''}lg:hidden fixed bottom-2 inset-x-2 sm:inset-x-8 max-w-lg mx-auto z-40 bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_16px_rgba(2,6,31,0.12)] px-1.5 py-1 flex items-center justify-around select-none`}
        aria-label="Mobile Bottom Navigation"
      >
        {/* Subtle luxury micro hairline glow */}
        <div className="absolute -top-[1px] inset-x-6 h-[1px] bg-gradient-to-r from-transparent via-[#D91B2B]/25 to-transparent pointer-events-none rounded-full" />

        {getMobileNavItems().map((item) => {
          const isActive = isTabActive(item.id);
          const IconComponent = item.Icon;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              data-testid={`button-mobile-nav-${item.id}`}
              className={`relative flex flex-col items-center justify-center flex-1 min-h-[46px] py-1 px-1 rounded-xl transition-all duration-200 cursor-pointer active:scale-95 ${
                isActive ? 'text-[#D91B2B]' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {/* Active subtle luxury pill highlight */}
              {isActive && (
                <span className="absolute inset-0.5 bg-gradient-to-b from-rose-50/90 to-red-50/50 rounded-xl border border-rose-200/70 shadow-2xs -z-0" />
              )}

              <div className="relative z-10 flex items-center justify-center">
                <IconComponent
                  className={`w-4 h-4 transition-all duration-200 ${
                    isActive ? 'text-[#D91B2B] stroke-[2.2]' : 'text-slate-500 stroke-[1.8]'
                  }`}
                />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 px-1 min-w-[13px] h-[13px] text-[8px] font-black bg-[#D91B2B] text-white rounded-full flex items-center justify-center border border-white shadow-2xs">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`relative z-10 text-[9px] font-semibold tracking-tight mt-0.5 whitespace-nowrap leading-none transition-colors ${
                  isActive ? 'text-[#D91B2B]' : 'text-slate-600'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    )}
  </>
);
};
