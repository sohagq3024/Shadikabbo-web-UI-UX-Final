export type AppView = {
  tab: string;
  registrationOpen: boolean;
  loginOpen: boolean;
};

export const DEFAULT_APP_VIEW: AppView = {
  tab: 'home',
  registrationOpen: false,
  loginOpen: false,
};

const ROUTE_TO_TAB: Record<string, string> = {
  '/': 'home',
  '/candidates': 'profiles',
  '/profiles': 'profiles',
  '/reviews': 'review',
  '/review': 'review',
  '/membership': 'membership',
  '/success-stories': 'stories',
  '/stories': 'stories',
  '/about': 'about',
  '/admin': 'admin',
  '/account': 'dashboard',
};

const TAB_TO_ROUTE: Record<string, string> = {
  home: '/',
  profiles: '/candidates',
  profile: '/candidates',
  review: '/reviews',
  services: '/reviews',
  membership: '/membership',
  stories: '/success-stories',
  about: '/about',
};

export function appViewFromPath(pathname: string): AppView | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/login') {
    return { tab: 'home', registrationOpen: false, loginOpen: true };
  }
  if (path === '/register' || path === '/registration') {
    return { tab: 'home', registrationOpen: true, loginOpen: false };
  }
  const tab = ROUTE_TO_TAB[path];
  return tab ? { tab, registrationOpen: false, loginOpen: false } : null;
}

export function appPathForView(view: AppView): string {
  if (view.loginOpen) return '/login';
  if (view.registrationOpen) return '/register';
  if (view.tab === 'admin' || view.tab.startsWith('admin-')) return '/admin';
  if (view.tab === 'super_admin' || view.tab.startsWith('superadmin')) return '/admin';
  if (['dashboard', 'account', 'user-dashboard', 'user-proposals', 'user-edit-profile'].includes(view.tab)) {
    return '/account';
  }
  return TAB_TO_ROUTE[view.tab] || '/';
}

type SeoPage = { title: string; description: string };

const CANONICAL_ORIGIN = 'https://shadikabbo.com';
const SEO_PAGES: Record<string, SeoPage> = {
  home: {
    title: 'Shadikabbo | Matrimonial Platform in Bangladesh and Abroad',
    description:
      'Find matrimonial profiles in Bangladesh and abroad with Shadikabbo. Browse biodata, explore matchmaking services, read platform reviews, and register online.',
  },
  profiles: {
    title: 'Matrimonial Profiles in Bangladesh | Shadikabbo.com',
    description:
      'Browse matrimonial profiles on Shadikabbo. Explore candidate biodata by location and personal preferences, then view profiles and connect through the platform.',
  },
  review: {
    title: 'Shadikabbo Reviews in Bangladesh | Matrimonial Platform',
    description:
      'Read reviews and updates from the Shadikabbo matrimonial community. Learn about the platform, its services, and family-focused matchmaking in Bangladesh.',
  },
  membership: {
    title: 'Membership Plans for Matrimonial Profiles | Shadikabbo',
    description:
      'Compare Shadikabbo membership plans for matrimonial profile visibility and platform features. Review the available options before choosing a plan today.',
  },
  stories: {
    title: 'Matrimonial Success Stories in Bangladesh | Shadikabbo',
    description:
      'Explore marriage and matchmaking stories shared on Shadikabbo. Read community updates and learn how families connect through the matrimonial platform.',
  },
  about: {
    title: 'About Shadikabbo | Matrimonial Service in Bangladesh',
    description:
      'Learn about Shadikabbo, established in Dhaka in 2015. Meet our leadership, discover our Uttara and Dhanmondi offices, and learn how we serve families worldwide.',
  },
  login: {
    title: 'Secure Login to Shadikabbo | Matrimonial Account Portal',
    description:
      'Sign in to your Shadikabbo account to manage matrimonial biodata, review proposals, and continue using the platform securely across your devices at any time.',
  },
  register: {
    title: 'Register Your Matrimonial Biodata Online | Shadikabbo',
    description:
      'Create a Shadikabbo account and submit your matrimonial biodata. Start registration to share your profile and explore the platform’s matchmaking services.',
  },
  admin: {
    title: 'Admin Console | Shadikabbo',
    description: 'Private staff administration area for Shadikabbo.',
  },
  account: {
    title: 'My Account | Shadikabbo',
    description: 'Private account area for Shadikabbo members.',
  },
};

function setMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function updatePageSeo(view: AppView) {
  const route = appPathForView(view);
  const pageKey = view.registrationOpen
    ? 'register'
    : view.loginOpen
      ? 'login'
      : route === '/admin'
        ? 'admin'
        : route === '/account'
          ? 'account'
          : view.tab;
  const page = SEO_PAGES[pageKey] || SEO_PAGES.home;
  const canonicalUrl = `${CANONICAL_ORIGIN}${route}`;
  const isPrivatePage = route === '/admin' || route === '/account';

  document.title = page.title;
  setMeta('meta[name="description"]', 'name', 'description', page.description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', page.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', page.description);
  setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', page.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', page.description);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;
  setMeta(
    'meta[name="robots"]',
    'name',
    'robots',
    isPrivatePage ? 'noindex, nofollow' : 'index, follow',
  );
}

export function publicRouteForTab(tab: string) {
  return TAB_TO_ROUTE[tab] || '/';
}
