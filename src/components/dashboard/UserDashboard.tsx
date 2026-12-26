import React, { useMemo, useState } from 'react';
import { UserAccount, MatrimonialProfile, ProposalItem, MembershipPlan, SiteSettings } from '../../types';
import {
  User,
  Heart,
  Send,
  Inbox,
  ShieldCheck,
  Edit3,
  Crown,
  PhoneCall,
  CheckCircle2,
  XCircle,
  Eye,
  Sparkles,
  Calendar,
  Briefcase,
  MapPin,
  Clock,
  MessageCircle,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';
import { useToast } from '../common/Toast';
import { BrandLogo } from '../common/BrandLogo';
import { EditBiodataSection } from './EditBiodataSection';
import { ShadikabboLiveChatModal } from './ShadikabboLiveChatModal';
import { DashboardShell, type ShellNavSection } from '../layout/DashboardShell';
import {
  getGetMyProfileViewSummaryQueryKey,
  getGetMyProposalQuotaQueryKey,
  useGetMyProfileViewSummary,
  useGetMyProposalQuota,
} from '@workspace/api-client-react';

interface UserDashboardProps {
  currentUser: UserAccount;
  myProfile: MatrimonialProfile;
  proposals: ProposalItem[];
  allProfiles: MatrimonialProfile[];
  initialTab?: 'overview' | 'proposals' | 'edit-profile' | 'counselor';
  onUpdateProfile: (updated: MatrimonialProfile) => void;
  onOpenUpgrade: () => void;
  onViewProfile: (profile: MatrimonialProfile) => void;
  onAcceptProposal: (proposalId: string) => void;
  onDeclineProposal: (proposalId: string) => void;
  siteSettings?: SiteSettings;
  onLogout?: () => void;
  onVisitWebsite?: () => void;
  onBrowseProfiles?: () => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  currentUser,
  myProfile,
  proposals,
  allProfiles,
  initialTab = 'overview',
  onUpdateProfile,
  onOpenUpgrade,
  onViewProfile,
  onAcceptProposal,
  onDeclineProposal,
  siteSettings,
  onLogout,
  onVisitWebsite,
  onBrowseProfiles,
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'proposals' | 'edit-profile' | 'counselor'>(
    initialTab || 'overview'
  );

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [proposalSubTab, setProposalSubTab] = useState<'received' | 'sent'>('received');
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const profileViewsQuery = useGetMyProfileViewSummary({
    query: {
      queryKey: [...getGetMyProfileViewSummaryQueryKey(), currentUser.id],
      enabled: currentUser.role === 'user',
      refetchInterval: 60_000,
      refetchOnWindowFocus: 'always',
      retry: false,
    },
  });
  const proposalQuotaQuery = useGetMyProposalQuota({
    query: {
      queryKey: [...getGetMyProposalQuotaQueryKey(), currentUser.id],
      enabled: currentUser.role === 'user',
      refetchInterval: 60_000,
      refetchOnWindowFocus: 'always',
      retry: false,
    },
  });
  const helplineDisplay =
    siteSettings?.helplinePhone1?.trim() ||
    siteSettings?.callbackPhone?.trim() ||
    '+880 1711-009988';
  const helplineNumber = helplineDisplay.replace(/[^\d+]/g, '');

  // Memoized filters and O(1) profile lookup for smoother re-renders.
  const { sentProposals, receivedProposals, pendingSent, pendingReceived } = useMemo(() => {
    const sent: ProposalItem[] = [];
    const received: ProposalItem[] = [];
    let pSent = 0;
    let pReceived = 0;
    for (const p of proposals) {
      if (p.senderProfileId === myProfile.profileId) {
        sent.push(p);
        if (p.status === 'pending') pSent += 1;
      }
      if (p.receiverProfileId === myProfile.profileId) {
        received.push(p);
        if (p.status === 'pending') pReceived += 1;
      }
    }
    return {
      sentProposals: sent,
      receivedProposals: received,
      pendingSent: pSent,
      pendingReceived: pReceived,
    };
  }, [proposals, myProfile.profileId]);

  const profileMap = useMemo(() => {
    const map = new Map<string, MatrimonialProfile>();
    for (const profile of allProfiles) {
      map.set(profile.profileId, profile);
    }
    return map;
  }, [allProfiles]);

  const getProfileByCandidateId = (candId: string) => profileMap.get(candId);

  const tabTitles: Record<typeof activeTab, string> = {
    overview: 'Dashboard',
    proposals: 'Proposals',
    'edit-profile': 'My Biodata',
    counselor: 'My Matchmaker',
  };
  const isFreeMember = currentUser.membershipPlan === 'free';
  const profileCompleteness = useMemo(() => {
    const checks = [
      Boolean(myProfile.avatar?.trim()),
      Boolean(myProfile.bio?.trim()),
      Boolean(myProfile.education?.trim() || myProfile.highestDegree?.trim()),
      Boolean(myProfile.profession?.trim() || myProfile.jobTitle?.trim()),
      Boolean(myProfile.presentCity?.trim() && myProfile.presentCountry?.trim()),
      Boolean(myProfile.height?.trim()),
      Boolean(myProfile.fatherName?.trim() || myProfile.motherName?.trim()),
      Boolean((myProfile.partnerMinAge ?? 0) > 0 && (myProfile.partnerMaxAge ?? 0) > 0),
    ];
    const done = checks.filter(Boolean).length;
    return { done, total: checks.length, pct: Math.round((done / checks.length) * 100) };
  }, [myProfile]);
  const firstName = myProfile.name.split(' ')[0] || currentUser.name.split(' ')[0] || 'Member';
  const navSections: ShellNavSection[] = [
    {
      label: 'My Shadikabbo',
      items: [
        { id: 'overview', label: 'Dashboard', icon: <Sparkles /> },
        { id: 'proposals', label: 'Proposals', icon: <Send />, badge: pendingReceived },
        { id: 'edit-profile', label: 'My Biodata', icon: <Edit3 /> },
        { id: 'counselor', label: 'My Matchmaker', icon: <PhoneCall /> },
      ],
    },
    ...(onBrowseProfiles
      ? [{ label: 'Discover', items: [{ id: 'browse', label: 'Browse Profiles', icon: <Heart /> }] }]
      : []),
    {
      label: 'Account',
      items: [{ id: 'membership', label: 'Membership', icon: <Crown /> }],
    },
  ];

  return (
    <DashboardShell
      sections={navSections}
      activeId={activeTab}
      onSelect={(id) => {
        if (id === 'browse') { onBrowseProfiles?.(); return; }
        if (id === 'membership') { onOpenUpgrade(); return; }
        setActiveTab(id as typeof activeTab);
      }}
      title={tabTitles[activeTab]}
      caption="My Shadikabbo"
      userName={currentUser.name}
      userRoleLabel={`Member · ${myProfile.profileId}`}
      userAvatarUrl={myProfile.avatar?.startsWith('data:') ? undefined : myProfile.avatar}
      onLogout={onLogout ?? (() => undefined)}
      onVisitWebsite={onVisitWebsite}
    >
      <div className="space-y-5">
        {/* Airy Light Welcome Header (matches Admin / Super Admin console) */}
        <section className="dash-panel-enter flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <img
                loading="lazy"
                decoding="async"
                src={myProfile.avatar}
                alt={myProfile.name}
                className="h-14 w-14 sm:h-[58px] sm:w-[58px] rounded-full object-cover border-2 border-white shadow-sm ring-1 ring-[#E3E7F2]"
              />
              <span
                className={`absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full text-white ring-2 ring-[#F6F8FC] ${
                  myProfile.isVerified ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                title={myProfile.isVerified ? 'Identity verified' : 'Verification pending'}
              >
                <ShieldCheck className="h-3 w-3" />
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-[26px] font-black tracking-tight text-[#11165A] leading-tight truncate">
                  Welcome back, {firstName}!
                </h1>
                <span className="font-mono text-[11px] font-bold text-[#D91B2B] bg-[#FFF1F2] px-2 py-0.5 rounded-md">
                  {myProfile.profileId}
                </span>
                <span
                  id="user-membership-plan-badge"
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    isFreeMember
                      ? 'bg-[#EEF1FA] text-[#1F2687]'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {isFreeMember ? 'Free Member' : `${currentUser.membershipPlan.charAt(0).toUpperCase()}${currentUser.membershipPlan.slice(1)} Plan`}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#555E7A] truncate">
                {[myProfile.profession, [myProfile.presentCity, myProfile.presentCountry].filter(Boolean).join(', ')].filter(Boolean).join(' · ') || 'Complete your profile details'}
                <span className="mx-1.5 text-[#C7CEE8]">·</span>
                <span className={myProfile.isVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                  {myProfile.isVerified ? 'Verified' : 'Verification pending'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('edit-profile')}
              className="dash-press inline-flex items-center gap-1.5 rounded-xl border border-[#E3E7F2] bg-white hover:bg-[#F5F7FC] px-3.5 py-2 text-xs font-bold text-[#11165A] shadow-2xs cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#1F2687]" />
              <span>Edit Biodata</span>
            </button>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="dash-press dash-shimmer-btn inline-flex items-center gap-1.5 rounded-xl bg-[#11165A] hover:bg-[#1F2687] px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
            >
              <Crown className="h-3.5 w-3.5 text-[#FF8A93]" />
              <span>{isFreeMember ? 'Upgrade Plan' : 'Manage Plan'}</span>
            </button>
          </div>
        </section>

        {/* TAB 1: Overview */}
        {activeTab === 'overview' && (
          <div key="tab-overview" className="space-y-5 dash-panel-enter">
            {/* Balanced 4-Column KPI Row */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={() => { setProposalSubTab('received'); setActiveTab('proposals'); }}
                className="dash-panel-enter dash-stagger-1 dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-4 sm:p-5 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#D91B2B]">
                  <Inbox className="h-[18px] w-[18px]" />
                </div>
                <div className="mt-4">
                  <p className="text-xs font-medium text-[#64708F]">Received Proposals</p>
                  <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                    {receivedProposals.length}
                  </p>
                </div>
                <p className="mt-3 text-[11.5px] font-bold text-[#D91B2B]">
                  {pendingReceived} awaiting response
                </p>
              </button>

              <button
                type="button"
                onClick={() => { setProposalSubTab('sent'); setActiveTab('proposals'); }}
                className="dash-panel-enter dash-stagger-2 dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-4 sm:p-5 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF1FA] text-[#1F2687]">
                  <Send className="h-[18px] w-[18px]" />
                </div>
                <div className="mt-4">
                  <p className="text-xs font-medium text-[#64708F]">Sent Proposals</p>
                  <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                    {sentProposals.length}
                  </p>
                </div>
                <p className={`mt-3 text-[11.5px] font-semibold line-clamp-1 ${
                  proposalQuotaQuery.isError ? 'text-[#D91B2B]' : 'text-[#555E7A]'
                }`}>
                  {proposalQuotaQuery.isPending
                    ? 'Checking quota…'
                    : proposalQuotaQuery.isError
                      ? 'Quota unavailable'
                      : !proposalQuotaQuery.data?.active
                        ? `${pendingSent} pending · upgrade to send`
                        : `Today: ${proposalQuotaQuery.data.dailyRemaining} left`}
                </p>
              </button>

              <div className="dash-panel-enter dash-stagger-3 dash-card-lift flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-4 sm:p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Eye className="h-[18px] w-[18px]" />
                </div>
                <div className="mt-4">
                  <p className="text-xs font-medium text-[#64708F]">Profile Views</p>
                  <p className="mt-1 text-2xl sm:text-[28px] font-black tracking-tight text-[#11165A] tabular-nums leading-none">
                    {profileViewsQuery.isPending ? '…' : profileViewsQuery.isError ? '—' : profileViewsQuery.data?.total ?? 0}
                  </p>
                </div>
                <p className={`mt-3 text-[11.5px] font-semibold ${profileViewsQuery.isError ? 'text-[#D91B2B]' : 'text-emerald-700'}`}>
                  {profileViewsQuery.isError
                    ? 'Count unavailable'
                    : `Last 7 days: ${profileViewsQuery.data?.last7Days ?? 0}`}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenUpgrade}
                className="dash-panel-enter dash-stagger-4 dash-card-lift dash-press flex flex-col justify-between rounded-2xl border border-[#E8ECF4] bg-white p-4 sm:p-5 text-left shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF1FA] text-[#1F2687]">
                    <Crown className="h-[18px] w-[18px] text-[#D91B2B]" />
                  </div>
                  {isFreeMember && (
                    <span className="inline-flex items-center rounded-md bg-[#FFF1F2] px-2 py-0.5 text-[10.5px] font-bold text-[#D91B2B]">
                      Free
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <p className="text-xs font-medium text-[#64708F]">Membership Tier</p>
                  <p className="mt-1 text-xl sm:text-[22px] font-black capitalize tracking-tight text-[#11165A] leading-none">
                    {isFreeMember ? 'Free Plan' : `${currentUser.membershipPlan}`}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#1F2687]">
                  {isFreeMember ? 'View packages' : 'Manage plan'} <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            </div>

            {/* Asymmetric 8/4 Content Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left Column: Free Member Upgrade Strip + Recent Proposals */}
              <div className="xl:col-span-8 space-y-5">
                {isFreeMember && (
                  <section
                    aria-label="Free membership overview"
                    className="rounded-2xl border border-[#DCE1F0] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-bold text-[#D91B2B]">
                        <Sparkles className="h-3 w-3" />
                        Free Member · ফ্রি মেম্বার
                      </span>
                      <h2 className="text-[15px] sm:text-base font-bold text-[#11165A]">
                        Unlock verified contacts & direct proposals
                      </h2>
                      <p className="text-xs text-[#64708F] leading-relaxed max-w-xl">
                        Your free biodata is live. Choose a membership package anytime to view full profiles and connect with families directly.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {onBrowseProfiles && (
                        <button
                          type="button"
                          onClick={onBrowseProfiles}
                          className="dash-press inline-flex items-center gap-1.5 rounded-xl border border-[#E3E7F2] bg-[#F8FAFE] hover:bg-[#EEF1FA] px-3.5 py-2 text-xs font-bold text-[#1F2687] cursor-pointer"
                        >
                          <Heart className="h-3.5 w-3.5 text-[#D91B2B]" />
                          Browse
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenUpgrade}
                        className="dash-press dash-shimmer-btn inline-flex items-center gap-1.5 rounded-xl bg-[#D91B2B] hover:bg-[#b91422] px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                      >
                        <Crown className="h-3.5 w-3.5" />
                        View Packages
                      </button>
                    </div>
                  </section>
                )}

                <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E8ECF4] shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)] space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EEF1F7] pb-3.5">
                    <div>
                      <h3 className="text-[15px] sm:text-base font-bold text-[#11165A]">
                        Recent Marriage Proposals
                      </h3>
                    <p className="text-xs text-[#555E7A]">
                      Profiles who expressed interest in your matrimonial biodata
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setProposalSubTab('received'); setActiveTab('proposals'); }}
                    className="dash-press rounded-full bg-[#EEF1FA] hover:bg-[#1F2687] px-3 py-1.5 text-xs font-bold text-[#1F2687] hover:text-white cursor-pointer"
                  >
                    View All &rarr;
                  </button>
                </div>

                {receivedProposals.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DCE1F0] bg-[#F8FAFE] py-10 px-4 text-center space-y-2">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF1FA] text-[#1F2687]">
                      <Inbox className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-[#11165A]">No received proposals yet</p>
                    <p className="text-xs text-[#555E7A] max-w-sm mx-auto">
                      Browse verified candidates and express interest to start meaningful family conversations.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {receivedProposals.slice(0, 3).map((prop) => {
                      const sender = getProfileByCandidateId(prop.senderProfileId);
                      return (
                        <div
                          key={prop.id}
                          className="dash-card-lift p-4 rounded-2xl border border-[#E3E7F2] bg-[#F8FAFE] flex flex-col sm:flex-row items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4">
                            {sender?.avatar ? (
                              <img loading="lazy" decoding="async"
                                src={sender.avatar}
                                alt={prop.senderName}
                                className="w-14 h-14 rounded-xl object-cover border border-[#DCE1F0]"
                              />
                            ) : (
                              <div aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#DCE1F0] bg-[#EEF1FA] text-lg font-bold text-[#1F2687]">
                                {prop.senderName.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs sm:text-[13px] font-bold text-[#11165A]">
                                  {prop.senderName}
                                </h4>
                                <span className="font-mono text-[10px] font-semibold text-[#D91B2B] bg-[#FFF1F2] px-1.5 py-0.5 rounded">
                                  {prop.senderProfileId}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#555E7A]">
                                {sender?.profession || 'Profession not provided'} • {sender?.presentCity || 'Location not provided'}
                              </p>
                              <p className="text-[11px] text-[#333B5C] italic mt-1 line-clamp-1">
                                "{prop.message}"
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {prop.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onAcceptProposal(prop.id)}
                                  className="dash-press px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-sm cursor-pointer"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeclineProposal(prop.id)}
                                  className="dash-press px-3.5 py-1.5 rounded-full border border-[#DCE1F0] bg-white text-[#555E7A] text-xs font-semibold hover:bg-[#FFF1F2] hover:text-[#D91B2B] hover:border-[#FECDD3] cursor-pointer"
                                >
                                  Decline
                                </button>
                              </>
                            ) : (
                              <span className={`text-xs font-bold capitalize px-3 py-1 rounded-full ${
                                prop.status === 'accepted' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-[#FFF1F2] text-[#D91B2B] border border-[#FECDD3]'
                              }`}>
                                {prop.status}
                              </span>
                            )}
                            {sender && (
                              <button
                                type="button"
                                onClick={() => onViewProfile(sender)}
                                className="dash-press p-2 rounded-full border border-[#DCE1F0] bg-white text-[#1F2687] hover:bg-[#EEF1FA] cursor-pointer"
                                title="View candidate profile"
                                aria-label="View candidate profile"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                </div>
              </div>

              {/* Right Column: Biodata Readiness + Quick Actions + Official Desk */}
              <div className="xl:col-span-4 space-y-5">
                {/* Biodata Readiness card (matches Admin Profile Overview card) */}
                <div className="rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-bold text-[#11165A]">Biodata Readiness</h3>
                    <span className="rounded-md bg-[#EEF1FA] px-2 py-0.5 text-[11px] font-bold text-[#1F2687] tabular-nums">
                      {profileCompleteness.pct}%
                    </span>
                  </div>
                  <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF1F7]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${profileCompleteness.pct}%`,
                        background:
                          profileCompleteness.pct >= 85
                            ? '#10B981'
                            : 'linear-gradient(90deg, #11165A 0%, #1F2687 60%, #D91B2B 100%)',
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-[#64708F] tabular-nums">
                    {profileCompleteness.done} of {profileCompleteness.total} key biodata sections filled
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('edit-profile')}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1F2687] hover:text-[#D91B2B] cursor-pointer"
                  >
                    {profileCompleteness.pct < 100 ? 'Complete biodata' : 'Review biodata'} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Quick Actions list */}
                <div className="rounded-2xl border border-[#E8ECF4] bg-white p-5 shadow-[0_6px_22px_-18px_rgba(17,22,90,0.2)]">
                  <h3 className="text-[15px] font-bold text-[#11165A]">Quick Actions</h3>
                  <div className="mt-3 space-y-2">
                    {[
                      {
                        label: 'Review Received Proposals',
                        Icon: Inbox,
                        badge: pendingReceived,
                        badgeCls: 'bg-[#FFF1F2] text-[#D91B2B]',
                        action: () => { setProposalSubTab('received'); setActiveTab('proposals'); },
                      },
                      {
                        label: 'Update My Biodata',
                        Icon: Edit3,
                        badge: undefined,
                        badgeCls: '',
                        action: () => setActiveTab('edit-profile'),
                      },
                      ...(onBrowseProfiles
                        ? [{
                            label: 'Browse Verified Profiles',
                            Icon: Heart,
                            badge: undefined,
                            badgeCls: '',
                            action: () => onBrowseProfiles(),
                          }]
                        : []),
                      {
                        label: 'Contact Matchmaker',
                        Icon: PhoneCall,
                        badge: undefined,
                        badgeCls: '',
                        action: () => setActiveTab('counselor'),
                      },
                    ].map(({ label, Icon, badge, badgeCls, action }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={action}
                        className="dash-press flex w-full items-center gap-2.5 rounded-xl border border-[#E8ECF4] bg-[#FAFBFD] px-3 py-2.5 text-left text-[13px] font-semibold text-[#11165A] hover:border-[#C7CEE8] hover:bg-[#F3F6FC] cursor-pointer"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#555E7A]" />
                        <span className="flex-1 truncate">{label}</span>
                        {badge !== undefined && badge > 0 && (
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none ${badgeCls}`}>
                            {badge}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#8B93B0]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Proposals Management */}
        {activeTab === 'proposals' && (
          <div key="tab-proposals" className="dash-panel-enter bg-white rounded-3xl p-5 sm:p-8 border border-[#E3E7F2] shadow-[0_14px_34px_-26px_rgba(17,22,90,0.18)] space-y-6">
            {/* Sub-tabs: Received vs Sent */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E7F2] pb-4">
              <div className="inline-flex gap-1.5 rounded-full bg-[#F4F6FB] border border-[#E3E7F2] p-1">
                <button
                  type="button"
                  onClick={() => setProposalSubTab('received')}
                  className={`dash-press px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
                    proposalSubTab === 'received'
                      ? 'bg-[#1F2687] text-white shadow-sm'
                      : 'text-[#555E7A] hover:text-[#11165A]'
                  }`}
                >
                  Received Proposals ({receivedProposals.length})
                </button>
                <button
                  type="button"
                  onClick={() => setProposalSubTab('sent')}
                  className={`dash-press px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
                    proposalSubTab === 'sent'
                      ? 'bg-[#1F2687] text-white shadow-sm'
                      : 'text-[#555E7A] hover:text-[#11165A]'
                  }`}
                >
                  Sent Proposals ({sentProposals.length})
                </button>
              </div>

              <span className="text-xs text-[#555E7A] hidden sm:inline">
                Formal expressions of interest between families
              </span>
            </div>

            {/* List */}
            {proposalSubTab === 'received' ? (
              receivedProposals.length === 0 ? (
                <div key="sub-received-empty" className="dash-panel-enter py-12 text-center text-[#555E7A] text-xs">
                  No proposals received yet.
                </div>
              ) : (
                <div key="sub-received" className="dash-panel-enter space-y-3">
                  {receivedProposals.map((prop) => {
                    const sender = getProfileByCandidateId(prop.senderProfileId);
                    return (
                      <div
                        key={prop.id}
                        className="dash-card-lift p-4 sm:p-5 rounded-2xl border border-[#E3E7F2] bg-[#F8FAFE] flex flex-col sm:flex-row items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          {sender?.avatar ? (
                            <img loading="lazy" decoding="async"
                              src={sender.avatar}
                              alt={prop.senderName}
                              className="w-16 h-16 rounded-2xl object-cover border border-[#DCE1F0] shadow-xs"
                            />
                          ) : (
                            <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DCE1F0] bg-[#EEF1FA] text-lg font-bold text-[#1F2687]">
                              {prop.senderName.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-[#11165A] font-display">
                                {prop.senderName}
                              </h4>
                              <span className="font-mono text-xs font-semibold text-[#D91B2B] bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 rounded-full">
                                {prop.senderProfileId}
                              </span>
                            </div>
                            <p className="text-xs text-[#555E7A]">
                              {[sender?.profession, sender?.presentCity, sender?.presentCountry].filter(Boolean).join(' • ') || 'Details not available'}
                            </p>
                            <p className="text-xs text-[#333B5C] italic bg-white border border-[#E3E7F2] p-2.5 rounded-xl mt-1 max-w-xl">
                              "{prop.message}"
                            </p>
                            <span className="text-[10px] text-[#7A83A1] block">
                              Received on {prop.createdAt}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-2 shrink-0 w-full sm:w-auto">
                          {sender && (
                            <button
                              type="button"
                              onClick={() => onViewProfile(sender)}
                              className="dash-press w-full sm:w-auto px-4 py-2 rounded-full border border-[#DCE1F0] bg-white text-[#1F2687] text-xs font-bold hover:bg-[#EEF1FA] cursor-pointer"
                            >
                              View Biodata
                            </button>
                          )}
                          {prop.status === 'pending' ? (
                            <div className="flex gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => onAcceptProposal(prop.id)}
                                className="dash-press flex-1 sm:flex-none px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                              >
                                Accept & Unlock Contact
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeclineProposal(prop.id)}
                                className="dash-press flex-1 sm:flex-none px-3.5 py-2 rounded-full border border-[#DCE1F0] bg-white text-[#555E7A] hover:bg-[#FFF1F2] hover:text-[#D91B2B] hover:border-[#FECDD3] text-xs font-semibold cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          ) : (
                            <span className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border ${
                              prop.status === 'accepted' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-[#FFF1F2] text-[#D91B2B] border-[#FECDD3]'
                            }`}>
                              Status: {prop.status}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              sentProposals.length === 0 ? (
                <div key="sub-sent-empty" className="dash-panel-enter py-12 text-center text-[#555E7A] text-xs">
                  You haven't sent any marriage proposals yet.
                </div>
              ) : (
                <div key="sub-sent" className="dash-panel-enter space-y-3">
                  {sentProposals.map((prop) => {
                    const receiver = getProfileByCandidateId(prop.receiverProfileId);
                    return (
                      <div
                        key={prop.id}
                        className="dash-card-lift p-4 sm:p-5 rounded-2xl border border-[#E3E7F2] bg-[#F8FAFE] flex flex-col sm:flex-row items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          {receiver?.avatar ? (
                            <img loading="lazy" decoding="async"
                              src={receiver.avatar}
                              alt={prop.receiverName}
                              className="w-16 h-16 rounded-2xl object-cover border border-[#DCE1F0]"
                            />
                          ) : (
                            <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DCE1F0] bg-[#EEF1FA] text-lg font-bold text-[#1F2687]">
                              {prop.receiverName.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-[#11165A] font-display">
                                {prop.receiverName}
                              </h4>
                              <span className="font-mono text-xs font-semibold text-[#D91B2B] bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 rounded-full">
                                {prop.receiverProfileId}
                              </span>
                            </div>
                            <p className="text-xs text-[#555E7A]">
                              {[receiver?.profession, receiver?.presentCity].filter(Boolean).join(' • ') || 'Details not available'}
                            </p>
                            <p className="text-xs text-[#333B5C] italic">
                              "{prop.message}"
                            </p>
                            <span className="text-[10px] text-[#7A83A1] block">
                              Sent on {prop.createdAt}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border ${
                            prop.status === 'accepted'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : prop.status === 'pending'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-[#FFF1F2] text-[#D91B2B] border-[#FECDD3]'
                          }`}>
                            {prop.status === 'pending' ? 'Pending Consideration' : prop.status}
                          </span>
                          {receiver && (
                            <button
                              type="button"
                              onClick={() => onViewProfile(receiver)}
                              className="dash-press px-4 py-1.5 rounded-full border border-[#DCE1F0] bg-white text-[#1F2687] text-xs font-bold hover:bg-[#EEF1FA] cursor-pointer"
                            >
                              View Profile
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>
        )}

        {/* TAB 3: Edit Profile (4-Step Comprehensive Biodata Editor) */}
        {activeTab === 'edit-profile' && (
          <EditBiodataSection
            currentUser={currentUser}
            myProfile={myProfile}
            onUpdateProfile={(updated) => {
              onUpdateProfile(updated);
            }}
            onCancel={() => setActiveTab('overview')}
          />
        )}

        {/* TAB 4: Counselor / Matchmaker Desk */}
        {activeTab === 'counselor' && (
          <div key="tab-counselor" className="dash-panel-enter bg-white rounded-3xl p-5 sm:p-8 border border-[#E3E7F2] shadow-[0_14px_34px_-26px_rgba(17,22,90,0.18)] space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-6 border-b border-[#E3E7F2] pb-6">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#11165A] to-[#1F2687] flex items-center justify-center p-3 shadow-md border-2 border-white ring-2 ring-[#EEF1FA] shrink-0">
                <BrandLogo size="sm" variant="icon-only" inverted />
              </div>
              <div className="space-y-1.5 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-0.5 rounded-full border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Shadikabbo.com Matchmaker Support Active
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-[#11165A] font-display">
                  Shadikabbo.com Relationship Desk
                </h3>
                <p className="text-xs text-[#555E7A] font-medium">
                  Official Matchmaking Advisors • Head Office (Gulshan-2, Dhaka)
                </p>
                <p className="text-xs text-[#333B5C] max-w-xl pt-1 leading-relaxed">
                  "আমাদের টিম সম্মানিত পরিবারবর্গের জন্য নিরাপদ ও মর্যাদাশীল পাত্র-পাত্রী বাছাই এবং অভিভাবক সমন্বয়ে সার্বক্ষণিক কাজ করে। যেকোনো তথ্যে লাইভ চ্যাট অথবা সরাসরি হেল্পলাইনে কল করুন।"
                </p>
              </div>
            </div>

            {/* Counselor Contact Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="dash-card-lift p-5 rounded-2xl bg-[#F8FAFE] border border-[#E3E7F2] space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] flex items-center justify-center text-[#D91B2B]">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-[#11165A]">Direct Phone Call</h4>
                  <p className="font-mono text-xs font-bold text-[#D91B2B]">{helplineDisplay}</p>
                </div>
                <a
                  href={`tel:${helplineNumber}`}
                  className="dash-press dash-shimmer-btn w-full py-2.5 bg-[#D91B2B] hover:bg-[#b91422] text-white rounded-full text-xs font-bold text-center block shadow-sm cursor-pointer"
                >
                  Call Now (সরাসরি কল)
                </a>
              </div>

              <div className="dash-card-lift p-5 rounded-2xl bg-[#F8FAFE] border border-[#E3E7F2] space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-[#11165A]">Live Support Chat</h4>
                  <p className="text-xs text-emerald-700 font-semibold">● Active Board (অনলাইন)</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLiveChatOpen(true)}
                  className="dash-press w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-sm cursor-pointer"
                >
                  Open Live Chat Board
                </button>
              </div>

              <div className="dash-card-lift p-5 rounded-2xl bg-[#F8FAFE] border border-[#E3E7F2] space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF1FA] border border-[#DCE1F0] text-[#1F2687] flex items-center justify-center">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-[#11165A]">Office Appointment</h4>
                  <p className="text-xs text-[#555E7A]">Gulshan-2, Dhaka-1212</p>
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Appointment Requested', 'Our front desk will contact you to confirm a meeting at the Gulshan office.', 'info')}
                  className="dash-press w-full py-2.5 bg-white border border-[#DCE1F0] text-[#1F2687] rounded-full text-xs font-bold hover:bg-[#EEF1FA] cursor-pointer"
                >
                  Book Office Visit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full Page Shadikabbo Live Chat Board Modal */}
      <ShadikabboLiveChatModal
        isOpen={isLiveChatOpen}
        onClose={() => setIsLiveChatOpen(false)}
        helplineNumber={helplineNumber}
        userName={currentUser.name}
      />
    </DashboardShell>
  );
};
