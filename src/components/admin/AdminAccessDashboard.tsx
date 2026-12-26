import React, { useMemo, useState } from 'react';
import { PhoneWithCountryFlag } from '../common/PhoneWithCountryFlag';
import { BrandLoader } from '../common/BrandPreloader';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Heart,
  LayoutDashboard,
  Mail,
  Phone,
  RefreshCw,
  Star,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { MatrimonialProfile, UserAccount } from '../../types';
import { useToast } from '../common/Toast';
import { EditCandidateProfileModal, ResetAccountModal } from './SuperAdminModals';
import { CandidateTable } from './CandidateTable';
import { dedupeProfiles } from '../../utils/adminProfiles';
import { SuperAdminMembershipTab } from './SuperAdminMembershipTab';
import { DashboardShell, type ShellNavSection } from '../layout/DashboardShell';
import { MyAssignTab } from './MyAssignTab';
import { RegistrationTrendChart } from './RegistrationTrendChart';
import type { RegistrationOptionCategories } from '../../data/registrationOptions';
import { SuperAdminSuccessStoriesTab } from './SuperAdminSuccessStoriesTab';
import type { AdminDashboardSummary } from '@workspace/api-client-react';

type AdminTab = 'dashboard' | 'my_assign' | 'all_users' | 'pending' | 'my_account' | 'membership_plans' | 'success_stories';

interface AdminAccessDashboardProps {
  currentAdmin: UserAccount;
  allUsers: UserAccount[];
  allProfiles: MatrimonialProfile[];
  onVerifyProfile: (profileId: string) => void;
  onViewProfile: (profile: MatrimonialProfile) => void;
  onAssignToMe: (profile: MatrimonialProfile) => Promise<MatrimonialProfile>;
  onEditOwnAccount: (account: UserAccount, password?: string) => Promise<UserAccount>;
  /** Optional: unfinished registrations. Enables the Pending tab. */
  pendingProfiles?: MatrimonialProfile[];
  /** Optional: enables viewing the saved biodata of pending profiles in the popup. */
  onUpdateProfile?: (updated: MatrimonialProfile) => Promise<void>;
  /** Optional: enables transferring a ready pending profile to Free user. */
  onTransferProfile?: (profile: MatrimonialProfile) => Promise<void>;
  /** Optional: refresh profile lists (also used by the Refresh button). */
  onRefreshProfiles?: () => Promise<void>;
  onLogout: () => void;
  onVisitWebsite?: () => void;
  optionCategories?: Partial<RegistrationOptionCategories>;
  dashboardSummary?: AdminDashboardSummary;
  dashboardSummaryUpdatedAt?: number;
  isLoadingDashboardSummary?: boolean;
  dashboardSummaryError?: boolean;
  onRefreshDashboardSummary?: () => Promise<void>;
  onRequestProfiles?: () => void;
  onRequestUsers?: () => void;
  isLoadingProfiles?: boolean;
  profilesError?: boolean;
  isLoadingUsers?: boolean;
}

const navigation = [
  { id: 'my_assign', label: 'My assign', Icon: UserCheck },
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'all_users', label: 'Free user', Icon: Users },
  { id: 'pending', label: 'Pending', Icon: Clock },
  { id: 'my_account', label: 'My Account', Icon: User },
  { id: 'membership_plans', label: 'Membership Plans', Icon: Crown },
  { id: 'success_stories', label: 'Success Stories', Icon: Heart },
] as const;

export const AdminAccessDashboard: React.FC<AdminAccessDashboardProps> = ({
  currentAdmin,
  allUsers,
  allProfiles,
  onVerifyProfile,
  onViewProfile,
  onAssignToMe,
  onEditOwnAccount,
  pendingProfiles,
  onUpdateProfile,
  onTransferProfile,
  onRefreshProfiles,
  onLogout,
  onVisitWebsite,
  optionCategories,
  dashboardSummary,
  dashboardSummaryUpdatedAt,
  isLoadingDashboardSummary = false,
  dashboardSummaryError = false,
  onRefreshDashboardSummary,
  onRequestProfiles,
  onRequestUsers,
  isLoadingProfiles = false,
  profilesError = false,
  isLoadingUsers = false,
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending'>('all');
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [assigningProfileId, setAssigningProfileId] = useState<string | null>(null);

  const [editProfile, setEditProfile] = useState<MatrimonialProfile | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const pending = useMemo(() => dedupeProfiles(pendingProfiles ?? []), [pendingProfiles]);
  const freeProfiles = useMemo(() => {
    const ids = new Set(pending.map((p) => p.id));
    return dedupeProfiles(allProfiles).filter((p) => !ids.has(p.id));
  }, [allProfiles, pending]);
  const staff = useMemo(() => allUsers.filter((u) => u.role === 'admin' || u.role === 'super_admin' || u.role === 'superadmin'), [allUsers]);
  const handleRefresh = async () => {
    if (!onRefreshProfiles) return;
    setIsRefreshing(true);
    try { await onRefreshProfiles(); } catch (error) { showToast('Refresh failed', error instanceof Error ? error.message : 'Please try again.', 'error'); } finally { setIsRefreshing(false); }
  };
  const handleTransfer = async (profile: MatrimonialProfile) => {
    if (!onTransferProfile || transferringId) return;
    setTransferringId(profile.id);
    try { await onTransferProfile(profile); } catch { /* parent reports the failure */ } finally { setTransferringId(null); }
  };
  const filteredProfiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allProfiles.filter((profile) => {
      if (
        query &&
        !profile.name.toLowerCase().includes(query) &&
        !profile.profileId.toLowerCase().includes(query) &&
        !profile.profession.toLowerCase().includes(query) &&
        !(profile.phone || '').toLowerCase().includes(query)
      ) {
        return false;
      }
      if (statusFilter === 'verified' && !profile.isVerified) return false;
      if (statusFilter === 'pending' && profile.isVerified) return false;
      return true;
    });
  }, [allProfiles, searchQuery, statusFilter]);

  const allCandidates = useMemo(() => [...freeProfiles, ...pending], [freeProfiles, pending]);
  const assignedToMe = dashboardSummary?.currentStaffAssignedProfiles ?? 0;
  const verifiedProfiles = dashboardSummary?.verifiedProfiles ?? 0;
  const completedCount = dashboardSummary?.completedProfiles ?? 0;
  const pendingCount = dashboardSummary?.pendingProfiles ?? 0;
  const totalOverview = Math.max(completedCount, verifiedProfiles + pendingCount);
  const otherDraftCount = Math.max(0, totalOverview - verifiedProfiles - pendingCount);
  const verifiedPct = totalOverview > 0 ? Math.round((verifiedProfiles / totalOverview) * 1000) / 10 : 0;
  const pendingPct = totalOverview > 0 ? Math.round((pendingCount / totalOverview) * 1000) / 10 : 0;
  const otherPct = totalOverview > 0 ? Math.max(0, Math.round((100 - verifiedPct - pendingPct) * 10) / 10) : 0;
  const adminInitials = currentAdmin.name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'AD';
  const activeTabLabel = navigation.find((item) => item.id === activeTab)?.label || 'Dashboard';
  const selectTab = (id: string) => {
    setActiveTab(id as AdminTab);
    if (['my_assign', 'all_users', 'pending'].includes(id)) onRequestProfiles?.();
    if (['my_assign', 'all_users', 'pending'].includes(id)) onRequestUsers?.();
  };

  const handleAssignToMe = async (profile: MatrimonialProfile) => {
    if (profile.assignedAdminId) return;
    setAssigningProfileId(profile.id);
    try {
      await onAssignToMe(profile);
      showToast('Profile assigned', `${profile.name} is now assigned to you.`, 'success');
    } catch (error) {
      showToast('Assignment failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setAssigningProfileId(null);
    }
  };

  const navSections: ShellNavSection[] = [
    {
      label: 'My work',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> },
        { id: 'my_assign', label: 'My Assign', icon: <UserCheck />, badge: dashboardSummary?.currentStaffAssignedProfiles },
      ],
    },
    {
      label: 'Candidates',
      items: [
        { id: 'all_users', label: 'Free User', icon: <Users />, badge: dashboardSummary?.completedProfiles },
        { id: 'pending', label: 'Pending', icon: <Clock />, badge: dashboardSummary?.pendingProfiles },
      ],
    },
    {
      label: 'Content',
      items: [
        { id: 'success_stories', label: 'Success Stories', icon: <Heart /> },
        { id: 'membership_plans', label: 'Membership Plans', icon: <Crown /> },
      ],
    },
    {
      label: 'Account',
      items: [{ id: 'my_account', label: 'My Account', icon: <User /> }],
    },
  ];

  return (
    <DashboardShell
      sections={navSections}
      activeId={activeTab}
      onSelect={selectTab}
      title={activeTabLabel}
      caption="Admin Console"
      userName={currentAdmin.name}
      userRoleLabel="Admin · Counselor"
      userAvatarUrl={currentAdmin.avatar?.startsWith('data:') ? undefined : currentAdmin.avatar}
      onLogout={onLogout}
      onVisitWebsite={onVisitWebsite}
      showInstallApp
    >
          {activeTab === 'dashboard' && (
            <div key="admin-overview" className="dash-panel-enter space-y-5">
              {/* Light airy Welcome Header matching reference layout */}
              <section className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative shrink-0">
                    {currentAdmin.avatar && !currentAdmin.avatar.startsWith('data:') ? (
                      <img
                        loading="lazy"
                        decoding="async"
                        src={currentAdmin.avatar}
                        alt={currentAdmin.name}
                        className="h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 border-white object-cover shadow-sm ring-1 ring-[#DCE1F0]"
                      />
                    ) : (
                      <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border-2 border-white bg-[#EEF1FA] text-base font-black text-[#1F2687] shadow-sm ring-1 ring-[#DCE1F0]">
                        {adminInitials}
                      </span>
                    )}
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#F6F8FC] bg-emerald-500" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg sm:text-[22px] font-black tracking-tight text-[#11165A]">
                        Welcome back, {currentAdmin.name.split(' ')[0] || 'Admin'}!
                      </h2>
                      <span className="inline-flex items-center rounded-md bg-[#EEF1FA] px-2 py-0.5 text-[11px] font-bold text-[#1F2687]">
                        Counselor
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[#555E7A] tabular-nums">
                      {dashboardSummaryError ? (
                        <span role="alert" className="text-[#D91B2B] font-semibold">Dashboard totals could not load.</span>
                      ) : isLoadingDashboardSummary && !dashboardSummary ? (
                        <span role="status">Loading dashboard totals…</span>
                      ) : (
                        <>
                          {assignedToMe} candidate{assignedToMe === 1 ? '' : 's'} assigned to you
                          <span className="mx-1.5 text-[#C7CEE8]">·</span>
                          {pendingCount} pending review
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Compact action cluster on one responsive line */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E7F2] bg-white px-3 py-2 text-xs font-semibold text-[#333B5C] shadow-2xs">
                    <Calendar className="h-3.5 w-3.5 text-[#555E7A]" />
                    Last 10 days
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
                    onClick={() => selectTab('my_assign')}
                    className="dash-press dash-shimmer-btn inline-flex items-center gap-1.5 rounded-xl bg-[#11165A] hover:bg-[#1F2687] px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    My Candidates
                  </button>
                </div>
              </section>

              {/* 4-column balanced KPI row */}
              {dashboardSummary ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {/* Card 1: All User Profiles */}
                  <button
                    type="button"
                    onClick={() => selectTab('all_users')}
                    className="dash-panel-enter dash-stagger-1 dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-5 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF1FA] text-[#333B5C]">
                      <Users className="h-[18px] w-[18px]" />
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-[#64708F]">All User Profiles</p>
                      <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                        {completedCount}
                      </p>
                    </div>
                    <p className="mt-3 text-[11.5px] font-medium text-[#7A83A1]">Total registered accounts</p>
                  </button>

                  {/* Card 2: Assigned to Me */}
                  <button
                    type="button"
                    onClick={() => selectTab('my_assign')}
                    className="dash-panel-enter dash-stagger-2 dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-5 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF1FA] text-[#1F2687]">
                      <UserCheck className="h-[18px] w-[18px]" />
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-[#64708F]">Assigned to Me</p>
                      <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                        {assignedToMe}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#1F2687]">
                      Open queue <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>

                  {/* Card 3: Verified Profiles */}
                  <div className="dash-panel-enter dash-stagger-3 dash-card-lift flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-[18px] w-[18px]" />
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-[#64708F]">Verified Profiles</p>
                        <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                          {verifiedProfiles}
                        </p>
                      </div>
                      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                        {verifiedPct}%
                      </span>
                    </div>
                    <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF1F7]">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out"
                        style={{ width: `${Math.min(100, verifiedPct)}%` }}
                      />
                    </div>
                  </div>

                  {/* Card 4: Pending Review */}
                  <button
                    type="button"
                    onClick={() => selectTab('pending')}
                    className="dash-panel-enter dash-stagger-4 dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-5 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Clock className="h-[18px] w-[18px]" />
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-[#64708F]">Pending Review</p>
                        <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                          {pendingCount}
                        </p>
                      </div>
                      {pendingCount > 0 && (
                        <span className="inline-flex items-center rounded-md bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-bold text-[#D91B2B]">
                          Needs action
                        </span>
                      )}
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#D91B2B]">
                      Review now <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>
                </div>
              ) : (
                isLoadingDashboardSummary && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="h-[146px] animate-pulse rounded-2xl border border-[#E8ECF4] bg-white p-5" />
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
                        <span className="text-xs font-semibold text-[#64708F] tabular-nums">{totalOverview} total</span>
                      </div>

                      {/* Segmented horizontal distribution bar */}
                      <div className="mt-4 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[#EEF1F7]">
                        {verifiedPct > 0 && (
                          <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${verifiedPct}%` }} />
                        )}
                        {pendingPct > 0 && (
                          <div className="h-full bg-[#D91B2B] transition-all duration-500" style={{ width: `${pendingPct}%` }} />
                        )}
                        {otherPct > 0 && (
                          <div className="h-full bg-[#8B93B0] transition-all duration-500" style={{ width: `${otherPct}%` }} />
                        )}
                      </div>

                      <div className="mt-4 space-y-2.5 text-[13px]">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-[#475273]">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                            Verified
                          </span>
                          <span className="font-bold text-[#11165A] tabular-nums">{verifiedProfiles}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-[#F1F4FA] pt-2.5">
                          <span className="inline-flex items-center gap-2 text-[#475273]">
                            <span className="h-2 w-2 rounded-full bg-[#D91B2B]" aria-hidden="true" />
                            Pending Review
                          </span>
                          <span className="font-bold text-[#11165A] tabular-nums">{pendingCount}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-[#F1F4FA] pt-2.5">
                          <span className="inline-flex items-center gap-2 text-[#475273]">
                            <span className="h-2 w-2 rounded-full bg-[#8B93B0]" aria-hidden="true" />
                            Other / Draft
                          </span>
                          <span className="font-bold text-[#11165A] tabular-nums">{otherDraftCount}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex-1 rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                      <h2 className="text-[15px] font-bold text-[#11165A]">Quick Actions</h2>
                      <div className="mt-3.5 space-y-2">
                        {[
                          { id: 'pending', label: 'Review Pending Queue', Icon: Clock, badge: pendingCount, badgeCls: 'bg-[#FFF1F2] text-[#D91B2B]' },
                          { id: 'my_assign', label: 'Open My Assigned', Icon: UserCheck, badge: assignedToMe, badgeCls: 'bg-[#EEF1FA] text-[#1F2687]' },
                          { id: 'all_users', label: 'Browse Free Users', Icon: Users, badge: completedCount, badgeCls: 'bg-[#F1F4FA] text-[#475273]' },
                          { id: 'success_stories', label: 'Add Success Story', Icon: Star, badge: undefined, badgeCls: '' },
                        ].map(({ id, label, Icon, badge, badgeCls }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => selectTab(id)}
                            className="dash-press flex w-full items-center gap-2.5 rounded-xl border border-[#E8ECF4] bg-[#FAFBFD] px-3 py-2.5 text-left text-[13px] font-semibold text-[#11165A] hover:border-[#C7CEE8] hover:bg-[#F3F6FC] cursor-pointer"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-[#555E7A]" />
                            <span className="flex-1 truncate">{label}</span>
                            {badge !== undefined && (
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none ${badgeCls}`}>
                                {badge}
                              </span>
                            )}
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

              {/* Subtle footer metadata + permissions note */}
              <div className="flex flex-col gap-3 rounded-2xl border border-[#E8ECF4] bg-white/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-[#64708F] max-w-3xl">
                  <strong className="font-bold text-[#11165A]">Admin permissions:</strong> You can view and verify candidate profiles, assign unassigned candidates to yourself, manage membership plans and success stories, and update your own account.
                </p>
                {dashboardSummary && (
                  <span className="shrink-0 text-[11px] font-medium text-[#7A83A1] tabular-nums">
                    Updated {new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(dashboardSummaryUpdatedAt || Date.now()))}
                  </span>
                )}
              </div>
            </div>
          )}

          {(activeTab === 'all_users' || activeTab === 'pending') && (isLoadingProfiles || isLoadingUsers ? <div role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Loading candidate registrations…</div> : profilesError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Could not load candidate registrations. Use Refresh to try again.</p> : (
            <CandidateTable
              key={activeTab}
              mode={activeTab === 'pending' ? 'pending' : 'free'}
              rows={activeTab === 'pending' ? pending : freeProfiles}
              counselors={staff}
              isRefreshing={isRefreshing}
              transferringId={transferringId}
              deletingId={null}
              canDelete={false}
              onRefresh={() => void handleRefresh()}
              onEdit={(p) => (activeTab === 'pending' && onUpdateProfile ? setEditProfile(p) : onViewProfile(p))}
              onAssign={() => undefined}
              onUnassign={() => undefined}
              onTransfer={activeTab === 'pending' && onTransferProfile ? (p) => void handleTransfer(p) : undefined}
              onDelete={() => undefined}
              claim={{ busyId: assigningProfileId, currentAdminId: currentAdmin.id, onClaim: (p) => void handleAssignToMe(p) }}
            />
          ))}

          {activeTab === 'my_assign' && (isLoadingProfiles || isLoadingUsers ? <BrandLoader compact label="Loading assignment records…" /> : profilesError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Could not load assignment records. Use Refresh to try again.</p> : (
            <MyAssignTab
              staffId={currentAdmin.id}
              profiles={allCandidates}
              onView={(p) => (onUpdateProfile ? setEditProfile(p) : onViewProfile(p))}
            />
          ))}

          {activeTab === 'my_account' && (
            <section className="dash-panel-enter rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] sm:p-7">
              <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <img loading="lazy" decoding="async" src={currentAdmin.avatar} alt={currentAdmin.name} className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border border-[#E3E7F2] object-cover" />
                  <div>
                    <h2 className="text-xl font-black text-[#11165A]">{currentAdmin.name}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#555E7A]"><Mail className="h-4 w-4 text-[#1F2687]" />{currentAdmin.email}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#555E7A]"><Phone className="h-4 w-4 text-[#1F2687]" /><PhoneWithCountryFlag phone={currentAdmin.phone} emptyLabel="No phone number" /></p>
                    <span className="mt-2 inline-flex rounded-full bg-[#EEF1FA] px-2.5 py-0.5 text-xs font-bold text-[#1F2687]">Admin · Counselor</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAccount(currentAdmin)}
                  className="dash-press dash-shimmer-btn rounded-xl bg-[#11165A] hover:bg-[#1F2687] px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  Update My Account
                </button>
              </div>
            </section>
          )}

          {activeTab === 'membership_plans' && <SuperAdminMembershipTab />}
          {activeTab === 'success_stories' && <SuperAdminSuccessStoriesTab />}

      <EditCandidateProfileModal
        isOpen={Boolean(editProfile)}
        onClose={() => setEditProfile(null)}
        profile={editProfile}
        adminList={[]}
        canAssign={false}
        optionCategories={optionCategories}
        onSave={async (updated) => {
          if (!onUpdateProfile) throw new Error('Profile updates are unavailable.');
          await onUpdateProfile(updated);
          void onRefreshProfiles?.().catch(() => undefined);
        }}
      />

      <ResetAccountModal
        isOpen={Boolean(editingAccount)}
        onClose={() => setEditingAccount(null)}
        account={editingAccount}
        selfOnly
        lockCredentials
        onUpdate={async (account, password) => {
          await onEditOwnAccount(account, password);
        }}
      />
    </DashboardShell>
  );
};