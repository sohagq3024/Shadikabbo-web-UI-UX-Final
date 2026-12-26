import React, { useState } from 'react';
import { useDialogDismiss } from '../common/useDialogDismiss';
import { MatrimonialProfile, SiteSettings, UserAccount } from '../../types';
import {
  X,
  Heart,
  Send,
  MapPin,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  Phone,
  Mail,
  User,
  Sparkles,
  Calendar,
  Share2,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '../common/Toast';
import { ProfileCv, printProfileCv } from '../common/ProfileCv';

interface ProfileDetailModalProps {
  profile: MatrimonialProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSendProposal: (profile: MatrimonialProfile) => void;
  onShortlist: (profile: MatrimonialProfile) => void;
  isShortlisted: boolean;
  isBiodataLoading?: boolean;
  hasProposalSent: boolean;
  currentUser?: UserAccount | null;
  onOpenLogin?: () => void;
  onOpenUpgrade?: () => void;
  siteSettings?: SiteSettings;
}

export const ProfileDetailModal: React.FC<ProfileDetailModalProps> = ({
  profile,
  isOpen,
  onClose,
  onSendProposal,
  onShortlist,
  isShortlisted,
  isBiodataLoading = false,
  hasProposalSent,
  currentUser,
  onOpenLogin,
  onOpenUpgrade,
  siteSettings,
}) => {
  const { showToast } = useToast();
  const overlay = useDialogDismiss(isOpen, onClose);
  const [activeTab, setActiveTab] = useState<'overview' | 'career' | 'family' | 'preference' | 'contact'>('overview');

  if (!isOpen || !profile) return null;

  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'super_admin' || currentUser?.role === 'superadmin';
  const isOwner = Boolean(currentUser && currentUser.id === profile.userId);
  const showContact = isStaff || isOwner;
  const isFreeMember = currentUser?.role === 'user' && currentUser.membershipPlan === 'free';
  const lacksProfileAccess = currentUser?.role === 'user' && currentUser.canViewAllProfiles !== true;
  const isProfileViewRestricted = !showContact && (!currentUser || lacksProfileAccess);
  const showPhoneOnly = currentUser?.role === 'user' &&
    currentUser.canViewAllProfiles === true &&
    currentUser.membershipPlan !== 'free' &&
    !isBiodataLoading &&
    profile.manualMatchmakingOnly !== true;
  const canSendProposal = currentUser?.role === 'user' &&
    currentUser.canViewAllProfiles === true &&
    currentUser.membershipPlan !== 'free' &&
    !isBiodataLoading &&
    profile.manualMatchmakingOnly !== true;
  const helplineDisplay = siteSettings?.helplinePhone1?.trim() || siteSettings?.callbackPhone?.trim() || '';
  const helplineNumber = helplineDisplay.replace(/[^\d+]/g, '');

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Link Copied', `Biodata link for ${profile.name} (${profile.profileId}) copied to clipboard.`, 'info');
  };

  return (
    <div ref={overlay} data-dialog-overlay className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[calc(100dvh-1.5rem)] flex flex-col">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#D91B2B] bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
              {profile.profileId}
            </span>
            {profile.isVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Biodata
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors"
              title="Share profile"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {/* Header summary banner */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-slate-100">
            <div className="relative shrink-0">
              <img loading="lazy" decoding="async"
                src={profile.avatar}
                alt={profile.name}
                className="w-32 h-32 sm:w-36 sm:h-36 rounded-2xl object-cover shadow-lg border-2 border-white ring-1 ring-slate-200"
              />
              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1f2687] text-white shadow-xs">
                {profile.gender === 'Female' ? 'Bride' : profile.gender === 'Male' ? 'Groom' : 'Candidate'}
              </span>
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 font-display">
                  {profile.name}
                </h3>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {profile.age} Years • {profile.height}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  {profile.profession}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D91B2B]" />
                  {profile.presentCity}, {profile.presentCountry}
                </span>
              </div>


              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {canSendProposal && (
                  <button
                    onClick={() => onSendProposal(profile)}
                    disabled={hasProposalSent}
                    className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                      hasProposalSent
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-[#D91B2B] hover:bg-[#b91422] text-white shadow-md shadow-rose-600/20'
                    }`}
                  >
                    {hasProposalSent ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Proposal Sent
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Send Marriage Proposal
                      </>
                    )}
                  </button>
                )}

                <button
                  onClick={() => onShortlist(profile)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    isShortlisted
                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isShortlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
                  {isShortlisted ? 'Shortlisted' : 'Shortlist'}
                </button>
              </div>
            </div>
          </div>

          {/* Only paid members with full-profile access can open complete biodata. */}
          {isProfileViewRestricted ? (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
              <h4 className="text-sm font-bold text-[#1f2687]">
                {!currentUser
                  ? 'Sign in to view full biodata'
                  : isFreeMember
                    ? 'Paid membership required'
                    : 'Full biodata access is not enabled'}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {!currentUser
                  ? 'Complete biodata is available to paid members with full profile access. Personal contact details and private photos remain protected.'
                  : isFreeMember
                    ? 'Choose an active paid package to browse complete biodata. Free accounts cannot open the full profile directory.'
                    : 'Your paid account does not currently include full profile access. Ask the Super Admin to enable it for your membership.'}
              </p>
              {!currentUser && onOpenLogin && (
                <button
                  onClick={onOpenLogin}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#D91B2B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#b91422]"
                >
                  <User className="h-3.5 w-3.5" />
                  Sign in
                </button>
              )}
              {isFreeMember && onOpenUpgrade && (
                <button
                  onClick={onOpenUpgrade}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#D91B2B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#b91422]"
                >
                  View membership packages
                </button>
              )}
            </div>
          ) : isBiodataLoading ? (
            <div role="status" className="flex min-h-56 items-center justify-center gap-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-600">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#1f2687] border-t-transparent" />
              Loading complete biodata…
            </div>
          ) : (
            <>
              {profile.manualMatchmakingOnly && (
                <section className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                  <h4 className="text-sm font-bold text-[#1f2687]">Manual matchmaking</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    This member is available through manual matchmaking. Share profile ID <strong className="font-mono">{profile.profileId}</strong> with the Shadikabbo team to coordinate an introduction. Member phone, email, and address are not shown.
                  </p>
                  {helplineNumber && (
                    <a
                      href={`tel:${helplineNumber}`}
                      className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#1f2687] px-4 py-2 text-xs font-bold text-white hover:bg-[#161c65]"
                    >
                      <Phone className="h-4 w-4" />
                      Call matchmaking team {helplineDisplay}
                    </a>
                  )}
                </section>
              )}
              <div className="flex justify-end">
                <button type="button" onClick={() => printProfileCv(profile, { showContact, showPhoneOnly, showPhoto: true })} className="rounded-md bg-[#1f2687] px-3 py-1.5 text-xs font-bold text-white">Download / Print PDF</button>
              </div>
              <ProfileCv profile={profile} showContact={showContact} showPhoneOnly={showPhoneOnly} showPhoto />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
