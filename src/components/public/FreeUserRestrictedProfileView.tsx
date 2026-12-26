import React from 'react';
import { ArrowRight, CheckCircle2, Crown, UsersRound } from 'lucide-react';
import { UserAccount } from '../../types';

interface FreeUserRestrictedProfileViewProps {
  currentUser: UserAccount | null;
  onOpenUpgrade: () => void;
}

export const FreeUserRestrictedProfileView: React.FC<FreeUserRestrictedProfileViewProps> = ({
  currentUser,
  onOpenUpgrade,
}) => {
  const hasPaidPlan = Boolean(currentUser && currentUser.membershipPlan !== 'free');
  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="dash-panel-enter overflow-hidden rounded-3xl border border-[#E3E7F2] bg-white shadow-[0_24px_60px_-28px_rgba(17,22,90,0.24)]">
        <div
          className="relative overflow-hidden px-6 py-8 text-white sm:px-10 sm:py-9"
          style={{
            background:
              'radial-gradient(520px 220px at 90% 0%, rgba(217, 27, 43, 0.28), transparent 65%), linear-gradient(115deg, #11165A 0%, #1F2687 65%, #161E6E 100%)',
          }}
        >
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/14 border border-white/20 text-white shadow-sm">
              <Crown className="h-7 w-7 text-[#ff6b77]" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffd4d8]">
                Membership access
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl font-display">
                {hasPaidPlan ? 'Full biodata access is not enabled' : 'Unlock the full profile directory'}
              </h1>
            </div>
          </div>
          <p className="relative mt-4 max-w-2xl text-sm leading-relaxed text-white/90">
            {currentUser?.name ? `Hello ${currentUser.name}, ` : ''}
            {hasPaidPlan
              ? 'Your paid package is active, but full biodata viewing was not included in its manual access grant. Contact the Super Admin to enable it.'
              : 'Choose an active membership package to view complete biodata and send proposals. The package duration is shown before checkout.'}
          </p>
        </div>

        <div className="grid gap-7 p-6 sm:grid-cols-[1fr_auto] sm:p-10">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#11165A] font-display">Membership includes</h2>
            <ul className="space-y-3 text-sm text-[#333B5C]">
              {[
                'Browse active matrimonial profiles and their biodata',
                'Send and receive marriage proposals',
                'Access follows the selected package duration',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF1FA] text-[#1F2687]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-2xl border border-[#E3E7F2] bg-[#F6F8FC] px-4 py-3 text-xs leading-relaxed text-[#555E7A]">
              Contact details and private photographs remain protected according to each profile’s privacy settings.
            </div>
          </div>

          <div className="flex flex-col items-start justify-center gap-3.5 border-t border-[#E3E7F2] pt-5 sm:items-end sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
            <div className="flex items-center gap-2 rounded-xl border border-[#DCE1F0] bg-[#EEF1FA] px-3.5 py-2 text-xs font-bold text-[#1F2687]">
              <UsersRound className="h-4 w-4 text-[#D91B2B]" />
              Current plan: {hasPaidPlan ? `${currentUser?.membershipPlan} package` : 'Free'}
            </div>
            {!hasPaidPlan && (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="dash-press dash-shimmer-btn inline-flex items-center gap-2 rounded-full bg-[#D91B2B] px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_26px_-12px_rgba(217,27,43,0.65)] hover:bg-[#b91422] cursor-pointer"
              >
                <span>View membership packages</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
