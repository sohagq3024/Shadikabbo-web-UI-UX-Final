import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth, useLocalAuth } from './auth/LocalAuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  assignProfileToMe,
  createProposal,
  assignAdminMembership,
  transferAdminUserToPaid,
  assignUserRole,
  useGetCurrentMembership,
  useGetAdminProfileFilterOptions,
  useGetMemberProfileFilterOptions,
  useGetMe,
  useGetMyProfile,
  useGetMyProposalQuota,
  useGetPublicProfileFilterOptions,
  useGetSiteSettings,
  useListAdminProfiles,
  useDeleteAdminProfile,
  getGetAdminDashboardSummaryQueryKey,
  getGetAdminProfileFilterOptionsQueryKey,
  getGetMemberProfileFilterOptionsQueryKey,
  getGetCurrentMembershipQueryKey,
  getGetMeQueryKey,
  getGetMyProfileQueryKey,
  getGetMyProposalQuotaQueryKey,
  getGetPublicProfileFilterOptionsQueryKey,
  getListAdminUsersQueryKey,
  getListAdminPaidUsersQueryKey,
  getListAdminProfilesQueryKey,
  getListPublicProfilesQueryKey,
  getListMemberProfilesQueryKey,
  getListProposalsQueryKey,
  getListMembershipPlansQueryKey,
  getAdminDashboardSummary,
  getGetAdminPaymentsQueryKey,
  getGetSiteSettingsQueryKey,
  useListMembershipPlans,
  useListProposals,
  useListPublicProfiles,
  useListMemberProfiles,
  updateAdminProfileStatus,
  updateAdminAccount,
  updateAdminUserStatus,
  updateProfile,
  updateProposalStatus,
  updateSiteSettings,
  useListRegistrationOptions,
  getListRegistrationOptionsQueryKey,
  useCreateAdminAccount,
  listAdminProfiles,
  completeRegistration,
  customFetch,
  type listAdminUsers,
} from '@workspace/api-client-react';
import type { MemberProfile as ApiMemberProfile } from '@workspace/api-client-react';
import { UserRole, UserAccount, MatrimonialProfile, ProposalItem, MembershipPlan, SiteSettings, FeaturedProfilePreview, EpsBillingDetails } from './types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_FEATURED_PROFILE_PREVIEWS } from './data/mockData';
import { buildOptionCategories } from './utils/optionCategoriesFromGrouped';
import { appPathForView, appViewFromPath, DEFAULT_APP_VIEW, updatePageSeo, type AppView } from './utils/appRoutes';
import { ToastProvider, useToast } from './components/common/Toast';
import { Navbar } from './components/common/Navbar';
import { SiteLanguageToggle } from './components/common/SiteLanguageToggle';
import { BrandLoader, BrandOverlayLoader, BrandPreloader } from './components/common/BrandPreloader';
import { Footer } from './components/common/Footer';
import { HeroV2, HomeLangProvider, HomeStoryIntro, HomeCountriesRibbon, HomeJourney, HomeClosing, HomeV2Motion, useHomeLang } from './components/home-v2';
import { ProfileDiscovery } from './components/public/ProfileDiscovery';
import { PopupAd } from './components/public/PopupAd';
import { HomePromoBanner } from './components/public/HomePromoBanner';
import { proposalCards, toApiProfileInput, toMatrimonialProfile, toMembershipPlan, toProposalItem, toSiteSettings, toUserAccount } from './apiAdapter';
import { isPwaInstalled } from './pwa';

const APP_VIEW_HISTORY_KEY = '__shadikabboAppView';

function readAppView(state: unknown = window.history.state): AppView | null {
  if (!state || typeof state !== 'object') return null;
  const view = (state as Record<string, unknown>)[APP_VIEW_HISTORY_KEY];
  if (!view || typeof view !== 'object') return null;
  const candidate = view as Record<string, unknown>;
  return typeof candidate.tab === 'string' && typeof candidate.registrationOpen === 'boolean'
    ? { tab: candidate.tab, registrationOpen: candidate.registrationOpen, loginOpen: candidate.loginOpen === true }
    : null;
}

function sameAppView(a: AppView, b: AppView) {
  return a.tab === b.tab && a.registrationOpen === b.registrationOpen && a.loginOpen === b.loginOpen;
}

function isProtectedAppTab(tab: string) {
  return ['admin', 'dashboard', 'account', 'user-dashboard', 'user-proposals', 'user-edit-profile', 'super_admin'].includes(tab)
    || tab.startsWith('superadmin');
}

function isStaffProfileView(tab: string) {
  return [
    'admin',
    'admin-dashboard',
    'admin-users',
    'admin-my-assign',
    'admin-account',
    'super_admin',
  ].includes(tab) || tab.startsWith('superadmin');
}

function toHomepageFeaturedPreview(preview: FeaturedProfilePreview, index: number): MatrimonialProfile {
  return {
    id: preview.id || `homepage-preview-${index + 1}`,
    userId: '',
    profileId: `PREVIEW-${index + 1}`,
    name: preview.name,
    createdFor: 'Self',
    gender: preview.gender,
    age: preview.age,
    dateOfBirth: '',
    height: '',
    maritalStatus: 'Never Married',
    religion: '',
    education: preview.education,
    highestDegree: preview.education,
    institution: '',
    profession: preview.profession,
    jobTitle: preview.profession,
    companyOrSector: '',
    jobType: 'Other',
    presentCountry: preview.country,
    presentCity: preview.city,
    presentAddress: '',
    permanentDistrict: '',
    permanentAddress: '',
    fatherName: '',
    fatherProfession: '',
    motherName: '',
    motherProfession: '',
    partnerMinAge: 0,
    partnerMaxAge: 0,
    partnerMinHeight: '',
    partnerEducation: [],
    partnerProfession: [],
    partnerMaritalStatus: [],
    partnerLocation: [],
    avatar: preview.avatar,
    galleryImages: [],
    isVerified: false,
    isFeatured: true,
    isPreview: true,
    photoPrivacy: 'Public',
    bio: preview.bio,
    lastActive: '',
    registeredDate: '',
  };
}

const loadLoginModal = () => import('./components/auth/LoginModal');
const loadRegistrationFlow = () => import('./components/auth/RegistrationFlow');
const loadProfileDetailModal = () => import('./components/public/ProfileDetailModal');
// Warm up the next likely screens only after the first page is ready.
if (typeof window !== 'undefined') {
  const warmLikelyScreens = () => {
    void Promise.all([
      loadLoginModal(),
      loadProfileDetailModal(),
      loadRegistrationFlow(),
    ]).catch(() => undefined);
  };
  const browserWindow = window as Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  };
  window.addEventListener('load', () => {
    if (browserWindow.requestIdleCallback) browserWindow.requestIdleCallback(warmLikelyScreens, { timeout: 4000 });
    else window.setTimeout(warmLikelyScreens, 2500);
  }, { once: true });
}
// Hover/focus preloads are speculative. Their rejected promises must not become
// unhandled errors; actual render failures are handled by AppErrorBoundary.
const preloadModule = (loader: () => Promise<unknown>) => () => {
  void loader().catch((error: unknown) => {
    console.warn('Optional component preload failed. Opening the page will show recovery instructions if needed.', error);
  });
};
const preloadLoginModal = preloadModule(loadLoginModal);
const preloadRegistrationFlow = preloadModule(loadRegistrationFlow);
const preloadProfileDetailModal = preloadModule(loadProfileDetailModal);
const LoginModal = React.lazy(() => loadLoginModal().then(m => ({ default: m.LoginModal })));
const RegistrationFlow = React.lazy(() => loadRegistrationFlow().then(m => ({ default: m.RegistrationFlow })));
const ProfileDetailModal = React.lazy(() => loadProfileDetailModal().then(m => ({ default: m.ProfileDetailModal })));
const CountryCategoriesSection = React.lazy(() => import('./components/public/CountryCategoriesSection').then(m => ({ default: m.CountryCategoriesSection })));
const MatchmakingServicesSection = React.lazy(() => import('./components/public/MatchmakingServicesSection').then(m => ({ default: m.MatchmakingServicesSection })));
const MembershipSection = React.lazy(() => import('./components/public/MembershipSection').then(m => ({ default: m.MembershipSection })));
const FreeUserRestrictedProfileView = React.lazy(() => import('./components/public/FreeUserRestrictedProfileView').then(m => ({ default: m.FreeUserRestrictedProfileView })));
const SuccessStoriesSection = React.lazy(() => import('./components/public/SuccessStoriesSection').then(m => ({ default: m.SuccessStoriesSection })));
const ReviewTimeline = React.lazy(() => import('./components/public/ReviewTimeline').then(m => ({ default: m.ReviewTimeline })));
const AboutPage = React.lazy(() => import('./components/public/AboutPage').then(m => ({ default: m.AboutPage })));
const UserDashboard = React.lazy(() => import('./components/dashboard/UserDashboard').then(m => ({ default: m.UserDashboard })));
const AdminAccessDashboard = React.lazy(() => import('./components/admin/AdminAccessDashboard').then(m => ({ default: m.AdminAccessDashboard })));
const SuperAdminDashboard = React.lazy(() => import('./components/admin/SuperAdminDashboard').then(m => ({ default: m.SuperAdminDashboard })));

function HomeDataSkeleton() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#02061f] via-[#07113f] to-[#f4f6fb] pt-24" aria-label="Loading homepage">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-[540px] sm:h-[620px] animate-pulse rounded-3xl border border-white/10 bg-white/5" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-72 animate-pulse rounded-2xl bg-slate-200/80" />
          ))}
        </div>
      </div>
    </div>
  );
}

function HomeSectionPlaceholder({
  minHeight,
  label = 'Loading section…',
  tone = 'white',
  cards = 3,
}: {
  minHeight: number;
  label?: string;
  tone?: 'white' | 'mist';
  cards?: number;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`home-section-loader ${tone === 'mist' ? 'home-section-loader--mist' : ''} w-full overflow-hidden`}
      style={{ minHeight }}
    >
      <div className="home-section-loader__track" aria-hidden="true">
        <div className="home-section-loader__bar" />
      </div>
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#E3E7F2] bg-white px-3.5 py-1.5 shadow-[0_6px_20px_-14px_rgba(17,22,90,0.22)]">
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="home-section-loader__dot h-1.5 w-1.5 rounded-full bg-[#11165A]" />
            <span className="home-section-loader__dot h-1.5 w-1.5 rounded-full bg-[#1F2687]" style={{ animationDelay: '160ms' }} />
            <span className="home-section-loader__dot h-1.5 w-1.5 rounded-full bg-[#D91B2B]" style={{ animationDelay: '320ms' }} />
          </span>
          <span className="text-[11px] font-semibold tracking-wide text-[#555E7A]">{label}</span>
        </div>

        <div className="mt-8 w-full max-w-md space-y-3" aria-hidden="true">
          <div className="home-section-loader__sk mx-auto h-5 w-2/3 rounded-full" />
          <div className="home-section-loader__sk mx-auto h-3.5 w-1/2 rounded-full" />
        </div>

        {cards > 0 && (
          <div
            className={`mt-8 grid w-full gap-4 sm:gap-5 ${
              cards === 2
                ? 'max-w-4xl grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
            aria-hidden="true"
          >
            {Array.from({ length: cards }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#E8ECF4] bg-white p-5"
              >
                <div className="home-section-loader__sk h-32 w-full rounded-xl" />
                <div className="home-section-loader__sk mt-4 h-4 w-3/4 rounded-full" />
                <div className="home-section-loader__sk mt-2.5 h-3 w-1/2 rounded-full" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DeferredHomeSection({
  children,
  minHeight,
  label = 'Loading section…',
  tone = 'white',
  cards = 3,
  rootMargin = '220px 0px',
  onEnter,
  anchorId,
}: {
  children: React.ReactNode;
  minHeight: number;
  label?: string;
  tone?: 'white' | 'mist';
  cards?: number;
  rootMargin?: string;
  onEnter?: () => void;
  anchorId?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || shouldRender) return;

    if (!('IntersectionObserver' in window)) {
      onEnterRef.current?.();
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          onEnterRef.current?.();
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin, shouldRender]);

  return (
    <div
      ref={containerRef}
      id={shouldRender ? undefined : anchorId}
      className="home-deferred-section"
      style={shouldRender ? undefined : { minHeight }}
    >
      {shouldRender ? (
        <div className="home-section-reveal">{children}</div>
      ) : (
        <HomeSectionPlaceholder minHeight={minHeight} label={label} tone={tone} cards={cards} />
      )}
    </div>
  );
}

const MembershipGuestGate: React.FC<{ onRegister: () => void; onLogin: () => void }> = ({ onRegister, onLogin }) => {
  const { lang } = useHomeLang();
  const tx = (en: string, bn: string) => (lang === 'bn' ? bn : en);
  return (
    <section
      className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-16"
      data-testid="membership-guest-gate"
    >
      <div className="w-full rounded-3xl border border-[#e3e6f2] bg-white p-8 text-center shadow-[0_14px_36px_-22px_rgba(17,22,90,0.2)] sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
          {tx('Members Only', 'শুধু সদস্যদের জন্য')}
        </p>
        <h1 className="mt-3 font-display text-2xl font-semibold text-[#11165a] sm:text-3xl">
          {tx('Register free to see membership details', 'মেম্বারশিপের বিস্তারিত দেখতে ফ্রি রেজিস্ট্রেশন করুন')}
        </h1>
        <p className="mt-3 text-sm leading-7 text-[#52596a]">
          {tx(
            'Create a free account or sign in to view available options for your profile.',
            'আপনার প্রোফাইলের জন্য উপযুক্ত সুবিধাগুলো দেখতে ফ্রি অ্যাকাউন্ট খুলুন অথবা সাইন ইন করুন।',
          )}
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onRegister}
            data-testid="button-membership-gate-register"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#D91B2B] px-6 py-2.5 text-sm font-bold text-white transition-all duration-150 hover:bg-[#b91422] active:scale-[0.97] cursor-pointer"
          >
            {tx('Register free', 'ফ্রি রেজিস্ট্রেশন করুন')}
          </button>
          <button
            type="button"
            onClick={onLogin}
            data-testid="button-membership-gate-login"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#c7cee8] bg-white px-6 py-2.5 text-sm font-semibold text-[#11165a] transition-all duration-150 hover:bg-[#f4f6fb] active:scale-[0.97] cursor-pointer"
          >
            {tx('Sign in', 'সাইন ইন করুন')}
          </button>
        </div>
      </div>
    </section>
  );
};

function MatrimonialApp() {
  const { showToast } = useToast();
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { signOut } = useLocalAuth();
  const queryClient = useQueryClient();
  const [initialAppView] = useState(() => appViewFromPath(window.location.pathname) ?? readAppView() ?? DEFAULT_APP_VIEW);
  useEffect(() => {
    const startup = document.getElementById('app-startup');
    if (!startup) return;
    if (!isPwaInstalled()) {
      startup.remove();
      return;
    }
    const fadeTimer = window.setTimeout(() => {
      startup.classList.add('app-startup--leaving');
      window.setTimeout(() => startup.remove(), 220);
    }, 220);
    return () => window.clearTimeout(fadeTimer);
  }, []);
  const [activeTab, setActiveTab] = useState<string>(() => initialAppView?.tab ?? 'home');
  const [directoryPage, setDirectoryPage] = useState(1);
  const [directoryPageSize, setDirectoryPageSize] = useState(12);
  const [directoryFilters, setDirectoryFilters] = useState({
    q: '',
    gender: '',
    country: '',
    profession: '',
    minAge: '',
    maxAge: '',
    height: '',
    jobType: '',
    qualification: '',
    religion: '',
    city: '',
    permanentCountry: '',
    permanentCity: '',
    maritalStatus: '',
    assignedScope: '',
  });
  const directoryFiltersRef = useRef(directoryFilters);
  const isDirectoryTab = activeTab === 'profiles' || activeTab === 'profile';
  const directoryQueryParams = React.useMemo(() => ({
    page: isDirectoryTab ? directoryPage : 1,
    // The homepage only needs its three featured cards; the full directory is
    // fetched only when a visitor opens the candidate browser.
    pageSize: isDirectoryTab ? directoryPageSize : activeTab === 'home' ? 3 : 30,
    ...(isDirectoryTab && directoryFilters.q ? { q: directoryFilters.q } : {}),
    ...(isDirectoryTab && directoryFilters.gender ? { gender: directoryFilters.gender } : {}),
    ...(isDirectoryTab && directoryFilters.country ? { country: directoryFilters.country } : {}),
    ...(isDirectoryTab && directoryFilters.profession ? { profession: directoryFilters.profession } : {}),
    ...(isDirectoryTab && /^\d+$/.test(directoryFilters.minAge) ? { minAge: Number(directoryFilters.minAge) } : {}),
    ...(isDirectoryTab && /^\d+$/.test(directoryFilters.maxAge) ? { maxAge: Number(directoryFilters.maxAge) } : {}),
    ...(isDirectoryTab && directoryFilters.height ? { height: directoryFilters.height } : {}),
    ...(isDirectoryTab && directoryFilters.jobType ? { jobType: directoryFilters.jobType } : {}),
    ...(isDirectoryTab && directoryFilters.qualification ? { qualification: directoryFilters.qualification } : {}),
    ...(isDirectoryTab && directoryFilters.religion ? { religion: directoryFilters.religion } : {}),
    ...(isDirectoryTab && directoryFilters.city ? { city: directoryFilters.city } : {}),
    ...(isDirectoryTab && directoryFilters.permanentCountry ? { permanentCountry: directoryFilters.permanentCountry } : {}),
    ...(isDirectoryTab && directoryFilters.permanentCity ? { permanentCity: directoryFilters.permanentCity } : {}),
    ...(isDirectoryTab && directoryFilters.maritalStatus ? { maritalStatus: directoryFilters.maritalStatus } : {}),
  }), [directoryFilters, directoryPage, directoryPageSize, isDirectoryTab]);

  const [apiError, setApiError] = useState<string | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState<boolean>(() => initialAppView.registrationOpen);
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(() => initialAppView.loginOpen);
  const [pendingAboutSection, setPendingAboutSection] = useState<string | null>(null);
  const userProfileViews = ['dashboard', 'account', 'user-dashboard', 'user-proposals', 'user-edit-profile'];

  const meQuery = useGetMe({ query: { queryKey: getGetMeQueryKey(), enabled: Boolean(isSignedIn), retry: false } });
  const membershipQuery = useGetCurrentMembership({
    query: {
      queryKey: [...getGetCurrentMembershipQueryKey(), meQuery.data?.id],
      enabled: Boolean(isSignedIn && meQuery.data?.role === 'user'),
      refetchInterval: 60_000,
      refetchOnWindowFocus: 'always',
      retry: false,
    },
  });
  const hasPaidProfileDirectoryAccess = Boolean(
    meQuery.data?.role === 'user' &&
    membershipQuery.data?.planId &&
    membershipQuery.data.planId !== 'free' &&
    membershipQuery.data.canViewAllProfiles === true,
  );
  const proposalQuotaQuery = useGetMyProposalQuota({
    query: {
      queryKey: [...getGetMyProposalQuotaQueryKey(), meQuery.data?.id],
      enabled: Boolean(isSignedIn && meQuery.data?.role === 'user'),
      refetchInterval: 60_000,
      refetchOnWindowFocus: 'always',
      retry: false,
    },
  });
  const myProfileQuery = useGetMyProfile({
    query: {
      queryKey: [...getGetMyProfileQueryKey(), meQuery.data?.id],
      enabled: Boolean(isSignedIn && meQuery.data?.role === 'user'),
      retry: false,
    },
  });
  const publicProfilesQuery = useListPublicProfiles(
    directoryQueryParams,
    {
      query: {
        queryKey: getListPublicProfilesQueryKey(directoryQueryParams),
        enabled: Boolean(
          !isSignedIn
            ? activeTab === 'home' || isDirectoryTab
            : meQuery.data?.role === 'user' &&
              (activeTab === 'home' || userProfileViews.includes(activeTab) ||
                (isDirectoryTab && !hasPaidProfileDirectoryAccess)),
        ),
        placeholderData: (previousData) => previousData,
        retry: false,
      },
    },
  );
  const memberProfilesQuery = useListMemberProfiles(
    directoryQueryParams,
    {
      query: {
        queryKey: [...getListMemberProfilesQueryKey(directoryQueryParams), meQuery.data?.id],
        enabled: Boolean(isSignedIn && meQuery.data?.role === 'user' && isDirectoryTab && hasPaidProfileDirectoryAccess),
        retry: false,
      },
    },
  );
  const proposalsQuery = useListProposals(
    { page: 1, pageSize: 100, direction: 'all' },
    { query: { queryKey: [...getListProposalsQueryKey({ page: 1, pageSize: 100, direction: 'all' }), meQuery.data?.id], enabled: Boolean(isSignedIn && meQuery.data?.role === 'user'), refetchInterval: 60_000, refetchOnWindowFocus: 'always', retry: false } },
  );
  const isStaff = meQuery.data?.role === 'admin' || meQuery.data?.role === 'superadmin';
  const staffViewActive = Boolean(isSignedIn && isStaff && isStaffProfileView(activeTab));
  const staffDirectoryActive = Boolean(isSignedIn && isStaff && ['profiles', 'profile'].includes(activeTab));
  const publicFilterOptionsQuery = useGetPublicProfileFilterOptions({
    query: {
      queryKey: getGetPublicProfileFilterOptionsQueryKey(),
      enabled: Boolean(isDirectoryTab && (!isSignedIn || (meQuery.data && !isStaff && !hasPaidProfileDirectoryAccess))),
      staleTime: 120_000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  });
  const memberFilterOptionsQuery = useGetMemberProfileFilterOptions({
    query: {
      queryKey: [...getGetMemberProfileFilterOptionsQueryKey(), meQuery.data?.id],
      enabled: Boolean(isDirectoryTab && hasPaidProfileDirectoryAccess),
      staleTime: 120_000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  });
  const adminFilterOptionsQuery = useGetAdminProfileFilterOptions({
    query: {
      queryKey: getGetAdminProfileFilterOptionsQueryKey(),
      enabled: staffDirectoryActive,
      staleTime: 120_000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  });
  const directoryFilterOptions = isStaff
    ? adminFilterOptionsQuery.data
    : hasPaidProfileDirectoryAccess
      ? memberFilterOptionsQuery.data
      : publicFilterOptionsQuery.data;
  const adminDirectoryQueryParams = React.useMemo(() => ({
    ...directoryQueryParams,
    ...(directoryFilters.assignedScope ? { assignedScope: directoryFilters.assignedScope as 'all' | 'assigned' | 'unassigned' | 'mine' } : {}),
    completedOnly: true,
  }), [directoryFilters.assignedScope, directoryQueryParams]);
  const adminDirectoryProfilesQuery = useListAdminProfiles(adminDirectoryQueryParams, {
    query: {
      queryKey: getListAdminProfilesQueryKey(adminDirectoryQueryParams),
      enabled: staffDirectoryActive,
      staleTime: 120_000,
      refetchOnWindowFocus: false,
      placeholderData: (previousData) => previousData,
      retry: false,
    },
  });
  const [staffProfilesRequested, setStaffProfilesRequested] = useState(false);
  const [staffUsersRequested, setStaffUsersRequested] = useState(false);
  const dashboardSummaryQuery = useQuery({
    queryKey: [...getGetAdminDashboardSummaryQueryKey(), meQuery.data?.id],
    enabled: staffViewActive,
    staleTime: 30_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: ({ signal }) => getAdminDashboardSummary({ signal }),
  });
  const adminUsersQuery = useQuery({
    queryKey: [...getListAdminUsersQueryKey({ page: 1, pageSize: 100 }), meQuery.data?.id],
    enabled: staffViewActive && staffUsersRequested,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: ({ signal }) =>
      customFetch<{ items: Awaited<ReturnType<typeof listAdminUsers>>['items'] }>('/api/admin/snapshot/users', { signal }),
  });
  const adminProfilesQuery = useQuery({
    queryKey: ['staff-candidate-registrations', meQuery.data?.id],
    enabled: staffViewActive && !staffDirectoryActive && staffProfilesRequested,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async ({ signal }) =>
      (await customFetch<{ items: Awaited<ReturnType<typeof listAdminProfiles>>['items'] }>('/api/admin/snapshot/profiles', { signal })).items,
  });
  // Ask the server for a tiny fingerprint and reload a list only when its data
  // really changed, so staff screens stay current without repeated downloads.
  const staffRevisionQuery = useQuery({
    queryKey: ['staff-data-revision', meQuery.data?.id],
    enabled: staffViewActive,
    staleTime: 0,
    refetchInterval: 15_000,
    refetchOnWindowFocus: 'always',
    retry: false,
    queryFn: ({ signal }) =>
      customFetch<{ users: string; profiles: string; payments: string }>('/api/admin/revision', { signal }),
  });
  const seenRevisionRef = useRef<{ users: string; profiles: string; payments: string } | null>(null);
  useEffect(() => {
    const next = staffRevisionQuery.data;
    if (!next) return;
    const seen = seenRevisionRef.current;
    seenRevisionRef.current = next;
    if (!seen) return;
    const usersChanged = seen.users !== next.users;
    const profilesChanged = seen.profiles !== next.profiles;
    const paymentsChanged = seen.payments !== next.payments;
    if (usersChanged) void queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey({ page: 1, pageSize: 100 }) });
    if (profilesChanged) void queryClient.invalidateQueries({ queryKey: ['staff-candidate-registrations'] });
    if (usersChanged || profilesChanged) {
      void queryClient.invalidateQueries({ queryKey: getListAdminPaidUsersQueryKey() });
      void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
    }
    if (paymentsChanged) void queryClient.invalidateQueries({ queryKey: getGetAdminPaymentsQueryKey() });
  }, [queryClient, staffRevisionQuery.data]);
  const pendingProfiles = React.useMemo(
    () => (adminProfilesQuery.data || []).filter((profile) => profile.registrationStatus === 'draft').map(toMatrimonialProfile),
    [adminProfilesQuery.data],
  );
  const directoryPageData = isStaff
    ? adminDirectoryProfilesQuery.data
    : hasPaidProfileDirectoryAccess && isDirectoryTab
      ? memberProfilesQuery.data
      : publicProfilesQuery.data;
  const directoryProfiles = React.useMemo(
    () => (directoryPageData?.items || [])
      .filter((profile) => profile.registrationStatus !== 'draft')
      .map(toMatrimonialProfile),
    [directoryPageData],
  );
  const directoryTotal = directoryPageData?.total ?? 0;
  const directoryIsFetching = isStaff
    ? adminDirectoryProfilesQuery.isFetching
    : hasPaidProfileDirectoryAccess && isDirectoryTab
      ? memberProfilesQuery.isFetching
      : publicProfilesQuery.isFetching;
  const handleDirectoryFiltersChange = useCallback((filters: {
    q?: string;
    gender?: string;
    country?: string;
    profession?: string;
    minAge?: string;
    maxAge?: string;
    height?: string;
    jobType?: string;
    qualification?: string;
    religion?: string;
    city?: string;
    permanentCountry?: string;
    permanentCity?: string;
    maritalStatus?: string;
    assignedScope?: string;
  }) => {
    const nextFilters = {
      q: filters.q || '',
      gender: filters.gender || '',
      country: filters.country || '',
      profession: filters.profession || '',
      minAge: filters.minAge || '',
      maxAge: filters.maxAge || '',
      height: filters.height || '',
      jobType: filters.jobType || '',
      qualification: filters.qualification || '',
      religion: filters.religion || '',
      city: filters.city || '',
      permanentCountry: filters.permanentCountry || '',
      permanentCity: filters.permanentCity || '',
      maritalStatus: filters.maritalStatus || '',
      assignedScope: filters.assignedScope || '',
    };
    const previousFilters = directoryFiltersRef.current;
    if (Object.keys(nextFilters).every((key) => previousFilters[key as keyof typeof nextFilters] === nextFilters[key as keyof typeof nextFilters])) return;
    directoryFiltersRef.current = nextFilters;
    setDirectoryPage(1);
    setDirectoryFilters(nextFilters);
  }, []);
  const siteSettingsQuery = useGetSiteSettings();
  const createAdminAccountMutation = useCreateAdminAccount();
  const deleteAdminProfileMutation = useDeleteAdminProfile();

  const registrationOptionsQuery = useListRegistrationOptions(
    { grouped: true },
    {
      query: {
        queryKey: getListRegistrationOptionsQueryKey({ grouped: true }),
        enabled: Boolean(isRegisterOpen),
        retry: false,
      },
    }
  );

  const optionCategories = React.useMemo(() => buildOptionCategories(registrationOptionsQuery.data as never), [registrationOptionsQuery.data]);

  useEffect(() => {
    if (staffDirectoryActive) setStaffProfilesRequested(true);
  }, [staffDirectoryActive]);

  // Primary platform states
  const [currentRole, setCurrentRole] = useState<UserRole>('guest');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const profileViewer = React.useMemo(() => {
    if (currentUser?.role !== 'user' || !membershipQuery.data?.planId) return currentUser;
    const planId = membershipQuery.data.planId;
    const plan: UserAccount['membershipPlan'] =
      planId === 'basic' || planId === 'standard' || planId === 'special' ? planId : 'free';
    return {
      ...currentUser,
      membershipPlan: plan,
      canViewAllProfiles: plan !== 'free' && membershipQuery.data.canViewAllProfiles === true,
    };
  }, [currentUser, membershipQuery.data]);
  const appViewRef = useRef<AppView>(initialAppView);
  const restoringAppViewRef = useRef(false);
  const signedInRef = useRef(isSignedIn);

  useEffect(() => {
    signedInRef.current = isSignedIn;
  }, [isSignedIn]);

  useEffect(() => {
    const view = { tab: activeTab, registrationOpen: isRegisterOpen, loginOpen: isLoginOpen };
    const historyState = window.history.state;
    window.history.replaceState(
      { ...(historyState && typeof historyState === 'object' ? historyState : {}), [APP_VIEW_HISTORY_KEY]: view },
      '',
      window.location.href,
    );
    appViewRef.current = view;

    const handlePopState = (event: PopStateEvent) => {
      let previousView = readAppView(event.state) ?? appViewFromPath(window.location.pathname);
      if (previousView && !signedInRef.current && isProtectedAppTab(previousView.tab)) {
        previousView = DEFAULT_APP_VIEW;
        const poppedState = event.state;
        window.history.replaceState(
          { ...(poppedState && typeof poppedState === 'object' ? poppedState : {}), [APP_VIEW_HISTORY_KEY]: previousView },
          '',
          appPathForView(previousView),
        );
      }
      if (!previousView || sameAppView(previousView, appViewRef.current)) return;
      restoringAppViewRef.current = true;
      appViewRef.current = previousView;
      setActiveTab(previousView.tab);
      setIsRegisterOpen(previousView.registrationOpen);
      setIsLoginOpen(previousView.loginOpen);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const nextView = { tab: activeTab, registrationOpen: isRegisterOpen, loginOpen: isLoginOpen };
    if (restoringAppViewRef.current) {
      restoringAppViewRef.current = false;
      appViewRef.current = nextView;
      return;
    }
    if (sameAppView(nextView, appViewRef.current)) return;

    appViewRef.current = nextView;
    window.history.pushState(
      { ...(window.history.state && typeof window.history.state === 'object' ? window.history.state : {}), [APP_VIEW_HISTORY_KEY]: nextView },
      '',
      appPathForView(nextView),
    );
  }, [activeTab, isRegisterOpen, isLoginOpen]);

  useEffect(() => {
    updatePageSeo({ tab: activeTab, registrationOpen: isRegisterOpen, loginOpen: isLoginOpen });
  }, [activeTab, isRegisterOpen, isLoginOpen]);
  const [manualSearchQuery, setManualSearchQuery] = useState('');

  // Dynamic entities
  const [allUsers, setAllUsers] = useState<UserAccount[]>([]);
  const [allProfiles, setAllProfiles] = useState<MatrimonialProfile[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [shortlistedIds] = useState<string[]>([]);

  // Site CMS & Settings state (controlled by Super Admin and persisted)
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [homeMembershipReached, setHomeMembershipReached] = useState(false);
  const isSignedInMember = Boolean(isSignedIn && meQuery.data?.role === 'user');
  const membershipPlansQuery = useListMembershipPlans({
    query: {
      enabled: isSignedInMember && (activeTab === 'membership' || (activeTab === 'home' && homeMembershipReached)),
      queryKey: getListMembershipPlansQueryKey(),
      staleTime: 0,
      refetchInterval: 5 * 60_000,
      refetchOnWindowFocus: 'always',
      refetchOnMount: 'always',
    },
  });
  const membershipPlans = membershipPlansQuery.data?.map(toMembershipPlan) ?? [];
  const heroSiteSettings = React.useMemo(() => {
    if (siteSettingsQuery.data && Object.keys(siteSettingsQuery.data).length > 0) {
      return toSiteSettings(siteSettingsQuery.data);
    }
    return siteSettingsQuery.isLoading ? undefined : siteSettings;
  }, [siteSettings, siteSettingsQuery.data, siteSettingsQuery.isLoading]);
  const homepageHeroSettings = React.useMemo(() => {
    if (!heroSiteSettings) return undefined;
    const configuredSlides = [
      heroSiteSettings.heroLeftPhone,
      heroSiteSettings.heroCenterPhone,
      heroSiteSettings.heroRightPhone,
    ];
    if (configuredSlides.some((slide) => slide?.imageUrl)) return heroSiteSettings;

    const realPublicSlides = allProfiles
      .filter((profile) =>
        profile.photoPrivacy === 'Public' &&
        !profile.isPreview &&
        !profile.avatar.startsWith('data:image/svg+xml'),
      )
      .slice(0, 3)
      .map((profile) => ({
        imageUrl: profile.avatar,
        nameAge: [profile.name, profile.age ? String(profile.age) : ''].filter(Boolean).join(', '),
        professionCity: [profile.profession, profile.presentCity, profile.presentCountry].filter(Boolean).join(' • '),
      }));
    const emptySlide = { imageUrl: '', nameAge: '', professionCity: '' };
    return {
      ...heroSiteSettings,
      heroLeftPhone: realPublicSlides[0] ?? emptySlide,
      heroCenterPhone: realPublicSlides[1] ?? emptySlide,
      heroRightPhone: realPublicSlides[2] ?? emptySlide,
    };
  }, [allProfiles, heroSiteSettings]);

  useEffect(() => {
    if (!isSignedIn) {
      setCurrentRole('guest');
      setCurrentUser(null);
      setAllUsers([]);
      setAllProfiles([]);
      setStaffUsersRequested(false);
      setStaffProfilesRequested(false);
      setProposals([]);
      setActiveTab((tab) => isProtectedAppTab(tab) ? 'home' : tab);
      return;
    }
    if (meQuery.data) {
      const plan = membershipQuery.data?.planId as UserAccount['membershipPlan'] | undefined;
      const validPlan = plan === 'basic' || plan === 'standard' || plan === 'special' ? plan : 'free';
      const user = toUserAccount(
        meQuery.data,
        validPlan,
        validPlan !== 'free' && membershipQuery.data?.canViewAllProfiles === true,
      );
      setCurrentUser(user);
      setCurrentRole(user.role);
      if (activeTab === 'home') setActiveTab(user.role === 'admin' ? 'admin' : user.role === 'super_admin' ? 'super_admin' : 'dashboard');
      else if (activeTab === 'admin' && user.role === 'super_admin') setActiveTab('super_admin');
    }
  }, [isSignedIn, meQuery.data, membershipQuery.data]);

  useEffect(() => {
    if (
      isSignedIn &&
      meQuery.data?.role === 'user' &&
      (activeTab === 'profile' || activeTab === 'profiles')
    ) {
      void membershipQuery.refetch();
    }
  }, [activeTab, isSignedIn, meQuery.data?.id, meQuery.data?.role, membershipQuery.refetch]);

  useEffect(() => {
    if (!isStaff && publicProfilesQuery.data) {
      const publicProfiles = publicProfilesQuery.data.items.map(toMatrimonialProfile);
      setAllProfiles((previous) => {
        const ownProfile = myProfileQuery.data
          ? toMatrimonialProfile(myProfileQuery.data)
          : currentUser
            ? previous.find((profile) => profile.userId === currentUser.id) ?? null
            : null;
        return ownProfile
          ? [ownProfile, ...publicProfiles.filter((profile) => profile.id !== ownProfile.id)]
          : publicProfiles;
      });
    }
  }, [publicProfilesQuery.data, myProfileQuery.data, currentUser?.id, isStaff]);

  useEffect(() => {
    if (isSignedIn && isStaff && adminProfilesQuery.data) {
      setAllProfiles(adminProfilesQuery.data.filter((profile) => profile.registrationStatus !== 'draft').map(toMatrimonialProfile));
    }
  }, [adminProfilesQuery.data, isSignedIn, isStaff]);

  useEffect(() => {
    if (myProfileQuery.data) {
      const ownProfile = toMatrimonialProfile(myProfileQuery.data);
      setAllProfiles((profiles) => [ownProfile, ...profiles.filter((profile) => profile.id !== ownProfile.id)]);
    }
  }, [myProfileQuery.data]);

  // The other person in a proposal is usually not on the loaded directory page,
  // so the server sends their public card together with the proposal.
  const proposalProfiles = React.useMemo(() => {
    const cards = (proposalsQuery.data?.items ?? []).flatMap((proposal) => proposalCards(proposal));
    return Array.from(new Map(cards.map((profile) => [profile.id, profile])).values());
  }, [proposalsQuery.data]);
  const dashboardProfiles = React.useMemo(() => {
    const loaded = new Set(allProfiles.map((profile) => profile.id));
    return [...allProfiles, ...proposalProfiles.filter((profile) => !loaded.has(profile.id))];
  }, [allProfiles, proposalProfiles]);

  useEffect(() => {
    if (meQuery.data?.role === 'user' && proposalsQuery.data) {
      setProposals(proposalsQuery.data.items.map((proposal) => toProposalItem(proposal, dashboardProfiles)));
    } else if (!isSignedIn || meQuery.data?.role !== 'user') {
      setProposals([]);
    }
  }, [proposalsQuery.data, dashboardProfiles, isSignedIn, meQuery.data?.role]);

  useEffect(() => {
    if (siteSettingsQuery.data && Object.keys(siteSettingsQuery.data).length) {
      setSiteSettings(toSiteSettings(siteSettingsQuery.data));
    }
  }, [siteSettingsQuery.data]);

  useEffect(() => {
    if (adminUsersQuery.data) {
      setAllUsers(adminUsersQuery.data.items.map((user) => toUserAccount(user, user.membershipPlan)));
    }
  }, [adminUsersQuery.data]);

  useEffect(() => {
    const queryError = meQuery.error || membershipQuery.error || publicProfilesQuery.error || adminProfilesQuery.error || adminDirectoryProfilesQuery.error;
    setApiError(queryError ? 'Some account data could not be loaded. Please try again.' : null);
  }, [meQuery.error, membershipQuery.error, publicProfilesQuery.error, adminProfilesQuery.error, adminDirectoryProfilesQuery.error]);

  // Modals & Navigation Overlays
  const [selectedProfile, setSelectedProfile] = useState<MatrimonialProfile | null>(null);
  const [selectedProfileLoading, setSelectedProfileLoading] = useState(false);

  // Search filter carryover from hero
  const [heroSearchFilters, setHeroSearchFilters] = useState<{
    gender?: string;
    country?: string;
    minAge?: number;
    maxAge?: number;
  }>({});

  const handleLogout = async () => {
    try {
      await signOut();
      setIsRegisterOpen(false);
      setActiveTab('home');
      showToast('Logged Out', 'You have securely signed out of Shadikabbo.com.', 'info');
    } catch (error) {
      showToast('Could not sign out', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const handleRegisterComplete = (newUser: UserAccount, newProfile: MatrimonialProfile) => {
    setAllUsers((prev) => [newUser, ...prev]);
    setAllProfiles((prev) => [newProfile, ...prev]);
    setCurrentUser(newUser);
    setCurrentRole('user');
    setIsRegisterOpen(false);
    setActiveTab('dashboard');
    void queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  };

  const handleAlreadyCompletedRegistration = useCallback((profile: MatrimonialProfile) => {
    setAllProfiles((previous) => [profile, ...previous.filter((item) => item.id !== profile.id)]);
    setIsRegisterOpen(false);
    setActiveTab('dashboard');
    void queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
    showToast('Registration already complete', 'Your saved biodata was found. Opening your dashboard.', 'info');
  }, [queryClient, showToast]);

  // Proposal interactions
  const handleSendProposal = async (targetProfile: MatrimonialProfile) => {
    if (!currentUser) {
      setIsLoginOpen(true);
      showToast('Sign In Required', 'Please log in or register your biodata to send a marriage proposal.', 'info');
      return;
    }
    if (currentUser.role === 'user' && membershipQuery.data?.planId === 'free') {
      setActiveTab('membership');
      showToast('Membership required', 'Activate a membership package to send proposals.', 'info');
      return;
    }
    if (currentUser.role === 'user' && proposalQuotaQuery.data?.active) {
      const quota = proposalQuotaQuery.data;
      if (quota.dailyRemaining <= 0) {
        showToast('Daily proposal limit reached', `Your limit resets at ${new Intl.DateTimeFormat('en-BD', {
          timeZone: 'Asia/Dhaka',
          hour: 'numeric',
          minute: '2-digit',
        }).format(new Date(quota.dailyResetsAt))} Bangladesh time.`, 'info');
        return;
      }
      if (quota.periodRemaining !== null && quota.periodRemaining <= 0) {
        showToast('Package proposal limit reached', 'Your package proposal quota has been used.', 'info');
        return;
      }
    }

    const myProfile = allProfiles.find((p) => p.userId === currentUser.id);
    if (!myProfile) {
      showToast('Profile required', 'Complete your matrimonial biodata before sending a proposal.', 'info');
      return;
    }
    const alreadySent = proposals.some(
      (p) => p.senderProfileId === myProfile.profileId &&
        p.receiverProfileId === targetProfile.profileId &&
        p.status === 'pending'
    );

    if (alreadySent) {
      showToast('Proposal Already Sent', 'You have already sent a proposal to this candidate.', 'info');
      return;
    }

    try {
      const created = await createProposal({
        toProfileId: targetProfile.id,
        message: `Respectful greetings from ${myProfile.name} & family. We are interested in reviewing candidate matrimonial credentials.`,
      });
      setProposals((prev) => [toProposalItem(created, [...dashboardProfiles, targetProfile]), ...prev]);
      void queryClient.invalidateQueries({ queryKey: getListProposalsQueryKey() });
      void queryClient.invalidateQueries({ queryKey: getGetMyProposalQuotaQueryKey() });
      showToast('Proposal Sent Successfully', `Marriage proposal transmitted to ${targetProfile.name} (${targetProfile.profileId}).`, 'success');
    } catch (error) {
      showToast('Proposal could not be sent', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const handleSelectDirectoryProfile = async (profile: MatrimonialProfile) => {
    setSelectedProfile(profile);
    if (!hasPaidProfileDirectoryAccess) return;
    setSelectedProfileLoading(true);
    try {
      const detail = await customFetch<ApiMemberProfile>(`/api/profiles/${encodeURIComponent(profile.id)}/member-view`);
      const mapped = toMatrimonialProfile(detail);
      setSelectedProfile((current) => current?.id === profile.id ? mapped : current);
    } catch (error) {
      setSelectedProfile(null);
      showToast('Could not load full biodata', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setSelectedProfileLoading(false);
    }
  };

  const handleAcceptProposal = async (proposalId: string) => {
    try {
      const updated = await updateProposalStatus(proposalId, { status: 'accepted' });
      setProposals((prev) => prev.map((p) => (p.id === proposalId ? toProposalItem(updated, dashboardProfiles) : p)));
      showToast('Proposal Accepted', 'Guardian contact and verified phone numbers are now unlocked.', 'success');
    } catch (error) {
      showToast('Proposal update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const handleDeclineProposal = async (proposalId: string) => {
    try {
      const updated = await updateProposalStatus(proposalId, { status: 'rejected' });
      setProposals((prev) => prev.map((p) => (p.id === proposalId ? toProposalItem(updated, dashboardProfiles) : p)));
      showToast('Proposal Declined', 'Proposal has been politely declined.', 'info');
    } catch (error) {
      showToast('Proposal update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  // Shortlist toggle
  const handleToggleShortlist = (profileId: string) => {
    void profileId;
    showToast('Shortlist unavailable', 'Shortlist persistence is not enabled for this account yet.', 'info');
  };

  // Website approval: 'active' shows a completed biodata publicly, 'rejected' hides it.
  const handleSetProfileApproval = async (profile: MatrimonialProfile, status: 'active' | 'rejected'): Promise<void> => {
    const saved = await updateAdminProfileStatus(profile.userId, { status });
    queryClient.setQueriesData<Awaited<ReturnType<typeof listAdminProfiles>>['items']>(
      { queryKey: ['staff-candidate-registrations'] },
      (previous) => previous?.map((item) => item.id === saved.id ? { ...item, status: saved.status, updatedAt: saved.updatedAt } : item),
    );
    void queryClient.invalidateQueries({ queryKey: getListPublicProfilesQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
  };

  // Admin Verification
  const handleVerifyProfile = async (profileId: string) => {
    const profile = allProfiles.find((item) => item.profileId === profileId);
    if (!profile) return;
    try {
      const updated = await updateAdminProfileStatus(profile.userId, { status: 'active' });
      setAllProfiles((prev) => prev.map((p) => p.id === profile.id ? toMatrimonialProfile(updated) : p));
      void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
    } catch (error) {
      showToast('Verification failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const handleRejectProfile = async (profileId: string) => {
    const profile = allProfiles.find((item) => item.profileId === profileId);
    if (!profile) return;
    try {
      const updated = await updateAdminProfileStatus(profile.userId, { status: 'rejected' });
      setAllProfiles((prev) => prev.map((p) => p.id === profile.id ? toMatrimonialProfile(updated) : p));
      void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
    } catch (error) {
      showToast('Profile rejection failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  // Update profile from user dashboard
  const handleUpdateProfile = async (updated: MatrimonialProfile) => {
    try {
      const saved = await updateProfile(updated.id, toApiProfileInput(updated));
      const mapped = toMatrimonialProfile(saved);
      setAllProfiles((prev) => prev.map((p) => (p.id === updated.id ? mapped : p)));
      void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
      if (currentUser) setCurrentUser((prev) => (prev ? { ...prev, name: mapped.name } : prev));
      showToast('Profile updated', 'Your biodata changes have been saved.', 'success');
    } catch (error) {
      showToast('Profile update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const handleRefreshStaffProfiles = async () => {
    const [profilesResult, summaryResult] = await Promise.all([
      adminProfilesQuery.refetch(),
      dashboardSummaryQuery.refetch(),
    ]);
    if (profilesResult.error) throw profilesResult.error;
    if (summaryResult.error) throw summaryResult.error;
  };

  const handleRefreshDashboardSummary = async () => {
    const result = await dashboardSummaryQuery.refetch();
    if (result.error) throw result.error;
  };

  const handleRefreshStaffUsers = async () => {
    const result = await adminUsersQuery.refetch();
    if (result.error) throw result.error;
  };

  const handleDeletePendingProfile = async (profileId: string) => {
    await deleteAdminProfileMutation.mutateAsync({ profileId });
    void queryClient.invalidateQueries({ queryKey: ['staff-candidate-registrations'] });
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
  };

  const handleUpdateFullProfile = async (updated: MatrimonialProfile) => {
    const saved = await updateProfile(updated.id, toApiProfileInput(updated, true));
    queryClient.setQueriesData<Awaited<ReturnType<typeof listAdminProfiles>>['items']>(
      { queryKey: ['staff-candidate-registrations'] },
      (previous) => previous?.map((item) => item.id === saved.id ? saved : item),
    );
    void queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getListPublicProfilesQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
  };

  const handleTransferProfile = async (profile: MatrimonialProfile) => {
    try {
      const saved = await completeRegistration(profile.id);
      queryClient.setQueriesData<Awaited<ReturnType<typeof listAdminProfiles>>['items']>(
        { queryKey: ['staff-candidate-registrations'] },
        (previous) => previous?.map((item) => item.id === saved.id ? saved : item),
      );
      void queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
      void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
      showToast('Registration completed', `${profile.name} has moved to Free user. Public approval remains separate.`, 'success');
    } catch (error) {
      showToast('Transfer could not finish', error instanceof Error ? error.message : 'Please refresh and try again.', 'error');
      throw error;
    }
  };

  const handleAssignProfile = async (profileId: string, adminId: string, adminName: string) => {
    const profile = [...allProfiles, ...pendingProfiles].find((item) => item.profileId === profileId);
    if (!profile) throw new Error('Profile not found. Refresh the list before assigning.');
    const saved = await updateProfile(profile.id, {
      expectedUpdatedAt: profile.updatedAt,
      payload: { assignedAdminId: adminId, assignedAdminName: adminId ? adminName : '' },
    });
    queryClient.setQueriesData<Awaited<ReturnType<typeof listAdminProfiles>>['items']>(
      { queryKey: ['staff-candidate-registrations'] },
      (previous) => previous?.map((item) => item.id === saved.id ? saved : item),
    );
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
  };

  const handleAssignProfileToMe = async (profile: MatrimonialProfile): Promise<MatrimonialProfile> => {
    const saved = await assignProfileToMe(profile.userId);
    const mapped = toMatrimonialProfile(saved);
    setAllProfiles((previous) => previous.map((item) => (item.id === mapped.id ? mapped : item)));
    queryClient.setQueriesData<Awaited<ReturnType<typeof listAdminProfiles>>['items']>(
      { queryKey: ['staff-candidate-registrations'] },
      (previous) => previous?.map((item) => item.id === saved.id ? saved : item),
    );
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
    return mapped;
  };

  const handleUpdateAccount = async (updated: UserAccount): Promise<UserAccount> => {
    const saved = await updateAdminUserStatus(updated.id, { status: updated.status });
    const mapped = toUserAccount(saved, updated.membershipPlan);
    setAllUsers((prev) => prev.map((user) => (user.id === mapped.id ? mapped : user)));
    if (currentUser?.id === mapped.id) setCurrentUser(mapped);
    showToast('Account status saved', `${mapped.name}'s account is now ${mapped.status}.`, 'success');
    return mapped;
  };

  const handleAssignUserRole = async (userId: string, role: UserAccount['role']): Promise<UserAccount> => {
    const apiRole = role === 'super_admin' ? 'superadmin' : role;
    if (apiRole === 'guest') throw new Error('Invalid account role');
    const saved = await assignUserRole(userId, { role: apiRole });
    const existing = allUsers.find((user) => user.id === userId);
    const mapped = toUserAccount(saved, existing?.membershipPlan);
    setAllUsers((prev) => prev.map((user) => (user.id === mapped.id ? mapped : user)));
    if (currentUser?.id === mapped.id) setCurrentUser(mapped);
    showToast('Role saved', `${mapped.name} is now ${mapped.role === 'super_admin' ? 'super admin' : mapped.role}.`, 'success');
    return mapped;
  };

  const handleAssignMembership = async (userId: string, planId: UserAccount['membershipPlan']): Promise<UserAccount> => {
    const savedMembership = await assignAdminMembership(userId, { planId });
    const existing = allUsers.find((user) => user.id === userId);
    const profile = allProfiles.find((item) => item.userId === userId);
    if (!existing && !profile) {
      throw new Error('The plan was saved, but the account is not in the current list. Refresh the Super Admin data.');
    }
    const account = existing ?? {
      id: userId,
      name: profile!.name,
      email: profile!.email || '',
      role: 'user' as const,
      phone: profile!.phone || '',
      avatar: profile!.avatar || '',
      membershipPlan: 'free' as const,
      createdAt: profile!.createdAt || profile!.registeredDate,
      status: 'active' as const,
    };
    const updated = {
      ...account,
      membershipPlan: savedMembership.planId as UserAccount['membershipPlan'],
      canViewAllProfiles: savedMembership.planId !== 'free' && savedMembership.canViewAllProfiles,
    };
    setAllUsers((prev) => [updated, ...prev.filter((user) => user.id !== userId)]);
    if (currentUser?.id === userId) setCurrentUser(updated);
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey({ page: 1, pageSize: 100 }) });
    void queryClient.invalidateQueries({ queryKey: getListAdminPaidUsersQueryKey() });
    showToast('Membership saved', `${updated.name} now has the ${savedMembership.planId} plan.`, 'success');
    return updated;
  };

  const handleTransferToPaid = async (
    userId: string,
    planId: UserAccount['membershipPlan'],
    canViewAllProfiles: boolean,
  ): Promise<void> => {
    if (planId === 'free') throw new Error('Choose a paid package.');
    const membership = await transferAdminUserToPaid(userId, { planId, canViewAllProfiles });
    const existing = allUsers.find((user) => user.id === userId);
    const profile = allProfiles.find((item) => item.userId === userId);
    const account = existing ?? (profile ? {
      id: userId,
      name: profile.name,
      email: profile.email || '',
      role: 'user' as const,
      phone: profile.phone || '',
      avatar: profile.avatar || '',
      membershipPlan: 'free' as const,
      canViewAllProfiles: false,
      createdAt: profile.createdAt || profile.registeredDate,
      status: 'active' as const,
    } : null);
    if (account) {
      const updated = {
        ...account,
        membershipPlan: membership.planId as UserAccount['membershipPlan'],
        canViewAllProfiles: membership.canViewAllProfiles,
      };
      setAllUsers((prev) => [updated, ...prev.filter((user) => user.id !== userId)]);
      if (currentUser?.id === userId) setCurrentUser(updated);
    }
    void queryClient.invalidateQueries({ queryKey: getGetAdminDashboardSummaryQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey({ page: 1, pageSize: 100 }) });
    void queryClient.invalidateQueries({ queryKey: getListAdminPaidUsersQueryKey() });
    showToast('Transfer complete', `The ${membership.planId} package is now active for this account.`, 'success');
  };

  const handleCreateAdminAccount = async (account: UserAccount, password: string): Promise<UserAccount> => {
    const saved = await createAdminAccountMutation.mutateAsync({
      data: {
        name: account.name,
        email: account.email,
        phone: account.phone,
        password,
        imageUrl: account.avatar,
        role: account.role === 'super_admin' ? 'superadmin' : 'admin',
      },
    });
    const mapped = toUserAccount(saved as any, 'special');
    setAllUsers((previous) => [mapped, ...previous.filter((user) => user.id !== mapped.id)]);
    return mapped;
  };

  const handleEditAdminAccount = async (account: UserAccount, password?: string): Promise<UserAccount> => {
    const saved = await updateAdminAccount(account.id, {
      name: account.name,
      email: account.email,
      phone: account.phone,
      imageUrl: account.avatar,
      role: account.role === 'super_admin' ? 'superadmin' : account.role as 'admin' | 'superadmin',
      status: account.status === 'suspended' ? 'suspended' : 'active',
      ...(password ? { password } : {}),
    });
    const mapped = toUserAccount(saved, account.membershipPlan);
    setAllUsers((previous) =>
      Array.from(
        new Map(
          previous
            .map((user) => (user.id === mapped.id ? mapped : user))
            .map((user) => [user.id, user] as const)
        ).values()
      )
    );
    if (currentUser?.id === mapped.id) setCurrentUser(mapped);
    return mapped;
  };

  const handleUpdateSiteSettings = async (newSettings: SiteSettings): Promise<boolean> => {
    if (!siteSettingsQuery.data) {
      // Without the live values the form only holds built-in defaults.
      showToast('Settings are still loading', 'Nothing was changed. Please wait a moment and save again.', 'error');
      void siteSettingsQuery.refetch();
      return false;
    }
    try {
      // Send only what changed, so another admin's newer setting is not overwritten.
      const current = siteSettings as unknown as Record<string, unknown>;
      const changes = Object.fromEntries(
        Object.entries(newSettings as unknown as Record<string, unknown>)
          .filter(([key, value]) => value !== undefined && JSON.stringify(value) !== JSON.stringify(current[key])),
      );
      if (Object.keys(changes).length === 0) {
        showToast('Nothing to save', 'These settings are already live.', 'info');
        return true;
      }
      const saved = await updateSiteSettings(changes);
      queryClient.setQueryData(getGetSiteSettingsQueryKey(), saved);
      setSiteSettings(toSiteSettings(saved));
      showToast('Site settings saved', 'The latest settings are now live.', 'success');
      return true;
    } catch (error) {
      showToast('Settings update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
      return false;
    }
  };

  const handleSelectPlan = async (plan: MembershipPlan, billing: EpsBillingDetails): Promise<void> => {
    if (!currentUser || currentRole === 'guest') {
      setIsLoginOpen(true);
      return;
    }
    if (currentRole !== 'user') {
      showToast('Member accounts only', 'Admin accounts cannot buy a membership package.', 'info');
      return;
    }
    try {
      const result = await customFetch<{ checkoutUrl: string }>('/api/payments/eps/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, billing }),
      });
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      showToast(
        'পেমেন্ট অপশন খোলা যাচ্ছে না',
        'আপনার মেম্বারশিপ চালু হয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন; সমস্যা থাকলে সহায়তা কেন্দ্রে যোগাযোগ করুন।',
        'error',
      );
      throw error;
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get('payment');
    if (!result) return;
    const invoice = params.get('invoice');
    const reference = invoice ? ` (Invoice ${invoice})` : '';
    if (result === 'success') {
      showToast('পেমেন্ট সফল হয়েছে', `আপনার প্যাকেজ চালু হয়েছে${reference}।`, 'success');
      void queryClient.invalidateQueries({ queryKey: getGetCurrentMembershipQueryKey() });
      void queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    } else if (result === 'cancelled') {
      showToast('পেমেন্ট বাতিল হয়েছে', 'কোনো টাকা কাটা হয়নি। চাইলে আবার চেষ্টা করুন।', 'info');
    } else if (result === 'pending') {
      showToast('পেমেন্ট যাচাই হচ্ছে', `লেনদেন সম্পন্ন হয়ে থাকলে যাচাই শেষে প্যাকেজ চালু হবে। সমস্যা হলে হেল্পলাইনে জানান${reference}।`, 'info');
    } else {
      showToast('পেমেন্ট সম্পন্ন হয়নি', `আবার চেষ্টা করুন অথবা হেল্পলাইনে যোগাযোগ করুন${reference}।`, 'error');
    }
    params.delete('payment');
    params.delete('invoice');
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    );
    // Process the return status once when the app loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hero search trigger
  const handleHeroSearch = (filters: { gender: string; minAge: number; maxAge: number; country: string }) => {
    if (!currentUser || currentRole === 'guest') {
      setIsLoginOpen(true);
      showToast('Login Mandatory', 'বায়োডাটা অনুসন্ধান করতে দয়া করে প্রথমে লগইন করুন।', 'info');
      return;
    }
    setHeroSearchFilters({
      gender: filters.gender,
      country: filters.country,
      minAge: filters.minAge,
      maxAge: filters.maxAge,
    });
    setActiveTab('profiles');
    setTimeout(() => {
      document.getElementById('profiles-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleManualProfileSearch = (query: string) => {
    setManualSearchQuery(query);
    if (!currentUser || currentRole === 'guest') {
      setIsLoginOpen(true);
      showToast('Login Mandatory', 'বায়োডাটা অনুসন্ধান করতে দয়া করে প্রথমে লগইন করুন।', 'info');
      return;
    }
    setIsRegisterOpen(false);
    setActiveTab('profiles');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // Select country category from banner
  const handleSelectCountryCategory = (countryName: string) => {
    setHeroSearchFilters((prev) => ({ ...prev, country: countryName }));
    setActiveTab('profiles');
    setTimeout(() => {
      document.getElementById('profiles-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // User's own profile
  const ownApiProfile = myProfileQuery.data ? toMatrimonialProfile(myProfileQuery.data) : null;
  const userProfile = currentUser
    ? allProfiles.find((p) => p.userId === currentUser.id && p.registrationStatus !== 'draft') ??
      (ownApiProfile && ownApiProfile.registrationStatus !== 'draft' ? ownApiProfile : undefined)
    : allProfiles[0];

  const sentProposalIds = proposals
    .filter((p) => userProfile && p.senderProfileId === userProfile.profileId && p.status === 'pending')
    .map((p) => p.receiverProfileId);

  // Home Page 3 Featured Profiles (Controlled by Super Admin Site Management)
  const homeFeaturedProfiles = React.useMemo(() => {
    const selectedRealProfiles = allProfiles
      .filter((profile) =>
        profile.isFeatured &&
        profile.photoPrivacy === 'Public' &&
        profile.registrationStatus === 'completed' &&
        !profile.isPreview,
      )
      .slice(0, 3);
    if (siteSettings?.featuredDisplayMode === 'real') {
      return selectedRealProfiles;
    }
    const configuredPreviews = (siteSettings?.featuredProfiles?.length
      ? siteSettings.featuredProfiles
      : DEFAULT_FEATURED_PROFILE_PREVIEWS)
      .filter((profile) => profile.name.trim() || profile.avatar.trim());
    return configuredPreviews.slice(0, 3).map(toHomepageFeaturedPreview);
  }, [allProfiles, siteSettings?.featuredDisplayMode, siteSettings?.featuredProfiles]);

  // Auto-scroll on tab change or registration open
  useEffect(() => {
    if (activeTab === 'about' && (pendingAboutSection || window.location.hash)) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab, isRegisterOpen, pendingAboutSection]);

  // Check if current view is Super Admin web view
  const isSuperAdminView = activeTab === 'super_admin' || activeTab.startsWith('superadmin');
  const isStaffViewer = currentRole === 'admin' || currentRole === 'superadmin' || currentRole === 'super_admin';
  useEffect(() => {
    if (isStaffViewer && activeTab === 'membership') {
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeTab, isStaffViewer]);
  // Dashboards render their own CRM-style sidebar + header, so the public
  // website navbar and mobile bottom bar are hidden while one is open.
  const staffDashboardTabs = ['admin', 'admin-dashboard', 'admin-users', 'admin-my-assign', 'admin-account',
    'super_admin', 'superadmin', 'superadmin-dashboard', 'superadmin-users', 'superadmin-admins'];
  const userDashboardTabs = ['dashboard', 'account', 'user-dashboard', 'user-proposals', 'user-edit-profile'];
  const isDashboardView = !isRegisterOpen && !!currentUser && (
    staffDashboardTabs.includes(activeTab) || (!!userProfile && userDashboardTabs.includes(activeTab))
  );
  const usesPremiumPageBackground = !isRegisterOpen && (activeTab === 'membership' || activeTab === 'stories');
  const isPublicSiteView = !isDashboardView && !isSuperAdminView;
  const goToWebsite = () => {
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <HomeLangProvider design={siteSettings.homepageDesign}>
    <div className={`${isPublicSiteView ? 'public-brand-theme ' : ''}min-h-screen ${usesPremiumPageBackground ? 'brand-premium-page-background' : isRegisterOpen ? 'bg-[#FAF9F6]' : 'bg-[#f4f6fb]'} text-slate-900 flex flex-col font-sans selection:bg-rose-100 selection:text-[#D91B2B] ${activeTab === 'home' && !isRegisterOpen ? 'homepage-site' : ''} ${isRegisterOpen ? 'registration-page-app' : ''} ${(activeTab === 'profiles' || activeTab === 'profile') && !isRegisterOpen ? 'profile-directory-app' : ''} ${isRegisterOpen || isSuperAdminView || isDashboardView ? 'pb-0' : 'pb-16 lg:pb-0'}`}>
      {activeTab !== 'home' && (
        <BrandPreloader routeKey={`${activeTab}:${isRegisterOpen ? 'register' : 'view'}`} />
      )}
      {/* Global Navbar (hidden inside dashboards, which have their own sidebar) */}
      {!isDashboardView && <Navbar
        variant={activeTab === 'home' && !isRegisterOpen && siteSettings.homepageDesign?.newTopBar !== false
          ? 'home-v2'
          : (activeTab === 'profiles' || activeTab === 'profile') && !isRegisterOpen
            ? 'profile-v2'
            : 'default'}
        currentRole={currentRole}
        currentUser={profileViewer}
        activeTab={isRegisterOpen ? '' : activeTab}
        isRegisterOpen={isRegisterOpen}
        onLoginIntent={preloadLoginModal}
        onRegisterIntent={preloadRegistrationFlow}
        profileSearchQuery={manualSearchQuery}
        onProfileSearchSubmit={handleManualProfileSearch}
        onTabChange={(tab) => {
          setIsRegisterOpen(false);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        onNavigate={(tab) => {
          setIsRegisterOpen(false);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        onOpenLogin={() => {
          setIsRegisterOpen(false);
          setIsLoginOpen(true);
        }}
        onOpenRegister={() => {
          setIsRegisterOpen(true);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        onLogout={() => {
          setIsRegisterOpen(false);
          handleLogout();
        }}
        receivedProposalsCount={userProfile ? proposals.filter((p) => p.receiverProfileId === userProfile.profileId && p.status === 'pending').length : 0}
      />}

      {/* 3. Main Content Views */}
      <main className={`flex-1 ${isDashboardView ? 'pb-0' : activeTab === 'home' && !isRegisterOpen ? '-mt-20 pb-0' : 'pb-20 lg:pb-0'}`}>
        {apiError && (
          <div className="relative z-30 mx-auto mt-2 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800">
            {apiError}
          </div>
        )}
        {isRegisterOpen ? (
          <React.Suspense fallback={<BrandLoader label="Loading registration…" className="min-h-[65vh]" />}>
          <RegistrationFlow
            onCancel={() => {
              setIsRegisterOpen(false);
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onComplete={handleRegisterComplete}
            onAlreadyCompleted={handleAlreadyCompletedRegistration}
            optionCategories={optionCategories}
          />
          </React.Suspense>
        ) : (
          <React.Suspense fallback={<BrandLoader label="Loading page…" className="min-h-screen" />}>
            {/* VIEW: Public Homepage */}
            {activeTab === 'home' && (
              <div className="homepage-flow space-y-0">
                <HeroV2
                  onSearch={handleHeroSearch}
                  onOpenRegister={() => setIsRegisterOpen(true)}
                  onRegisterIntent={preloadRegistrationFlow}
                  isLoggedIn={!!currentUser && currentRole !== 'guest'}
                  isSiteSettingsLoading={!homepageHeroSettings}
                  siteSettings={homepageHeroSettings}
                />
                {!isStaffViewer && <HomePromoBanner promotion={siteSettings.homePromoBanner} />}
                <HomeStoryIntro
                  onOpenRegister={() => setIsRegisterOpen(true)}
                  onOpenLogin={() => {
                    setIsRegisterOpen(false);
                    setIsLoginOpen(true);
                  }}
                  onLoginIntent={preloadLoginModal}
                  featuredProfilesSlot={
                    <ProfileDiscovery
                      profiles={homeFeaturedProfiles}
                      onSelectProfile={() => setIsRegisterOpen(true)}
                      onToggleShortlist={handleToggleShortlist}
                      shortlistedIds={shortlistedIds}
                      initialGenderFilter={heroSearchFilters.gender}
                      initialCountryFilter={heroSearchFilters.country}
                      isHomePage={true}
                      siteSettings={siteSettings}
                      onHomeProfileAction={() => setIsRegisterOpen(true)}
                      onViewMore={() => {
                        setActiveTab('profiles');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  }
                />
                <DeferredHomeSection minHeight={240} label="Loading communities…" tone="white" cards={0} rootMargin="220px 0px">
                  <HomeCountriesRibbon />
                </DeferredHomeSection>
                <DeferredHomeSection minHeight={520} label="Loading countries…" tone="mist" cards={3} rootMargin="240px 0px">
                  <React.Suspense fallback={<HomeSectionPlaceholder minHeight={520} label="Loading countries…" tone="mist" cards={3} />}>
                    <CountryCategoriesSection
                      onSelectCountry={handleSelectCountryCategory}
                      siteSettings={siteSettings}
                    />
                  </React.Suspense>
                </DeferredHomeSection>
                <DeferredHomeSection anchorId="hv2-how" minHeight={620} label="Loading journey…" tone="white" cards={3} rootMargin="240px 0px">
                  <HomeJourney onOpenRegister={() => setIsRegisterOpen(true)} />
                </DeferredHomeSection>
                {isSignedInMember && currentUser && (
                  <DeferredHomeSection
                    minHeight={500}
                    label="Loading membership plans…"
                    tone="mist"
                    cards={3}
                    rootMargin="280px 0px"
                    onEnter={() => setHomeMembershipReached(true)}
                  >
                    <React.Suspense fallback={<HomeSectionPlaceholder minHeight={500} label="Loading membership plans…" tone="mist" cards={3} />}>
                      <MembershipSection
                        currentPlanId={currentUser?.membershipPlan || 'free'}
                        onSelectPlan={handleSelectPlan}
                        isLoggedIn={!!currentUser}
                        currentUser={currentUser}
                        userProfile={userProfile}
                        onOpenLogin={() => setIsLoginOpen(true)}
                        onOpenRegister={() => setIsRegisterOpen(true)}
                        plans={membershipPlans}
                        siteSettings={siteSettings}
                        isLoading={membershipPlansQuery.isLoading}
                        plansLoadError={membershipPlansQuery.isError}
                      />
                    </React.Suspense>
                  </DeferredHomeSection>
                )}
                <DeferredHomeSection minHeight={520} label="Loading matchmaking services…" tone="white" cards={3} rootMargin="240px 0px">
                  <React.Suspense fallback={<HomeSectionPlaceholder minHeight={520} label="Loading matchmaking services…" tone="white" cards={3} />}>
                    <MatchmakingServicesSection
                      onOpenRegister={() => setIsRegisterOpen(true)}
                    />
                  </React.Suspense>
                </DeferredHomeSection>
                <DeferredHomeSection minHeight={600} label="Loading success stories…" tone="mist" cards={3} rootMargin="240px 0px">
                  <React.Suspense fallback={<HomeSectionPlaceholder minHeight={600} label="Loading success stories…" tone="mist" cards={3} />}>
                    <SuccessStoriesSection
                      onOpenRegister={() => setIsRegisterOpen(true)}
                      onViewAll={() => {
                        setActiveTab('stories');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  </React.Suspense>
                </DeferredHomeSection>
                <DeferredHomeSection minHeight={420} label="Loading FAQ…" tone="white" cards={2} rootMargin="220px 0px">
                  <HomeClosing onOpenRegister={() => setIsRegisterOpen(true)} />
                </DeferredHomeSection>
                <HomeV2Motion />
              </div>
            )}

            {/* VIEW: Profiles Directory */}
            {(activeTab === 'profiles' || activeTab === 'profile') && (
              meQuery.data?.role === 'user' && !hasPaidProfileDirectoryAccess ? (
                membershipQuery.isFetching || !membershipQuery.data ? (
                  <BrandLoader compact label="Checking membership access…" className="mx-auto my-16 max-w-md" />
                ) : (
                  <FreeUserRestrictedProfileView
                    currentUser={currentUser}
                    onOpenUpgrade={() => {
                      setActiveTab('membership');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                )
              ) : (
                <ProfileDiscovery
                  profiles={directoryProfiles}
                  isLoading={directoryIsFetching}
                  onSelectProfile={(p) => void handleSelectDirectoryProfile(p)}
                  onToggleShortlist={handleToggleShortlist}
                  shortlistedIds={shortlistedIds}
                  initialGenderFilter={heroSearchFilters.gender}
                  initialCountryFilter={heroSearchFilters.country}
                  initialMinAge={heroSearchFilters.minAge}
                  initialMaxAge={heroSearchFilters.maxAge}
                  initialSearchTerm={manualSearchQuery}
                  onSearchTermChange={setManualSearchQuery}
                  directoryPage={directoryPage}
                  directoryPageSize={directoryPageSize}
                  directoryTotal={directoryTotal}
                  onDirectoryFiltersChange={handleDirectoryFiltersChange}
                  filterOptions={directoryFilterOptions}
                  isStaffView={isStaff}
                  onDirectoryPageChange={(page) => setDirectoryPage(page)}
                  onDirectoryPageSizeChange={(pageSize) => {
                    setDirectoryPageSize(pageSize);
                    setDirectoryPage(1);
                  }}
                />
              )
            )}

            {/* VIEW: Facebook Timeline Style Review Feed */}
            {(activeTab === 'review' || activeTab === 'services') && (
              <ReviewTimeline
                currentRole={currentRole}
                currentUser={currentUser}
                onOpenLogin={() => setIsLoginOpen(true)}
                onOpenRegister={() => setIsRegisterOpen(true)}
              />
            )}

            {/* VIEW: Membership & Pricing */}
            {activeTab === 'membership' && (
              !isAuthLoaded || (isSignedIn && !meQuery.data) ? (
                <BrandLoader compact label="Checking account status…" className="mx-auto my-20 max-w-md" />
              ) : isStaffViewer ? null : !isSignedIn || currentRole !== 'user' ? (
                <MembershipGuestGate
                  onRegister={() => {
                    setIsRegisterOpen(true);
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  onLogin={() => setIsLoginOpen(true)}
                />
              ) : (
                <MembershipSection
                  currentPlanId={currentUser?.membershipPlan || 'free'}
                  onSelectPlan={handleSelectPlan}
                  isLoggedIn={!!currentUser}
                  currentUser={currentUser}
                  userProfile={userProfile}
                  onOpenLogin={() => setIsLoginOpen(true)}
                  onOpenRegister={() => setIsRegisterOpen(true)}
                  plans={membershipPlans}
                  isLoading={membershipPlansQuery.isLoading}
                  plansLoadError={membershipPlansQuery.isError}
                  isStandalone
                />
              )
            )}

            {/* VIEW: Success Stories */}
            {activeTab === 'stories' && (
              <SuccessStoriesSection
                onOpenRegister={() => setIsRegisterOpen(true)}
                isFullView={true}
                onBackToHome={() => {
                  setActiveTab('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'about' && (
              <AboutPage
                onOpenRegister={() => {
                  setIsRegisterOpen(true);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                initialSection={pendingAboutSection}
                onInitialSectionHandled={() => setPendingAboutSection(null)}
              />
            )}

            {/* VIEW: User Dashboard / My Account (Role 2) */}
            {(activeTab === 'dashboard' ||
              activeTab === 'account' ||
              activeTab === 'user-dashboard' ||
              activeTab === 'user-proposals' ||
              activeTab === 'user-edit-profile') &&
              currentUser && userProfile && (
                <UserDashboard
                  currentUser={currentUser}
                  myProfile={userProfile}
                  proposals={proposals}
                  allProfiles={dashboardProfiles}
                  initialTab={
                    activeTab === 'user-proposals'
                      ? 'proposals'
                      : activeTab === 'user-edit-profile'
                      ? 'edit-profile'
                      : 'overview'
                  }
                  onUpdateProfile={handleUpdateProfile}
                  onOpenUpgrade={() => setActiveTab('membership')}
                  onViewProfile={(p) => setSelectedProfile(p)}
                  onAcceptProposal={handleAcceptProposal}
                  onDeclineProposal={handleDeclineProposal}
                  siteSettings={siteSettings}
                  onLogout={() => void handleLogout()}
                  onVisitWebsite={goToWebsite}
                  onBrowseProfiles={() => {
                    setActiveTab('profiles');
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                />
              )}

            {currentUser && !userProfile && currentRole === 'user' && activeTab === 'dashboard' && (
              <div className="min-h-[55vh] flex items-center justify-center px-4 py-12">
                <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">Complete your biodata</h2>
                  <p className="mt-2 text-sm text-slate-600">Your account is ready. Finish your four-step matrimonial profile to access your dashboard.</p>
                  <button type="button" onClick={() => setIsRegisterOpen(true)} className="mt-5 rounded-xl bg-[#D91B2B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#b91422]">Complete Registration</button>
                </div>
              </div>
            )}

            {/* VIEW: Admin Dashboard (Role 3) */}
            {(activeTab === 'admin' ||
              activeTab === 'admin-dashboard' ||
              activeTab === 'admin-users' ||
              activeTab === 'admin-my-assign' ||
              activeTab === 'admin-account') &&
              currentUser && (
                <AdminAccessDashboard
                  currentAdmin={currentUser}
                  allUsers={allUsers}
                  allProfiles={allProfiles}
                  pendingProfiles={pendingProfiles}
                  onUpdateProfile={handleUpdateFullProfile}
                  onTransferProfile={handleTransferProfile}
                  onRefreshProfiles={handleRefreshStaffProfiles}
                  onVerifyProfile={handleVerifyProfile}
                  onViewProfile={(p) => setSelectedProfile(p)}
                  onAssignToMe={handleAssignProfileToMe}
                  onEditOwnAccount={handleEditAdminAccount}
                  onLogout={() => void handleLogout()}
                  onVisitWebsite={goToWebsite}
                  optionCategories={optionCategories}
                  dashboardSummary={dashboardSummaryQuery.data}
                  dashboardSummaryUpdatedAt={dashboardSummaryQuery.dataUpdatedAt}
                  isLoadingDashboardSummary={dashboardSummaryQuery.isPending}
                  dashboardSummaryError={dashboardSummaryQuery.isError}
                  onRefreshDashboardSummary={handleRefreshDashboardSummary}
                  onRequestProfiles={() => setStaffProfilesRequested(true)}
                  onRequestUsers={() => setStaffUsersRequested(true)}
                  isLoadingProfiles={adminProfilesQuery.isPending}
                  profilesError={adminProfilesQuery.isError}
                  isLoadingUsers={adminUsersQuery.isPending}
                />
              )}

            {/* VIEW: Super Admin Dashboard (Role 4) */}
            {(activeTab === 'super_admin' ||
              activeTab === 'superadmin' ||
              activeTab === 'superadmin-dashboard' ||
              activeTab === 'superadmin-users' ||
              activeTab === 'superadmin-admins') &&
              currentUser && (
                <SuperAdminDashboard
                  currentSuperAdmin={currentUser}
                  allUsers={allUsers}
                  allProfiles={allProfiles}
                  siteSettings={siteSettings}
                  pendingProfiles={pendingProfiles}
                  isLoadingProfiles={adminProfilesQuery.isPending}
                  profilesError={adminProfilesQuery.isError}
                  lastSyncedAt={adminProfilesQuery.dataUpdatedAt}
                  onTransferProfile={handleTransferProfile}
                  onDeletePendingProfile={handleDeletePendingProfile}
                  onRefreshProfiles={handleRefreshStaffProfiles}
                  onVerifyProfile={handleVerifyProfile}
                  onRejectProfile={handleRejectProfile}
                  onSetProfileApproval={handleSetProfileApproval}
                  onViewProfile={(p) => setSelectedProfile(p)}
                  onUpdateProfile={handleUpdateFullProfile}
                  onAssignProfile={handleAssignProfile}
                  onUpdateAccount={handleUpdateAccount}
                  onAssignUserRole={handleAssignUserRole}
                  onAssignMembership={handleAssignMembership}
                  onTransferToPaid={handleTransferToPaid}
                  onCreateAccount={handleCreateAdminAccount}
                  onEditAccount={handleEditAdminAccount}
                  onUpdateSiteSettings={handleUpdateSiteSettings}
                  onLogout={() => void handleLogout()}
                  onVisitWebsite={goToWebsite}
                  optionCategories={optionCategories}
                  dashboardSummary={dashboardSummaryQuery.data}
                  dashboardSummaryUpdatedAt={dashboardSummaryQuery.dataUpdatedAt}
                  isLoadingDashboardSummary={dashboardSummaryQuery.isPending}
                  dashboardSummaryError={dashboardSummaryQuery.isError}
                  onRefreshDashboardSummary={handleRefreshDashboardSummary}
                  onRequestProfiles={() => setStaffProfilesRequested(true)}
                  onRequestUsers={() => setStaffUsersRequested(true)}
                  onRefreshUsers={handleRefreshStaffUsers}
                  isLoadingUsers={adminUsersQuery.isPending}
                  usersError={adminUsersQuery.isError}
                />
              )}
          </React.Suspense>
        )}
      </main>

      {/* 4. Global Footer (Only visible on Home page, hidden on other pages) */}
      {activeTab === 'home' && !isRegisterOpen && (
        <Footer
          onNavigate={(tab) => {
            setPendingAboutSection(null);
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenTerms={() => {
            setPendingAboutSection('terms');
            setActiveTab('about');
          }}
          onOpenRegister={() => setIsRegisterOpen(true)}
          siteSettings={siteSettings}
          showMembershipLink={Boolean(isSignedIn && currentUser && currentRole === 'user')}
        />
      )}

      {/* 5. Login Modal */}
      {isLoginOpen && (
      <React.Suspense fallback={<BrandOverlayLoader label="Loading sign-in…" />}>
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onOpenRegister={() => {
          setIsLoginOpen(false);
          setIsRegisterOpen(true);
        }}
      />
      </React.Suspense>
      )}

      {/* 6. Matrimonial Profile Detail Modal */}
      {selectedProfile && (
      <React.Suspense fallback={<BrandOverlayLoader label="Loading profile…" />}>
      <ProfileDetailModal
        profile={selectedProfile}
        isOpen={!!selectedProfile}
        onClose={() => {
          setSelectedProfile(null);
          setSelectedProfileLoading(false);
        }}
        onSendProposal={handleSendProposal}
        onShortlist={(p) => handleToggleShortlist(p.id)}
        isShortlisted={selectedProfile ? shortlistedIds.includes(selectedProfile.id) : false}
        hasProposalSent={
          selectedProfile
            ? sentProposalIds.includes(selectedProfile.profileId)
            : false
        }
        currentUser={currentUser}
        isBiodataLoading={selectedProfileLoading}
        siteSettings={siteSettings}
        onOpenLogin={() => {
          setSelectedProfile(null);
          setIsLoginOpen(true);
        }}
        onOpenUpgrade={() => {
          setSelectedProfile(null);
          setActiveTab('membership');
        }}
      />
      </React.Suspense>
      )}

      {/* Show the announcement on site views, including signed-in dashboards, but not during login or registration. */}
      {activeTab === 'home' &&
        !isStaffViewer &&
        !isRegisterOpen &&
        !isLoginOpen &&
        siteSettings.popupAd?.enabled &&
        siteSettings.popupAd.imageUrl &&
        (() => {
          const ad = siteSettings.popupAd;
          const now = new Date();
          const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          if ((ad.startsAt && day < ad.startsAt) || (ad.endsAt && day > ad.endsAt)) return null;
          return <PopupAd key={ad.version} ad={ad} alwaysOnHome />;
        })()}

      {/* Always-visible floating EN / বাংলা language switch on public pages */}
      {!isDashboardView && !isSuperAdminView && !isRegisterOpen && !isLoginOpen && !selectedProfile && (
        <SiteLanguageToggle variant="floating" />
      )}
    </div>
    </HomeLangProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MatrimonialApp />
    </ToastProvider>
  );
}
