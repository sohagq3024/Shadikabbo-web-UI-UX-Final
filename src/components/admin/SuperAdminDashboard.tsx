import React, { useState, useMemo } from 'react';
import { UserAccount, MatrimonialProfile, UserRole, SiteSettings } from '../../types';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Crown,
  UserPlus,
  Search,
  Eye,
  Edit3,
  Power,
  CheckCircle2,
  Calendar,
  Mail,
  UserCheck,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  Sliders,
  Megaphone,
  LayoutTemplate,
  Image as ImageIcon,
  Smartphone,
  Globe,
  PhoneCall,
  Heart,
  RefreshCw,
  Loader2,
  AlertTriangle,
  ArrowRight,
  ArrowRightCircle,
  Clock,
  MoreVertical,
  Trash2,
  Settings,
  CreditCard,
} from 'lucide-react';
import { useToast } from '../common/Toast';
import { SearchableSelect } from '../common/SearchableSelect';
import { PhoneWithCountryFlag } from '../common/PhoneWithCountryFlag';
import { BrandLoader } from '../common/BrandPreloader';
import {
  ChangeAssignModal,
  CreateAdminAccountModal,
  EditCandidateProfileModal,
  ResetAccountModal,
} from './SuperAdminModals';
import { SiteControlCMS, SiteControlSection } from './SiteControlCMS';
import { SuperAdminMembershipTab } from './SuperAdminMembershipTab';
import { SuperAdminSuccessStoriesTab } from './SuperAdminSuccessStoriesTab';
import { SuperAdminPaymentsTab } from './SuperAdminPaymentsTab';
import { DEFAULT_SITE_SETTINGS } from '../../data/mockData';
import { CandidateTable } from './CandidateTable';
import { ThumbAvatar } from '../common/ThumbAvatar';
import { RegistrationTrendChart } from './RegistrationTrendChart';
import { dedupeProfiles } from '../../utils/adminProfiles';
import { DashboardShell, type ShellNavSection } from '../layout/DashboardShell';
import { MyAssignTab } from './MyAssignTab';
import { SuperAdminPopupAdTab } from './SuperAdminPopupAdTab';
import { SuperAdminHomepageBannerTab } from './SuperAdminHomepageBannerTab';
import { SuperAdminHomepageDesignTab } from './SuperAdminHomepageDesignTab';
import { SuperAdminPaidUsersTab } from './SuperAdminPaidUsersTab';
import type { RegistrationOptionCategories } from '../../data/registrationOptions';
import type { AdminDashboardSummary } from '@workspace/api-client-react';

interface SuperAdminDashboardProps {
  currentSuperAdmin: UserAccount;
  allUsers: UserAccount[];
  allProfiles: MatrimonialProfile[];
  pendingProfiles: MatrimonialProfile[];
  onTransferProfile: (profile: MatrimonialProfile) => Promise<void>;
  onDeletePendingProfile?: (profileId: string) => Promise<void>;
  onRefreshProfiles: () => Promise<void>;
  isLoadingProfiles?: boolean;
  profilesError?: boolean;
  lastSyncedAt?: number;
  siteSettings?: SiteSettings;
  dashboardSummary?: AdminDashboardSummary;
  dashboardSummaryUpdatedAt?: number;
  isLoadingDashboardSummary?: boolean;
  dashboardSummaryError?: boolean;
  onRefreshDashboardSummary?: () => Promise<void>;
  onRequestProfiles?: () => void;
  onRequestUsers?: () => void;
  onRefreshUsers?: () => Promise<void>;
  isLoadingUsers?: boolean;
  usersError?: boolean;
  onVerifyProfile: (profileId: string) => void;
  onRejectProfile: (profileId: string) => void;
  onSetProfileApproval?: (profile: MatrimonialProfile, status: 'active' | 'rejected') => Promise<void>;
  onViewProfile: (profile: MatrimonialProfile) => void;
  onUpdateProfile?: (updated: MatrimonialProfile) => Promise<void>;
  onAssignProfile?: (profileId: string, adminId: string, adminName: string) => Promise<void>;
  onUpdateAccount?: (updated: UserAccount) => Promise<UserAccount>;
  onAssignUserRole?: (userId: string, role: UserRole) => Promise<UserAccount>;
  onAssignMembership?: (userId: string, planId: UserAccount['membershipPlan']) => Promise<UserAccount>;
  onTransferToPaid?: (userId: string, planId: UserAccount['membershipPlan'], canViewAllProfiles: boolean) => Promise<void>;
  onCreateAccount?: (account: UserAccount, password: string) => Promise<UserAccount>;
  onEditAccount?: (account: UserAccount, password?: string) => Promise<UserAccount>;
  onUpdateSiteSettings?: (newSettings: SiteSettings) => Promise<boolean>;
  onLogout: () => void;
  onVisitWebsite?: () => void;
  optionCategories?: Partial<RegistrationOptionCategories>;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  currentSuperAdmin,
  allUsers,
  allProfiles,
  pendingProfiles,
  onTransferProfile,
  onDeletePendingProfile,
  onRefreshProfiles,
  isLoadingProfiles = false,
  profilesError = false,
  lastSyncedAt,
  dashboardSummary,
  dashboardSummaryUpdatedAt,
  isLoadingDashboardSummary = false,
  dashboardSummaryError = false,
  onRefreshDashboardSummary,
  onRequestProfiles,
  onRequestUsers,
  onRefreshUsers,
  isLoadingUsers = false,
  usersError = false,
  onVerifyProfile,
  onRejectProfile,
  onSetProfileApproval,
  onViewProfile,
  onUpdateProfile,
  onAssignProfile,
  onUpdateAccount,
  onAssignUserRole,
  onAssignMembership,
  onTransferToPaid,
  onCreateAccount,
  onEditAccount,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onUpdateSiteSettings,
  onLogout,
  onVisitWebsite,
  optionCategories,
}) => {
  const { showToast } = useToast();

  // Active Tab: core admin pages plus separate content-management pages.
  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'my_assign'
    | 'all_users'
    | 'paid_users'
    | 'pending_users'
    | 'payments'
    | 'accounts'
    | 'site_control'
    | 'popup_ad'
    | 'homepage_banner'
    | 'homepage_design'
    | 'membership_plans'
    | 'success_stories'
    | SiteControlSection
  >('dashboard');

  // Internal State synced with props
  const profiles = allProfiles;
  const dedupeAccounts = (accounts: UserAccount[]) =>
    Array.from(new Map(accounts.map((account) => [account.id, account])).values());
  const [users, setUsers] = useState<UserAccount[]>(dedupeAccounts(allUsers));


  const [pendingRaw, setPending] = useState<MatrimonialProfile[]>(pendingProfiles ?? []);
  React.useEffect(() => {
    setPending(pendingProfiles ?? []);
  }, [pendingProfiles]);
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const [deletingProfileId, setDeletingProfileId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  React.useEffect(() => {
    setUsers(dedupeAccounts(allUsers));
  }, [allUsers]);

  // Modals state
  const [assignModalProfile, setAssignModalProfile] = useState<MatrimonialProfile | null>(null);
  const [editModalProfile, setEditModalProfile] = useState<MatrimonialProfile | null>(null);
  const [isCreateAccountOpen, setIsCreateAccountOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<UserAccount | null>(null);

  // -------------------------------------------------------------
  // ACCOUNT MANAGEMENT SEARCH & FILTERS
  // -------------------------------------------------------------
  const [accountSearchQuery, setAccountSearchQuery] = useState('');
  const [filterAccountRole, setFilterAccountRole] = useState<'all' | 'super_admin' | 'admin'>('all');
  const [filterAccountStatus, setFilterAccountStatus] = useState<'all' | 'active' | 'suspended'>('all');
  const [accountPage, setAccountPage] = useState(1);
  const accountPageSize = 25;

  // Staff admins list for assignment
  const staffAdmins = useMemo(() => {
    return users.filter((u) => u.role === 'admin' || u.role === 'super_admin' || u.role === 'superadmin');
  }, [users]);
  const activeStaff = useMemo(() => staffAdmins.filter((u) => u.status === 'active'), [staffAdmins]);

  // -------------------------------------------------------------
  // METRICS CALCULATIONS (All User Profile, All Paid User, All Account, Today User)
  // -------------------------------------------------------------
  const pending = useMemo(() => dedupeProfiles(pendingRaw), [pendingRaw]);
  const pendingIds = useMemo(() => new Set(pending.map((p) => p.id)), [pending]);
  const membershipPlanByUser = useMemo(
    () => Object.fromEntries(users.filter((user) => user.role === 'user').map((user) => [user.id, user.membershipPlan])),
    [users],
  );
  const freeUsers = useMemo(
    () => dedupeProfiles(profiles).filter((profile) =>
      !pendingIds.has(profile.id) && membershipPlanByUser[profile.userId] === 'free',
    ),
    [profiles, pendingIds, membershipPlanByUser],
  );
  const allCandidates = useMemo(() => dedupeProfiles([...profiles, ...pending]), [profiles, pending]);
  const totalUsers = dashboardSummary?.totalProfiles ?? 0;
  const paidUserCount = dashboardSummary?.paidUsers ?? 0;
  const freeUserCount = allUsers.length > 0 ? freeUsers.length : dashboardSummary?.freeProfiles ?? 0;
  const assignedCount = dashboardSummary?.assignedProfiles ?? 0;
  const unassignedCount = dashboardSummary?.unassignedProfiles ?? 0;
  const totalAccounts = users.filter(
    (user) => user.role === 'admin' || user.role === 'super_admin' || user.role === 'superadmin'
  ).length;
  const isPendingTab = activeTab === 'pending_users';

  // -------------------------------------------------------------
  // FILTERED ACCOUNTS TABLE
  // -------------------------------------------------------------
  const filteredAccounts = useMemo(() => {
    return users.filter((u) => {
      if (u.role !== 'admin' && u.role !== 'super_admin' && u.role !== 'superadmin') return false;
      // 1. Search query: Name, Email, Phone
      if (accountSearchQuery.trim()) {
        const query = accountSearchQuery.toLowerCase();
        const matchesName = u.name.toLowerCase().includes(query);
        const matchesEmail = u.email.toLowerCase().includes(query);
        const matchesPhone = u.phone ? u.phone.toLowerCase().includes(query) : false;
        if (!matchesName && !matchesEmail && !matchesPhone) {
          return false;
        }
      }

      // 2. Role filter
      if (filterAccountRole !== 'all') {
        if (filterAccountRole === 'super_admin') {
          if (u.role !== 'super_admin' && u.role !== 'superadmin') return false;
        } else if (u.role !== filterAccountRole) {
          return false;
        }
      }

      // 3. Status filter
      if (filterAccountStatus !== 'all' && u.status !== filterAccountStatus) {
        return false;
      }

      return true;
    });
  }, [users, accountSearchQuery, filterAccountRole, filterAccountStatus]);
  const accountPageCount = Math.max(1, Math.ceil(filteredAccounts.length / accountPageSize));
  const visibleAccounts = useMemo(
    () => filteredAccounts.slice((accountPage - 1) * accountPageSize, accountPage * accountPageSize),
    [filteredAccounts, accountPage, accountPageSize],
  );

  React.useEffect(() => {
    setAccountPage(1);
  }, [accountSearchQuery, filterAccountRole, filterAccountStatus]);

  React.useEffect(() => {
    setAccountPage((page) => Math.min(page, accountPageCount));
  }, [accountPageCount]);

  // -------------------------------------------------------------
  // HANDLERS
  // -------------------------------------------------------------
  // Change Assigned Admin
  const handleAssignCandidate = async (profileId: string, adminId: string, adminName: string) => {
    if (!onAssignProfile) throw new Error('Profile assignment is unavailable.');
    await onAssignProfile(profileId, adminId, adminName);
    showToast(
      'Assignment Updated',
      `Profile ${profileId} is now assigned to ${adminName}.`,
      'success'
    );
  };

  // Save Full Profile Edit
  const handleSaveFullProfile = async (updated: MatrimonialProfile) => {
    if (!onUpdateProfile) throw new Error('Profile updates are unavailable.');
    await onUpdateProfile(updated);
    // Authoritative lists arrive via props; refresh quietly so edits are reflected.
    void onRefreshProfiles().catch(() => undefined);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshProfiles();
    } catch (error) {
      showToast('Refresh failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTransfer = async (profile: MatrimonialProfile) => {
    if ((profile.missingRegistrationFields ?? []).length > 0 || transferringId) return;
    setTransferringId(profile.id);
    try {
      await onTransferProfile(profile);
    } catch (error) {
      void error; // Main app reports the failure toast.
    } finally {
      setTransferringId(null);
    }
  };

  const handleDeletePendingProfile = async (profile: MatrimonialProfile) => {
    if (profile.registrationStatus !== 'draft' || !onDeletePendingProfile || deletingProfileId) return;
    const confirmed = window.confirm(
      `Permanently delete the unfinished biodata for ${profile.name || profile.profileId}?\n\n` +
      'Only this pending profile is deleted. The candidate’s login account stays active. Completed profiles cannot be deleted here.',
    );
    if (!confirmed) return;
    setDeletingProfileId(profile.id);
    try {
      await onDeletePendingProfile(profile.id);
      setPending((current) => current.filter((item) => item.id !== profile.id));
      showToast('Pending biodata deleted', `${profile.profileId} was removed. The login account remains active.`, 'success');
    } catch (error) {
      showToast('Could not delete pending biodata', error instanceof Error ? error.message : 'Refresh and try again.', 'error');
    } finally {
      setDeletingProfileId(null);
    }
  };

  const [approvingId, setApprovingId] = useState<string | null>(null);
  const handleSetApproval = async (profile: MatrimonialProfile, status: 'active' | 'rejected') => {
    if (!onSetProfileApproval || approvingId) return;
    if (status === 'rejected' && !window.confirm(`Hide ${profile.name} (${profile.profileId}) from the website?\n\nNothing is deleted. You can approve this biodata again at any time.`)) return;
    setApprovingId(profile.id);
    try {
      await onSetProfileApproval(profile, status);
      showToast(
        status === 'active' ? 'Biodata approved' : 'Biodata hidden',
        `${profile.name} ${status === 'active' ? 'is now shown on the website.' : 'is no longer shown on the website.'}`,
        'success',
      );
    } catch (error) {
      showToast('Approval was not saved', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setApprovingId(null);
    }
  };

  // Toggle Suspend / Active
  const handleToggleAccountStatus = async (account: UserAccount) => {
    if (account.id === currentSuperAdmin.id && account.status === 'active') {
      showToast('Action blocked', 'You cannot suspend your own super admin account.', 'info');
      return;
    }
    const newStatus = account.status === 'active' ? 'suspended' : 'active';
    if (newStatus === 'suspended' && !window.confirm(`Suspend ${account.name}? They will not be able to sign in until you activate the account again.`)) return;
    const updated = { ...account, status: newStatus as any };
    try {
      if (!onUpdateAccount) throw new Error('Account status updates are unavailable.');
      const saved = await onUpdateAccount(updated);
      setUsers((prev) => prev.map((u) => (u.id === account.id ? saved : u)));
      showToast(
        'Account Status Changed',
        `Account ${account.email} is now ${newStatus.toUpperCase()}.`,
        newStatus === 'active' ? 'success' : 'info'
      );
    } catch (error) {
      showToast('Account status update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const handleRoleChange = async (account: UserAccount, role: UserRole) => {
    const currentRole = account.role === 'super_admin' ? 'superadmin' : account.role;
    if (role === currentRole) return;
    const roleName = role === 'superadmin' ? 'Super Admin (full control)' : role === 'admin' ? 'Admin' : 'User (no staff access)';
    if (!window.confirm(`Change ${account.name}'s role to ${roleName}?`)) return;
    try {
      if (!onAssignUserRole) throw new Error('Role updates are unavailable.');
      const saved = await onAssignUserRole(account.id, role);
      setUsers((prev) => prev.map((u) => (u.id === account.id ? saved : u)));
    } catch (error) {
      showToast('Role update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const coreNavigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'all_users', label: `Free user (${freeUserCount})`, icon: <Users className="w-4 h-4" /> },
    { id: 'paid_users', label: `Paid users (${paidUserCount})`, icon: <Crown className="w-4 h-4" /> },
    { id: 'pending_users', label: `Pending (${pending.length})`, icon: <Clock className="w-4 h-4" /> },
    { id: 'my_assign', label: 'All assignments', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'accounts', label: `Account (${totalAccounts})`, icon: <ShieldCheck className="w-4 h-4" /> },
  ] as const;

  const siteManagementItems = [
    { id: 'hero_frames', label: 'Hero & Mobile Frames', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'featured_profiles', label: 'Featured Profiles', icon: <Users className="w-4 h-4" /> },
    { id: 'country_cards', label: 'Country & Expat', icon: <Globe className="w-4 h-4" /> },
    { id: 'callback_desk', label: 'Callback & Helplines', icon: <PhoneCall className="w-4 h-4" /> },
    { id: 'homepage_design', label: 'Homepage Design', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'homepage_banner', label: 'Homepage Banner', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'popup_ad', label: 'Popup Ad', icon: <Megaphone className="w-4 h-4" /> },
  ] as const;

  const contentNavigationItems = [
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'membership_plans', label: 'Membership', icon: <Crown className="w-4 h-4" /> },
    { id: 'success_stories', label: 'Success Stories', icon: <Heart className="w-4 h-4" /> },
  ] as const;

  const registrationNavigationItem = {
    id: 'registration_options',
    label: 'Settings',
    icon: <Settings className="w-4 h-4" />,
  } as const;
  // Sidebar groups follow the CRM layout: Workspace / Team / Content / Admin.
  const navSections: ShellNavSection[] = [
    {
      label: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> },
        { id: 'all_users', label: 'Free User', icon: <Users />, badge: dashboardSummary?.freeProfiles },
        { id: 'paid_users', label: 'Paid User', icon: <Crown />, badge: dashboardSummary?.paidUsers },
        { id: 'pending_users', label: 'Pending', icon: <Clock />, badge: dashboardSummary?.pendingProfiles },
        { id: 'my_assign', label: 'All Assignments', icon: <UserCheck /> },
      ],
    },
    {
      label: 'Team',
      items: [{ id: 'accounts', label: 'Staff Accounts', icon: <ShieldCheck />, badge: dashboardSummary?.staffAccounts }],
    },
    {
      label: 'Content',
      items: [
        { id: 'site_management', label: 'Site Management', icon: <Sliders />, children: siteManagementItems
          .filter((item) => item.id !== 'homepage_banner' && item.id !== 'popup_ad' && item.id !== 'homepage_design')
          .map((i) => ({ id: i.id, label: i.label, icon: i.icon })) },
        { id: 'homepage_design', label: 'Homepage Design', icon: <LayoutTemplate /> },
        { id: 'homepage_banner', label: 'Homepage Banner', icon: <ImageIcon /> },
        { id: 'popup_ad', label: 'Popup Ad', icon: <Megaphone /> },
        { id: 'success_stories', label: 'Success Stories', icon: <Heart /> },
      ],
    },
    {
      label: 'Admin',
      items: [
        { id: 'payments', label: 'Payments', icon: <CreditCard /> },
        { id: 'registration_options', label: 'Settings', icon: <Settings /> },
        { id: 'membership_plans', label: 'Membership', icon: <Crown /> },
      ],
    },
  ];
  const activeTabLabel =
    [...coreNavigationItems, ...siteManagementItems, ...contentNavigationItems, registrationNavigationItem].find(
      (item) => item.id === activeTab,
    )?.label.replace(/\s*\(\d+\)$/, '') ?? 'Dashboard';
  const selectTab = (id: string) => {
    setActiveTab(id as typeof activeTab);
    if (['my_assign', 'all_users', 'pending_users', 'paid_users', 'featured_profiles'].includes(id)) onRequestProfiles?.();
    if (['my_assign', 'all_users', 'pending_users', 'accounts'].includes(id)) onRequestUsers?.();
  };

  return (
    <DashboardShell
      sections={navSections}
      activeId={activeTab}
      onSelect={selectTab}
      title={activeTabLabel}
      caption="Super Admin Console"
      userName={currentSuperAdmin.name}
      userRoleLabel="Super Admin"
      showInstallApp
      userAvatarUrl={currentSuperAdmin.avatar?.startsWith('data:') ? undefined : currentSuperAdmin.avatar}
      onLogout={onLogout}
      onVisitWebsite={onVisitWebsite}
    >

        {activeTab !== 'dashboard' && activeTab !== 'paid_users' && profilesError && (
          <p role="alert" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Could not refresh CRM data. {lastSyncedAt ? 'Showing the last successfully loaded records.' : 'Please refresh before relying on the totals.'}{' '}
            <button
              type="button"
              disabled={isLoadingProfiles}
              onClick={() => void onRefreshProfiles().catch((error) => showToast('Refresh failed', error instanceof Error ? error.message : 'Please try again.', 'error'))}
              className="font-bold underline disabled:opacity-50"
            >
              Retry
            </button>
          </p>
        )}
        {activeTab !== 'dashboard' && activeTab !== 'paid_users' && usersError && (
          <p role="alert" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Staff account data could not be loaded.{' '}
            <button
              type="button"
              disabled={isLoadingUsers}
              onClick={() => void onRefreshUsers?.().catch((error) => showToast('Refresh failed', error instanceof Error ? error.message : 'Please try again.', 'error'))}
              className="font-bold underline disabled:opacity-50"
            >
              Retry
            </button>
          </p>
        )}
        {activeTab !== 'dashboard' && lastSyncedAt ? <p className="mb-3 text-[10px] text-slate-500">Last sync: {new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(lastSyncedAt))} (Dhaka)</p> : null}
        {activeTab === 'dashboard' && (() => {
          const pendingCount = dashboardSummary?.pendingProfiles ?? 0;
          const freeCount = dashboardSummary?.freeProfiles ?? 0;
          const staffCount = dashboardSummary?.staffAccounts ?? totalAccounts;
          const breakdownTotal = Math.max(0, freeCount + paidUserCount + pendingCount);
          const freePct = breakdownTotal > 0 ? Math.round((freeCount / breakdownTotal) * 1000) / 10 : 0;
          const paidPct = breakdownTotal > 0 ? Math.round((paidUserCount / breakdownTotal) * 1000) / 10 : 0;
          const pendPct = breakdownTotal > 0 ? Math.round((pendingCount / breakdownTotal) * 1000) / 10 : 0;
          const assignedPct = totalUsers > 0 ? Math.round((assignedCount / totalUsers) * 100) : 0;
          const firstName = currentSuperAdmin.name.split(' ')[0] || 'Admin';

          return (
            <div className="space-y-5">
              {/* Airy Light Welcome Header */}
              <section className="dash-panel-enter flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative shrink-0">
                    <ThumbAvatar
                      src={currentSuperAdmin.avatar?.startsWith('data:') ? '' : (currentSuperAdmin.avatar || '')}
                      name={currentSuperAdmin.name}
                      size={52}
                      round
                    />
                    <span
                      className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-[#F6F8FC]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-[26px] font-black tracking-tight text-[#11165A] leading-tight truncate">
                        Welcome back, {firstName}!
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-bold text-[#D91B2B]">
                        <Crown className="h-3 w-3" />
                        Super Admin
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[#555E7A] tabular-nums">
                      {dashboardSummaryError ? (
                        <span role="alert" className="text-[#D91B2B] font-semibold">Dashboard totals could not load.</span>
                      ) : isLoadingDashboardSummary && !dashboardSummary ? (
                        <span role="status">Loading dashboard totals…</span>
                      ) : (
                        <>
                          {pendingCount} pending review
                          <span className="mx-1.5 text-[#C7CEE8]">·</span>
                          {unassignedCount} unassigned
                          <span className="mx-1.5 text-[#C7CEE8]">·</span>
                          {staffCount} staff
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Compact action cluster on one responsive line */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E7F2] bg-white px-3 py-2 text-xs font-semibold text-[#333B5C] shadow-2xs">
                    <Calendar className="h-3.5 w-3.5 text-[#555E7A]" />
                    Last {dashboardSummary?.registrationTrend.length || 10} days
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void onRefreshDashboardSummary?.().catch((error) =>
                        showToast('Refresh failed', error instanceof Error ? error.message : 'Please try again.', 'error'),
                      )
                    }
                    disabled={isLoadingDashboardSummary}
                    title="Refresh totals"
                    aria-label="Refresh totals"
                    className="dash-press inline-flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-[#E3E7F2] bg-white text-[#475273] hover:bg-[#F5F7FC] hover:text-[#11165A] disabled:opacity-50 shadow-2xs cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingDashboardSummary ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab(pendingCount > 0 ? 'pending_users' : 'my_assign')}
                    className="dash-press dash-shimmer-btn inline-flex items-center gap-1.5 rounded-xl bg-[#11165A] hover:bg-[#1F2687] px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                  >
                    {pendingCount > 0 ? <Clock className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                    {pendingCount > 0 ? 'Review Pending' : 'All Assignments'}
                  </button>
                </div>
              </section>

              {/* Responsive 6-column KPI row (2×3 mobile, 3×2 tablet/laptop, 6×1 PC) */}
              {dashboardSummary ? (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
                  {[
                    {
                      id: 'all_users',
                      label: 'Total Profiles',
                      value: totalUsers,
                      sub: 'All biodata records',
                      icon: Users,
                      iconCls: 'bg-[#EEF1FA] text-[#333B5C]',
                      accent: '',
                      cta: '',
                    },
                    {
                      id: 'all_users',
                      label: 'Free User',
                      value: freeCount,
                      sub: 'No active paid plan',
                      icon: CheckCircle2,
                      iconCls: 'bg-emerald-50 text-emerald-600',
                      accent: '',
                      cta: '',
                    },
                    {
                      id: 'paid_users',
                      label: 'Paid User',
                      value: paidUserCount,
                      sub: 'Active packages',
                      icon: Crown,
                      iconCls: 'bg-[#EEF1FA] text-[#1F2687]',
                      accent: 'bg-[#EEF1FA] text-[#1F2687]',
                      cta: 'View paid',
                    },
                    {
                      id: 'pending_users',
                      label: 'Pending',
                      value: pendingCount,
                      sub: 'Unfinished signup',
                      icon: Clock,
                      iconCls: 'bg-amber-50 text-amber-600',
                      accent: pendingCount > 0 ? 'bg-[#FFF1F2] text-[#D91B2B]' : '',
                      cta: pendingCount > 0 ? 'Review now' : '',
                    },
                    {
                      id: 'my_assign',
                      label: 'Assigned',
                      value: assignedCount,
                      sub: `${assignedPct}% covered`,
                      icon: UserCheck,
                      iconCls: 'bg-emerald-50 text-emerald-600',
                      accent: '',
                      cta: '',
                    },
                    {
                      id: 'my_assign',
                      label: 'Unassigned',
                      value: unassignedCount,
                      sub: 'Needs counselor',
                      icon: AlertTriangle,
                      iconCls: 'bg-[#FFF1F2] text-[#D91B2B]',
                      accent: unassignedCount > 0 ? 'bg-[#FFF1F2] text-[#D91B2B]' : '',
                      cta: '',
                    },
                  ].map((m, idx) => {
                    const Icon = m.icon;
                    const stagger = `dash-stagger-${Math.min(4, idx + 1)}`;
                    return (
                      <button
                        key={m.label}
                        type="button"
                        onClick={() => selectTab(m.id)}
                        className={`dash-panel-enter ${stagger} dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-4 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${m.iconCls}`}>
                            <Icon className="h-[17px] w-[17px]" />
                          </div>
                          {m.accent && (
                            <span className={`hidden sm:inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none ${m.accent}`}>
                              {m.label === 'Pending' ? 'Action' : m.label === 'Unassigned' ? 'Queue' : 'Active'}
                            </span>
                          )}
                        </div>
                        <div className="mt-3.5">
                          <p className="text-[11.5px] font-medium text-[#64708F] truncate">{m.label}</p>
                          <p className="mt-1 text-2xl sm:text-[26px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                            {m.value}
                          </p>
                        </div>
                        {m.cta ? (
                          <span className={`mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold ${m.label === 'Pending' ? 'text-[#D91B2B]' : 'text-[#1F2687]'}`}>
                            {m.cta} <ArrowRight className="h-3 w-3" />
                          </span>
                        ) : (
                          <p className="mt-2.5 text-[11px] font-medium text-[#7A83A1] truncate">{m.sub}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                isLoadingDashboardSummary && (
                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div key={n} className="h-[132px] animate-pulse rounded-2xl border border-[#E8ECF4] bg-white p-4" />
                    ))}
                  </div>
                )
              )}

              {/* Asymmetric 8/4 Analytics + Profile Overview + Quick Actions grid */}
              {dashboardSummary && (
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-stretch">
                  {/* Left: New Registrations Bar Chart */}
                  <div className="xl:col-span-8 flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-5 sm:p-6 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                    <div className="mb-3">
                      <h2 className="text-[15px] sm:text-base font-bold text-[#11165A]">New Registrations</h2>
                      <p className="mt-0.5 text-xs text-[#64708F]">
                        Last {dashboardSummary.registrationTrend.length} days · Asia/Dhaka (BST)
                      </p>
                    </div>
                    <RegistrationTrendChart points={dashboardSummary.registrationTrend} />
                  </div>

                  {/* Right: Profile Overview + Quick Actions */}
                  <div className="xl:col-span-4 flex flex-col gap-5">
                    {/* Profile Overview */}
                    <div className="rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                      <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-bold text-[#11165A]">Profile Overview</h2>
                        <span className="text-xs font-semibold text-[#64708F] tabular-nums">{totalUsers} total</span>
                      </div>

                      {/* Segmented horizontal distribution bar */}
                      <div className="mt-4 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[#EEF1F7]">
                        {freePct > 0 && (
                          <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${freePct}%` }} />
                        )}
                        {paidPct > 0 && (
                          <div className="h-full bg-[#1F2687] transition-all duration-500" style={{ width: `${paidPct}%` }} />
                        )}
                        {pendPct > 0 && (
                          <div className="h-full bg-[#D91B2B] transition-all duration-500" style={{ width: `${pendPct}%` }} />
                        )}
                      </div>

                      <div className="mt-4 space-y-2.5 text-[13px]">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-[#475273]">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                            Free Users
                          </span>
                          <span className="font-bold text-[#11165A] tabular-nums">{freeCount}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-[#F1F4FA] pt-2.5">
                          <span className="inline-flex items-center gap-2 text-[#475273]">
                            <span className="h-2 w-2 rounded-full bg-[#1F2687]" aria-hidden="true" />
                            Paid Members
                          </span>
                          <span className="font-bold text-[#11165A] tabular-nums">{paidUserCount}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-[#F1F4FA] pt-2.5">
                          <span className="inline-flex items-center gap-2 text-[#475273]">
                            <span className="h-2 w-2 rounded-full bg-[#D91B2B]" aria-hidden="true" />
                            Pending Review
                          </span>
                          <span className="font-bold text-[#11165A] tabular-nums">{pendingCount}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex-1 rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                      <h2 className="text-[15px] font-bold text-[#11165A]">Quick Actions</h2>
                      <div className="mt-3.5 space-y-2">
                        {[
                          { id: 'pending_users', label: 'Review Pending Queue', Icon: Clock, badge: pendingCount, badgeCls: 'bg-[#FFF1F2] text-[#D91B2B]' },
                          { id: 'paid_users', label: 'Manage Paid Users', Icon: Crown, badge: paidUserCount, badgeCls: 'bg-[#EEF1FA] text-[#1F2687]' },
                          { id: 'all_users', label: 'Browse Free Users', Icon: Users, badge: freeCount, badgeCls: 'bg-[#F1F4FA] text-[#475273]' },
                          { id: 'accounts', label: 'Staff Accounts', Icon: ShieldCheck, badge: staffCount, badgeCls: 'bg-[#EEF1FA] text-[#1F2687]' },
                        ].map(({ id, label, Icon, badge, badgeCls }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => selectTab(id)}
                            className="dash-press flex w-full items-center gap-2.5 rounded-xl border border-[#E8ECF4] bg-[#FAFBFD] px-3 py-2.5 text-left text-[13px] font-semibold text-[#11165A] hover:border-[#C7CEE8] hover:bg-[#F3F6FC] cursor-pointer"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-[#555E7A]" />
                            <span className="flex-1 truncate">{label}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none ${badgeCls}`}>
                              {badge}
                            </span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#8B93B0]" />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => selectTab('membership_plans')}
                        className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#1F2687] hover:text-[#D91B2B] cursor-pointer"
                      >
                        Manage Membership Plans <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtle footer metadata strip */}
              <div className="flex flex-col gap-2 rounded-2xl border border-[#E8ECF4] bg-white/80 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-[#64708F] max-w-3xl">
                  <strong className="font-bold text-[#11165A]">Super Admin Console:</strong> Full access to candidate verification, counselor assignments, paid memberships, staff roles, payments, and homepage content.
                </p>
                {dashboardSummary && (
                  <span className="shrink-0 text-[11px] font-medium text-[#7A83A1] tabular-nums">
                    Updated {new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(dashboardSummaryUpdatedAt || Date.now()))} (Dhaka)
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        {activeTab === 'my_assign' && (isLoadingProfiles && !lastSyncedAt ? (
          <BrandLoader compact label="Loading assignment records…" />
        ) : (
          <MyAssignTab
            staffId={currentSuperAdmin.id}
            profiles={allCandidates}
            counselors={staffAdmins}
            scope="all"
            onView={setEditModalProfile}
          />
        ))}

        {(activeTab === 'all_users' || activeTab === 'pending_users') && (
          isLoadingProfiles && !lastSyncedAt || (activeTab === 'all_users' && isLoadingUsers && !allUsers.length) ? (
            <BrandLoader compact label="Loading candidate and membership data…" />
          ) : activeTab === 'all_users' && usersError && !allUsers.length ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-white p-6 text-sm text-rose-700">Could not load membership data, so Free User records are hidden until the account list can be refreshed.</div>
          ) : (
            <CandidateTable
              key={activeTab}
              mode={isPendingTab ? 'pending' : 'free'}
              rows={isPendingTab ? pending : freeUsers}
              counselors={staffAdmins}
              isRefreshing={isRefreshing}
              transferringId={transferringId}
              deletingId={deletingProfileId}
              canDelete={Boolean(onDeletePendingProfile)}
              onRefresh={() => void handleRefresh()}
              onEdit={setEditModalProfile}
              onAssign={setAssignModalProfile}
              onUnassign={(p) => { void handleAssignCandidate(p.profileId, '', 'Unassigned').catch((e) => showToast('Unassign failed', e instanceof Error ? e.message : 'Please try again.', 'error')); }}
              onTransfer={(p) => void handleTransfer(p)}
              onDelete={(p) => void handleDeletePendingProfile(p)}
              canManageMembership={currentSuperAdmin.role === 'super_admin' || currentSuperAdmin.role === 'superadmin'}
              membershipPlanByUser={membershipPlanByUser}
              onTransferToPaid={onTransferToPaid}
              onSetApproval={onSetProfileApproval ? handleSetApproval : undefined}
            />
          )
        )}

        {activeTab === 'all_users' && (
          <p className="mb-3 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs leading-5 text-indigo-900">
            To grant a package manually, open a Free User row menu and choose <strong>Transfer to paid user</strong>. Online payments and manual grants are listed separately under <strong>Paid User</strong>.
          </p>
        )}

        {activeTab === 'paid_users' && (
          <SuperAdminPaidUsersTab
            isLoadingProfiles={isLoadingProfiles && !lastSyncedAt}
            findProfile={(profileCode) => allCandidates.find((profile) => profile.profileId === profileCode)}
            onOpenProfile={setEditModalProfile}
            onSetApproval={onSetProfileApproval ? handleSetApproval : undefined}
          />
        )}


        {/* ============================================================= */}
        {/* TAB 3: ACCOUNT MANAGEMENT (ADMIN & USER ACCOUNTS)              */}
        {/* ============================================================= */}
        {activeTab === 'accounts' && (isLoadingUsers && !allUsers.length ? (
          <BrandLoader compact label="Loading staff accounts…" />
        ) : (
          <div className="dash-panel-enter bg-white rounded-2xl p-4 sm:p-6 border border-[#E8ECF4] shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF1F7] pb-4">
              <div>
                <h3 className="text-lg font-black tracking-tight text-[#11165A] flex items-center gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF1FA] text-[#1F2687]">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  System Account Management
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateAccountOpen(true)}
                className="dash-press dash-shimmer-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#11165A] hover:bg-[#1F2687] px-4 py-2.5 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                Add Staff / Super Admin
              </button>
            </div>

            {/* Search & Role Filter Row */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F8FAFE] border border-[#E8ECF4] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-1 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={accountSearchQuery}
                    onChange={(e) => setAccountSearchQuery(e.target.value)}
                    placeholder="Search accounts by name, email, phone..."
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>

                <div>
                  <SearchableSelect
                    value={filterAccountRole}
                    onChange={(value) => setFilterAccountRole(value as any)}
                    options={[
                      { value: 'all', label: 'All Roles (সকল রোল)' },
                      { value: 'super_admin', label: 'Super Admin Only' },
                      { value: 'admin', label: 'Admin (Counselors) Only' },
                    ]}
                    placeholder="All roles"
                    searchPlaceholder="Search role…"
                    aria-label="Filter accounts by role"
                    className="w-full"
                    inputClassName="!rounded-xl !font-medium"
                  />
                </div>

                <div>
                  <SearchableSelect
                    value={filterAccountStatus}
                    onChange={(value) => setFilterAccountStatus(value as any)}
                    options={[
                      { value: 'all', label: 'All Statuses (সকল স্ট্যাটাস)' },
                      { value: 'active', label: 'Active Only' },
                      { value: 'suspended', label: 'Suspended Only' },
                    ]}
                    placeholder="All statuses"
                    searchPlaceholder="Search status…"
                    aria-label="Filter accounts by status"
                    className="w-full"
                    inputClassName="!rounded-xl !font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Accounts Table (Exact requested columns: Date, Name, Email, Role, Status, Action) */}
            <div className="overflow-x-auto rounded-2xl border border-[#E8ECF4]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F8FC] text-[#475273] uppercase font-bold text-[11px] border-b border-[#E8ECF4]">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No accounts match your criteria.
                      </td>
                    </tr>
                  ) : (
                    visibleAccounts.map((account) => {
                      const isSuperAdmin = account.role === 'super_admin' || account.role === 'superadmin';
                      const isAdmin = account.role === 'admin';
                      const isActive = account.status === 'active';
                      const statusLabel = account.status === 'pending' ? 'Pending' : isActive ? 'Active' : 'Suspended';

                      return (
                        <tr key={account.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Column 1: Date */}
                          <td className="px-4 py-3.5 font-mono text-slate-500 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>{account.createdAt || '—'}</span>
                            </div>
                          </td>

                          {/* Column 2: Name */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <ThumbAvatar src={account.avatar} name={account.name} size={36} round={false} />
                              <div>
                                <p className="font-bold text-slate-900">{account.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  <PhoneWithCountryFlag phone={account.phone} />
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Column 3: Email */}
                          <td className="px-4 py-3.5 font-mono text-slate-700 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              <span>{account.email}</span>
                            </div>
                          </td>

                          {/* Column 4: Role */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1.5">
                              <SearchableSelect
                                value={isSuperAdmin ? 'superadmin' : account.role}
                                onChange={(value) => void handleRoleChange(account, value as UserRole)}
                                options={[
                                  { value: 'user', label: 'User' },
                                  { value: 'admin', label: 'Admin' },
                                  { value: 'superadmin', label: 'Super Admin' },
                                ]}
                                placeholder="Role"
                                searchPlaceholder="Search role…"
                                aria-label={`Role for ${account.name}`}
                                className="max-w-[130px]"
                                inputClassName={`!rounded-lg !px-2 !py-1 !text-[10px] !font-bold !uppercase !tracking-wider ${
                                  isSuperAdmin
                                    ? 'bg-rose-50 text-[#D91B2B] border-rose-200'
                                    : isAdmin
                                    ? 'bg-blue-50 text-[#1f2687] border-blue-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              />
                            </div>
                          </td>

                          {/* Column 5: Status */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded ${
                                isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                              {statusLabel}
                            </span>
                          </td>

                          {/* Column 6: Action */}
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {/* Suspend / Active Toggle */}
                              <button
                                onClick={() => setEditAccount(account)}
                                className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center gap-1"
                                title="Edit account information or reset password"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={() => handleToggleAccountStatus(account)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                                  isActive
                                    ? 'border-amber-200 bg-amber-50/50 hover:bg-amber-100 text-amber-800'
                                    : 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100 text-emerald-800'
                                }`}
                                title={isActive ? 'Suspend Account' : 'Activate Account'}
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>{isActive ? 'Suspend' : 'Active'}</span>
                              </button>

                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{filteredAccounts.length} accounts · page {accountPage} of {accountPageCount}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={accountPage <= 1}
                  onClick={() => setAccountPage((page) => Math.max(1, page - 1))}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={accountPage >= accountPageCount}
                  onClick={() => setAccountPage((page) => Math.min(accountPageCount, page + 1))}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* ============================================================= */}
        {/* TAB 4: SITE MANAGEMENT (SUPER ADMIN CMS)                     */}
        {/* ============================================================= */}
        {(activeTab === 'site_control' ||
          activeTab === 'hero_frames' ||
          activeTab === 'featured_profiles' ||
          activeTab === 'country_cards' ||
          activeTab === 'callback_desk' ||
          activeTab === 'registration_options') && (
          <SiteControlCMS
            settings={siteSettings}
            allProfiles={profiles}
            canManageSiteSettings={currentSuperAdmin.role === 'super_admin'}
            initialSection={activeTab === 'site_control' ? 'hero_frames' : activeTab}
            onUpdateProfile={handleSaveFullProfile}
            onUpdateSettings={(newSettings) => {
              if (!onUpdateSiteSettings) return Promise.resolve(false);
              return onUpdateSiteSettings(newSettings);
            }}
          />
        )}

        {activeTab === 'popup_ad' && (
          <SuperAdminPopupAdTab
            siteSettings={siteSettings}
            canManage={currentSuperAdmin.role === 'super_admin'}
            onUpdateSiteSettings={onUpdateSiteSettings}
          />
        )}

        {activeTab === 'homepage_banner' && (
          <SuperAdminHomepageBannerTab
            siteSettings={siteSettings}
            canManage={currentSuperAdmin.role === 'super_admin'}
            onUpdateSiteSettings={onUpdateSiteSettings}
          />
        )}

        {activeTab === 'homepage_design' && (
          <SuperAdminHomepageDesignTab
            siteSettings={siteSettings}
            canManage={currentSuperAdmin.role === 'super_admin'}
            onUpdateSiteSettings={onUpdateSiteSettings}
          />
        )}

        {activeTab === 'membership_plans' && <SuperAdminMembershipTab />}
        {activeTab === 'success_stories' && <SuperAdminSuccessStoriesTab />}
        {activeTab === 'payments' && (
          <SuperAdminPaymentsTab
            onPaymentUpdated={() => {
              onRequestUsers?.();
              void onRefreshDashboardSummary?.();
            }}
          />
        )}

      {/* ============================================================= */}
      {/* MODALS: CHANGE ASSIGN & FULL PROFILE EDIT                    */}
      {/* ============================================================= */}
      {/* 1. Change Assign Modal */}
      <ChangeAssignModal
        isOpen={!!assignModalProfile}
        onClose={() => setAssignModalProfile(null)}
        profile={assignModalProfile}
        adminList={activeStaff}
        onAssign={handleAssignCandidate}
      />

      {/* 2. Full Profile View & Edit Modal */}
      <EditCandidateProfileModal
        isOpen={!!editModalProfile}
        onClose={() => setEditModalProfile(null)}
        profile={editModalProfile}
        adminList={activeStaff}
        optionCategories={optionCategories}
        onSave={handleSaveFullProfile}
      />

      <CreateAdminAccountModal
        isOpen={isCreateAccountOpen}
        onClose={() => setIsCreateAccountOpen(false)}
        onCreate={async (account, password) => {
          if (!onCreateAccount) throw new Error('Account creation is unavailable.');
          const created = await onCreateAccount(account, password);
          setUsers((previous) => [created, ...previous]);
        }}
      />

      <ResetAccountModal
        isOpen={!!editAccount}
        onClose={() => setEditAccount(null)}
        account={editAccount}
        onUpdate={async (account, password) => {
          if (!onEditAccount) throw new Error('Account editing is unavailable.');
          const updated = await onEditAccount(account, password);
          setUsers((previous) =>
            dedupeAccounts(previous.map((item) => (item.id === updated.id ? updated : item)))
          );
        }}
      />

    </DashboardShell>
  );
};
