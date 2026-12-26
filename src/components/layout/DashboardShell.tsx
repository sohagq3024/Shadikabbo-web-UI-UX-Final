import React, { useEffect, useState } from 'react';
import { ChevronDown, Clock, Download, Globe2, LogOut, Menu, X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { isPwaInstalled, requestPwaInstall, subscribeToInstallPrompt } from '../../pwa';

/**
 * CRM-style shell shared by the Super Admin, Admin and User dashboards.
 * Pure presentation: it never fetches or writes data. Each dashboard keeps
 * its own state and passes the active section id plus an onSelect callback.
 */
export interface ShellNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  /** Small counter shown at the end of the row (hidden while active). */
  badge?: number | string;
  /** Rendered dimmed and not clickable, e.g. features that launch later. */
  disabled?: boolean;
  children?: ShellNavItem[];
}

export interface ShellNavSection {
  label: string;
  items: ShellNavItem[];
}

interface DashboardShellProps {
  sections: ShellNavSection[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Page title shown in the top header. */
  title: string;
  /** Small caption under the logo, e.g. "Super Admin Console". */
  caption: string;
  userName: string;
  userRoleLabel: string;
  userAvatarUrl?: string;
  onLogout: () => void;
  /** Optional link back to the public website. */
  onVisitWebsite?: () => void;
  /** Show app installation controls to staff only. */
  showInstallApp?: boolean;
  /** Extra controls on the right side of the header (before the clock). */
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const BRAND_NAVY = '#1f2687';
const BRAND_RED = '#D91B2B';

function useDhakaClock(): string {
  const format = () => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
      }).format(new Date());
    } catch {
      return '';
    }
  };
  const [time, setTime] = useState(format);
  useEffect(() => {
    const id = window.setInterval(() => setTime(format()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

const DhakaClockDisplay: React.FC = React.memo(() => {
  const clock = useDhakaClock();
  if (!clock) return null;

  return (
    <div className="hidden items-center gap-1.5 rounded-full border border-[#E3E7F2] bg-[#F8FAFE] px-3 py-1.5 text-[12px] text-[#333B5C] sm:flex">
      <Clock className="h-3.5 w-3.5 shrink-0 text-[#555E7A]" />
      <span className="font-mono font-semibold tabular-nums whitespace-nowrap">{clock}</span>
      <span className="text-[10.5px] font-bold text-[#7A83A1]">BST</span>
    </div>
  );
});

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'SK';

export const DashboardShell: React.FC<DashboardShellProps> = ({
  sections,
  activeId,
  onSelect,
  title,
  caption,
  userName,
  userRoleLabel,
  userAvatarUrl,
  onLogout,
  onVisitWebsite,
  showInstallApp = false,
  headerActions,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  useEffect(() => {
    setIsInstalled(isPwaInstalled());
    const unsubscribe = subscribeToInstallPrompt(setCanInstall);
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallHelpOpen(false);
    };
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      unsubscribe();
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Close the mobile drawer with Escape and lock page scroll while it is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setDrawerOpen(false); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const select = (id: string) => {
    onSelect(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const installApp = async () => {
    if (!canInstall) {
      setInstallHelpOpen((open) => !open);
      return;
    }
    try {
      const choice = await requestPwaInstall();
      setCanInstall(false);
      if (choice === 'accepted') setIsInstalled(true);
      else if (choice === 'unavailable') setInstallHelpOpen(true);
    } catch {
      setInstallHelpOpen(true);
    }
  };

  const rowClass = (active: boolean, disabled?: boolean) =>
    `dash-press group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] cursor-pointer ${
      active
        ? 'bg-[#EEF1FA] font-bold text-[#11165A]'
        : disabled
          ? 'cursor-default text-slate-400'
          : 'font-medium text-[#333B5C] hover:bg-[#F5F7FC] hover:text-[#11165A]'
    }`;

  const iconClass = (active: boolean) =>
    `flex h-5 w-5 shrink-0 items-center justify-center transition-transform duration-150 [&>svg]:h-[17px] [&>svg]:w-[17px] ${
      active ? 'text-[#1F2687]' : 'text-[#64708F] group-hover:text-[#1F2687]'
    }`;

  const renderBadge = (item: ShellNavItem, active: boolean) => {
    if (item.badge === undefined || item.badge === '' || item.badge === 0) return null;
    const isPending = item.id === 'pending';
    return (
      <span
        className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none ${
          item.disabled
            ? 'bg-slate-100 text-slate-500'
            : isPending
              ? 'bg-[#FFF1F2] text-[#D91B2B]'
              : active
                ? 'bg-white text-[#1F2687] shadow-2xs'
                : 'bg-[#F1F4FA] text-[#475273]'
        }`}
      >
        {item.badge}
      </span>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-start justify-between gap-2 border-b border-[#EAEEF6] px-4 pb-3 pt-4">
        <div className="min-w-0">
          <BrandLogo size="sm" priority />
          <p className="mt-2 truncate text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A83A1]">{caption}</p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="dash-press rounded-lg p-1.5 text-[#555E7A] hover:bg-[#F4F6FB] hover:text-[#11165A] lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-2" aria-label={caption}>
        {sections.map((section) => (
          <div key={section.label} className="pb-1">
            <p className="px-3 pb-1.5 pt-3.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8B93B0]">{section.label}</p>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                if (!item.children?.length) {
                  const active = item.id === activeId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`tab-${item.id}`}
                      aria-current={active ? 'page' : undefined}
                      aria-disabled={item.disabled || undefined}
                      onClick={() => { if (!item.disabled) select(item.id); }}
                      className={rowClass(active, item.disabled)}
                    >
                      <span className={iconClass(active)}>{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                      {renderBadge(item, active)}
                    </button>
                  );
                }
                const childActive = item.children.some((child) => child.id === activeId);
                const isOpen = expanded === item.id || childActive;
                return (
                  <React.Fragment key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setExpanded(isOpen && !childActive ? null : item.id);
                        if (!childActive) select(item.children![0].id);
                      }}
                      className={rowClass(false)}
                    >
                      <span className={iconClass(false)}>{item.icon}</span>
                      <span className={`flex-1 truncate ${childActive ? 'font-bold text-[#1f2687]' : ''}`}>{item.label}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="ml-5 flex flex-col gap-0.5 border-l border-slate-200 pl-2">
                        {item.children.map((child) => {
                          const active = child.id === activeId;
                          return (
                            <button
                              key={child.id}
                              type="button"
                              data-testid={`tab-${child.id}`}
                              aria-current={active ? 'page' : undefined}
                              onClick={() => select(child.id)}
                              className={`${rowClass(active)} py-2 text-[13px]`}
                            >
                              <span className={iconClass(active)}>{child.icon}</span>
                              <span className="truncate">{child.label}</span>
                              {renderBadge(child, active)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ))}
        {onVisitWebsite && (
          <div className="pb-2 pt-3">
            <button type="button" onClick={() => { setDrawerOpen(false); onVisitWebsite(); }} className={rowClass(false)}>
              <span className={iconClass(false)}><Globe2 /></span>
              <span className="truncate">Visit website</span>
            </button>
          </div>
        )}
      </nav>

      {showInstallApp && !isInstalled && (
        <div className="px-3 pb-2">
          {installHelpOpen && (
            <p role="note" className="mb-2 rounded-lg bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-900">
              Android: browser menu → <strong>Install app</strong>. iPhone: Share → <strong>Add to Home Screen</strong>.
            </p>
          )}
          <button
            type="button"
            data-testid="button-install-app"
            onClick={() => void installApp()}
            className={rowClass(false)}
          >
            <span className={iconClass(false)}><Download /></span>
            <span className="truncate">{canInstall ? 'Install Shadikabbo app' : 'Add app to phone'}</span>
          </button>
        </div>
      )}

      <div className="border-t border-[#EAEEF6] p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}>
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E3E7F2] bg-[#FAFBFD] p-2">
          <div className="relative shrink-0">
            {userAvatarUrl ? (
              <img loading="lazy" decoding="async" src={userAvatarUrl} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-[#DCE1F0]" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF1FA] text-xs font-black text-[#1F2687]">
                {initials(userName)}
              </span>
            )}
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-[#11165A] leading-tight">{userName}</p>
            <p className="truncate text-[11px] font-medium text-[#7A83A1] leading-tight mt-0.5">{userRoleLabel}</p>
          </div>
          <button
            type="button"
            data-testid="button-logout"
            onClick={onLogout}
            className="dash-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#555E7A] hover:bg-[#FFF1F2] hover:text-[#D91B2B] cursor-pointer"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dashboard-app min-h-screen bg-[#F6F8FC] text-[#11165A]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] border-r border-[#EAEEF6] lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="dash-backdrop-in absolute inset-0 bg-[#11165A]/45 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          <aside className="dash-drawer-in absolute inset-y-0 left-0 w-[84%] max-w-[280px] shadow-2xl" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 lg:pl-[240px]">
        <header
          className="sticky z-20 flex h-14 items-center gap-2.5 border-b border-[#EAEEF6] bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8"
          style={{ top: 'env(safe-area-inset-top, 0px)' }}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="dash-press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE1F0] bg-[#F6F8FC] text-[#1F2687] hover:bg-[#EEF1FA] lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>
          <div className="mr-auto flex min-w-0 items-center gap-2 text-[15px] sm:text-[16px]">
            <span className="hidden truncate font-medium text-[#7A83A1] sm:inline">{caption}</span>
            <span className="hidden text-[#C7CEE8] sm:inline" aria-hidden="true">/</span>
            <h1 className="truncate font-bold tracking-tight" style={{ color: '#11165A' }}>
              {title}
            </h1>
          </div>
          {headerActions}
          <DhakaClockDisplay />
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1.5 text-[12px] font-bold text-emerald-700 md:inline-flex">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Online
          </span>
        </header>

        <main className="px-4 pb-12 pt-4 sm:px-6 sm:pt-6 lg:px-8">
          <div className="mx-auto max-w-[1440px] space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
};

/** Navy welcome banner used at the top of each dashboard home page. */
export const DashboardWelcome: React.FC<{
  tag: string;
  title: string;
  subtitle?: React.ReactNode;
  avatarUrl?: string;
  name: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ tag, title, subtitle, avatarUrl, name, action, children }) => (
  <section
    className="flex flex-wrap items-center gap-4 rounded-2xl px-5 py-5 text-white sm:gap-5 sm:px-7 sm:py-6"
    style={{ background: `radial-gradient(600px 200px at 85% 0%, rgba(217,27,43,0.22), transparent 60%), ${BRAND_NAVY}` }}
  >
    <div className="relative shrink-0">
      {avatarUrl ? (
        <img loading="lazy" decoding="async" src={avatarUrl} alt="" className="h-16 w-16 rounded-2xl border-[3px] border-white/85 object-cover sm:h-[72px] sm:w-[72px]" />
      ) : (
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-white/85 bg-rose-50 text-xl font-black text-[#1f2687] sm:h-[72px] sm:w-[72px]">
          {initials(name)}
        </span>
      )}
      <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#1f2687] bg-emerald-500" aria-hidden="true" />
    </div>
    <div className="min-w-[200px] flex-1">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[11.5px] font-bold">
        <span className="h-1.5 w-1.5 rounded-full bg-[#ff5a68]" aria-hidden="true" />
        {tag}
      </span>
      <h2 className="mt-1.5 text-2xl font-black leading-tight sm:text-[28px]">{title}</h2>
      {subtitle && <p className="mt-0.5 text-[13.5px] text-white/85">{subtitle}</p>}
      {children}
    </div>
    {action}
  </section>
);
