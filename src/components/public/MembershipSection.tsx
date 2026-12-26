import React, { useEffect, useState } from 'react';
import { EpsBillingDetails, MatrimonialProfile, MembershipPlan, SiteSettings, UserAccount } from '../../types';
import { MEMBERSHIP_PLANS } from '../../data/mockData';
import { Check, Sparkles, Crown, ArrowRight, PhoneCall, ShieldCheck, Gem, X } from 'lucide-react';
import { useToast } from '../common/Toast';
import { customFetch } from '@workspace/api-client-react';
import { BANGLADESH_DIVISIONS } from '../../utils/paymentBilling';

interface EpsPaymentStatus {
  enabled: boolean;
  environment: 'live';
}

type BillingField = keyof EpsBillingDetails;
type BillingErrors = Partial<Record<BillingField, string>>;
const PAYMENT_BILLING_FIELDS: BillingField[] = [
  'name',
  'email',
  'phone',
  'address',
  'city',
  'state',
  'postcode',
  'country',
];
const BILLING_FIELD_LABELS: Record<BillingField, string> = {
  name: 'পূর্ণ নাম',
  email: 'ইমেইল',
  phone: 'মোবাইল নম্বর',
  address: 'ঠিকানা',
  city: 'শহর',
  state: 'বিভাগ',
  postcode: 'পোস্টকোড',
  country: 'দেশ',
};

const normalizeBdPhone = (value: string) => {
  const compact = value.replace(/[\s()-]/g, '');
  return compact.replace(/^\+?880/, '0');
};

const validateBilling = (billing: EpsBillingDetails): BillingErrors => {
  const errors: BillingErrors = {};
  if (!billing.name.trim()) errors.name = 'আপনার নাম লিখুন।';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billing.email.trim())) errors.email = 'সঠিক ইমেইল ঠিকানা লিখুন।';
  if (!/^01[3-9]\d{8}$/.test(normalizeBdPhone(billing.phone))) errors.phone = 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।';
  if (billing.address.trim().length < 2) errors.address = 'সম্পূর্ণ ঠিকানা লিখুন।';
  if (!billing.city.trim()) errors.city = 'শহরের নাম লিখুন।';
  if (!BANGLADESH_DIVISIONS.includes(billing.state as typeof BANGLADESH_DIVISIONS[number])) errors.state = 'বিভাগ নির্বাচন করুন।';
  if (!billing.postcode.trim()) errors.postcode = 'পোস্টকোড লিখুন।';
  if (!billing.country.trim()) errors.country = 'দেশের নাম লিখুন।';
  return errors;
};

interface MembershipSectionProps {
  currentPlanId?: string;
  onSelectPlan: (plan: MembershipPlan, billing: EpsBillingDetails) => void | Promise<void>;
  isLoggedIn: boolean;
  currentUser?: UserAccount | null;
  userProfile?: MatrimonialProfile | null;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  plans?: MembershipPlan[];
  siteSettings?: SiteSettings;
  isLoading?: boolean;
  plansLoadError?: boolean;
  isStandalone?: boolean;
}

export const MembershipSection: React.FC<MembershipSectionProps> = ({
  currentPlanId = 'basic',
  onSelectPlan,
  isLoggedIn,
  currentUser,
  userProfile,
  onOpenLogin,
  onOpenRegister,
  plans,
  siteSettings,
  isLoading,
  plansLoadError = false,
  isStandalone = false,
}) => {
  const { showToast } = useToast();
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<MembershipPlan | null>(null);
  const [billingPlanForModal, setBillingPlanForModal] = useState<MembershipPlan | null>(null);
  const [billingDraft, setBillingDraft] = useState<EpsBillingDetails | null>(null);
  const [billingFieldsToCollect, setBillingFieldsToCollect] = useState<BillingField[]>([]);
  const [billingErrors, setBillingErrors] = useState<BillingErrors>({});
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [isPreparingPayment, setIsPreparingPayment] = useState(false);
  const [epsStatus, setEpsStatus] = useState<EpsPaymentStatus | null>(null);

  useEffect(() => {
    let isMounted = true;
    void customFetch<EpsPaymentStatus>('/api/payments/eps/status')
      .then((status) => {
        if (isMounted) setEpsStatus(status);
      })
      .catch(() => {
        if (isMounted) setEpsStatus({ enabled: false, environment: 'live' });
      });
    return () => { isMounted = false; };
  }, []);

  const startPayment = async (plan: MembershipPlan, billingDetails: EpsBillingDetails) => {
    if (isStartingPayment) return;
    setIsStartingPayment(true);
    try {
      await onSelectPlan(plan, billingDetails);
    } catch {
      // The caller displays the specific checkout error.
    } finally {
      // A role/configuration guard can return without navigating; never leave
      // the checkout button disabled indefinitely in that case.
      setIsStartingPayment(false);
    }
  };

  // Filter out any free plan so only the 3 paid premium tiers are displayed
  const paidPlans = (plans ?? MEMBERSHIP_PLANS).filter((p) => p.id !== 'free');
  const SectionHeading = isStandalone ? 'h1' : 'h2';

  const handlePlanClick = async (plan: MembershipPlan) => {
    if (!isLoggedIn) {
      setSelectedPlanForModal(plan);
      return;
    }
    if (isPreparingPayment || isStartingPayment) return;

    setIsPreparingPayment(true);
    try {
      let status = epsStatus;
      if (!status) {
        try {
          status = await customFetch<EpsPaymentStatus>('/api/payments/eps/status');
          setEpsStatus(status);
        } catch {
          showToast('পেমেন্ট শুরু করা যাচ্ছে না', 'অনলাইন পেমেন্টের অবস্থা যাচাই করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।', 'error');
          return;
        }
      }
      if (!status.enabled) {
        showToast('অনলাইন পেমেন্ট চালু নেই', siteSettings?.helplinePhone1 ? `সহায়তার জন্য ${siteSettings.helplinePhone1} নম্বরে যোগাযোগ করুন।` : 'অনুগ্রহ করে পরে আবার চেষ্টা করুন।', 'info');
        return;
      }

      const profileCity = userProfile?.presentCity?.trim() || '';
      const profilePhone = normalizeBdPhone(userProfile?.phone || '');
      const accountPhone = normalizeBdPhone(currentUser?.phone || '');
      const profileEmail = userProfile?.email?.trim() || '';
      const accountEmail = currentUser?.email?.trim() || '';
      const registeredBilling: EpsBillingDetails = {
        name: userProfile?.name || currentUser?.name || '',
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileEmail) ? profileEmail : accountEmail || profileEmail,
        phone: /^01[3-9]\d{8}$/.test(profilePhone) ? profilePhone : accountPhone || profilePhone,
        address: userProfile?.presentAddress || '',
        city: profileCity,
        state: userProfile?.billingState?.trim() || '',
        postcode: userProfile?.billingPostcode?.trim() || '',
        country: userProfile?.presentCountry?.trim() || '',
      };
      const missingFields = Object.keys(validateBilling(registeredBilling)) as BillingField[];
      if (missingFields.length > 0) {
        setBillingDraft(registeredBilling);
        setBillingFieldsToCollect(missingFields);
        setBillingErrors({});
        setBillingPlanForModal(plan);
        return;
      }
      await startPayment(plan, registeredBilling);
    } finally {
      setIsPreparingPayment(false);
    }
  };

  const updateBillingField = (field: BillingField, value: string) => {
    setBillingDraft((current) => current ? { ...current, [field]: value } : current);
    setBillingErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submitBillingDetails = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!billingDraft || !billingPlanForModal) return;
    const errors = validateBilling(billingDraft);
    setBillingErrors(errors);
    const invalidFields = Object.keys(errors) as BillingField[];
    if (invalidFields.length) {
      setBillingFieldsToCollect((current) => [...new Set([...current, ...invalidFields])]);
      return;
    }
    await startPayment(billingPlanForModal, billingDraft);
  };

  const closeBillingModal = () => {
    if (isStartingPayment) return;
    setBillingPlanForModal(null);
    setBillingDraft(null);
    setBillingFieldsToCollect([]);
    setBillingErrors({});
  };

  return (
    <section
      id="membership-section"
      className={`relative overflow-hidden ${isStandalone ? 'public-membership-standalone bg-transparent' : 'home-membership-theme bg-gradient-to-br from-[#02061f] via-[#1f2687]/90 to-[#040827]'} text-white py-6 sm:py-8 transition-all duration-300 ${isStandalone ? '' : '-mt-1'}`}
    >
      {!isStandalone && (
        <>
          {/* Dynamic animated background layers remain on the homepage section. */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#030722] via-[#1f2687]/80 to-[#04092b] animate-color-shift pointer-events-none" />
          <div className="absolute -top-40 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-[#E60000]/20 via-rose-600/10 to-transparent rounded-full brand-static-glow pointer-events-none" />
          <div className="absolute -bottom-40 right-10 w-96 h-96 bg-[#1f2687]/50 rounded-full brand-static-glow pointer-events-none animate-glow-pulse" />
        </>
      )}

      <div className="relative max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        {/* Section Header - Big, Bold, Luxury Premium Design */}
        <div className="text-center max-w-4xl mx-auto mb-5 sm:mb-8 space-y-2 sm:space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EEF1FA] border border-[#C7CEE8] text-[#1F2687] text-[11px] sm:text-xs font-bold tracking-widest uppercase">
            <Crown className="w-3.5 h-3.5 text-[#D91B2B] shrink-0" />
            <span className="text-[#1F2687] font-extrabold">
              VIP & Premium Access
            </span>
          </div>

          <SectionHeading className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black font-display tracking-tight text-[#11165A] leading-tight uppercase">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1F2687] to-[#D91B2B]">
              {siteSettings?.membershipSectionTitle ? siteSettings.membershipSectionTitle.split(' ')[0] : 'Shadikabbo.com'}
            </span>{' '}
            <span className="text-[#11165A]">
              {siteSettings?.membershipSectionTitle && siteSettings.membershipSectionTitle.split(' ').length > 1
                ? siteSettings.membershipSectionTitle.split(' ').slice(1).join(' ')
                : 'Membership'}
            </span>
          </SectionHeading>

          <p className="text-xs sm:text-sm md:text-base font-medium text-[#555E7A] max-w-2xl mx-auto leading-relaxed">
            {siteSettings?.membershipSectionSubtitle || "Choose the dignified package tailored to your family's matrimonial search"}
          </p>

          <div className="flex items-center justify-center gap-3 pt-1">
            <div className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent via-[#1F2687]/35 to-transparent" />
            <Gem className="w-3.5 h-3.5 text-[#D91B2B]" />
            <div className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent via-[#1F2687]/35 to-transparent" />
          </div>
        </div>

        {/* Responsive membership cards: one column on phones, then two and three columns. */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 items-stretch pt-1.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white/5 rounded-2xl sm:rounded-3xl border border-white/10 animate-pulse h-56 sm:h-72" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 items-stretch pt-1.5">
            {paidPlans.length === 0 ? (
              <p
                role={plansLoadError ? 'alert' : 'status'}
                data-testid="status-membership-plans"
                className="col-span-3 rounded-xl border border-[#DCE1F0] bg-[#F5F7FC] px-4 py-6 text-center text-sm text-[#333B5C]"
              >
                {plansLoadError
                  ? 'Membership packages could not be loaded. Please refresh and try again.'
                  : 'No active membership packages are available right now.'}
              </p>
            ) : paidPlans.map((plan) => {
              const isCurrent = currentPlanId === plan.id;
              const isPopular = plan.isPopular;
              const isVIP = plan.id === 'special';

            // Card Style Configurations for Premium Aesthetics
            let cardClasses = 'relative rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7 transition-all duration-300 flex flex-col justify-between ';
            if (isPopular) {
              cardClasses += 'bg-gradient-to-b from-[#182668] via-[#121c4e] to-[#0d143a] text-white border-2 border-amber-400/90 shadow-xl sm:shadow-2xl sm:-translate-y-2 ring-1 sm:ring-2 ring-amber-400/30';
            } else if (isVIP) {
              cardClasses += 'bg-gradient-to-b from-[#171923] via-[#1c1626] to-[#0f111a] text-white border border-rose-500/40 shadow-lg sm:shadow-xl hover:shadow-2xl hover:border-rose-400';
            } else {
              cardClasses += 'bg-gradient-to-b from-[#111f4d] via-[#0c1638] to-[#070e24] text-white border border-cyan-400/40 shadow-xl sm:shadow-2xl hover:shadow-2xl hover:border-cyan-400/80';
            }

            return (
              <div
                key={plan.id}
                className={`${cardClasses}${isStandalone ? ` public-membership-plan${isPopular ? ' public-membership-plan-featured' : ''}` : ''}`}
              >
                {/* Popular / VIP / Smart Starter Ribbon */}
                {isPopular && (
                  <div className="absolute -top-2.5 sm:-top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 via-rose-500 to-[#D91B2B] text-white text-[10px] sm:text-[10px] font-extrabold uppercase tracking-widest px-2.5 sm:px-3 py-1 rounded-full shadow-md flex items-center gap-1 whitespace-nowrap z-10">
                    <Sparkles className="w-3 h-3 text-amber-200" />
                    <span className="hidden sm:inline">RECOMMENDED</span>
                    <span className="sm:hidden">POPULAR</span>
                  </div>
                )}
                {isVIP && (
                  <div className="absolute -top-2.5 sm:-top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-rose-700 via-purple-700 to-amber-600 text-white text-[10px] sm:text-[10px] font-extrabold uppercase tracking-widest px-2.5 sm:px-3 py-1 rounded-full shadow-md flex items-center gap-1 whitespace-nowrap z-10">
                    <Crown className="w-3 h-3 text-amber-300" />
                    <span>VIP ELITE</span>
                  </div>
                )}
                {!isPopular && !isVIP && (
                  <div className="absolute -top-2.5 sm:-top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 text-white text-[10px] sm:text-[10px] font-extrabold uppercase tracking-widest px-2.5 sm:px-3 py-1 rounded-full shadow-md flex items-center gap-1 whitespace-nowrap z-10">
                    <ShieldCheck className="w-3 h-3 text-cyan-200" />
                    <span className="hidden sm:inline">STARTER SMART</span>
                    <span className="sm:hidden">SMART</span>
                  </div>
                )}

                <div>
                  {/* Top Badge & Duration */}
                  <div className="flex items-center justify-between mb-1.5 sm:mb-3 gap-1">
                    <span
                      className={`text-[10px] sm:text-[10px] font-bold uppercase tracking-wider px-2 sm:px-2.5 py-1 sm:py-0.5 rounded-full truncate ${
                        isPopular
                          ? 'bg-white/15 text-amber-300 border border-amber-400/30'
                          : isVIP
                          ? 'bg-white/10 text-rose-300 border border-rose-400/30'
                          : 'bg-white/10 text-cyan-300 border border-cyan-400/30'
                      }`}
                    >
                      {plan.badge}
                    </span>
                    <span
                      className={`text-xs sm:text-xs font-semibold shrink-0 ${
                        isPopular ? 'text-amber-200' : isVIP ? 'text-rose-200' : 'text-cyan-200'
                      }`}
                    >
                      {plan.duration}
                    </span>
                  </div>

                  {/* Plan Name & Bangla Title */}
                  <h3 className="text-base sm:text-lg lg:text-xl font-bold font-display leading-tight truncate text-white">
                    {plan.name}
                  </h3>
                  <p
                    className="text-xs sm:text-xs truncate text-slate-300"
                  >
                    {plan.nameBangla}
                  </p>

                  {/* Price */}
                  <div className="my-1.5 sm:my-3">
                    <div className="flex items-baseline gap-0.5 sm:gap-1">
                      <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white">
                        ৳{plan.priceBDT.toLocaleString()}
                      </span>
                      <span
                        className="text-xs sm:text-xs font-medium truncate text-slate-300"
                      >
                        / {plan.duration}
                      </span>
                    </div>
                  </div>

                  {/* Quick Feature Highlights (Proposals & Unlocks) */}
                  <div
                    className={`p-3 sm:p-2.5 rounded-xl sm:rounded-2xl mb-2.5 space-y-1 sm:space-y-1 text-xs sm:text-xs font-semibold ${
                      isPopular
                        ? 'bg-white/10 text-amber-200'
                        : isVIP
                        ? 'bg-white/10 text-rose-200'
                        : 'bg-white/10 text-cyan-200 border border-white/5'
                    }`}
                  >
                    <p className="flex items-center gap-1 truncate">
                      <Check className="w-3.5 h-3.5 text-[#D91B2B] shrink-0" />
                      <span className="truncate">{plan.proposalsAllowed}</span>
                    </p>
                    <p className="flex items-center gap-1 truncate">
                      <Check className="w-3.5 h-3.5 text-[#D91B2B] shrink-0" />
                      <span className="truncate">{plan.contactViews}</span>
                    </p>
                    <p className="flex items-center gap-1 truncate">
                      <Check className="w-3.5 h-3.5 text-[#D91B2B] shrink-0" />
                      <span className="truncate">
                        <span className="sm:hidden">Max {plan.dailyProposalLimit} proposals/day</span>
                        <span className="hidden sm:inline">Up to {plan.dailyProposalLimit} proposals per day</span>
                      </span>
                    </p>
                  </div>

                  {/* Clean Streamlined Feature Bullets */}
                  <ul className="space-y-1.5 text-xs">
                    {plan.features.slice(0, 4).map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-1 sm:gap-1.5">
                        <Check
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isPopular ? 'text-amber-300' : isVIP ? 'text-rose-400' : 'text-cyan-300'
                          }`}
                        />
                        <span
                          className={`truncate ${
                            isPopular ? 'text-slate-200' : isVIP ? 'text-slate-300' : 'text-slate-200'
                          }`}
                        >
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card CTA */}
                <div className="mt-4 pt-3 border-t border-slate-100/15">
                  {isCurrent ? (
                    <button
                      disabled
                      className="w-full min-h-11 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 text-center cursor-default"
                    >
                      Active
                    </button>
                  ) : (
                    <button
                      disabled={isPreparingPayment || isStartingPayment}
                      onClick={() => handlePlanClick(plan)}
                      className={`w-full min-h-11 rounded-full text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 disabled:cursor-wait disabled:opacity-70 ${
                        isPopular
                          ? 'bg-gradient-to-r from-[#D91B2B] to-[#b91422] hover:from-[#c21524] hover:to-[#9f0e1b] text-white shadow-rose-900/40'
                          : isVIP
                          ? 'bg-gradient-to-r from-rose-600 to-amber-700 hover:opacity-90 text-white'
                          : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-700 hover:brightness-110 text-white shadow-md shadow-blue-900/40'
                      }`}
                    >
                      <span className="hidden sm:inline">Choose {plan.name.replace(' Package', '')}</span>
                      <span className="sm:hidden">Select</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            );
            })}
        </div>
        )}

        <p className="mt-3 text-center text-[11px] sm:text-xs text-[#555E7A]">
          Package total and daily caps both apply. Withdrawn proposals still count; daily limits reset at midnight Bangladesh time.
        </p>

        {/* Corporate / Family Inquiry Callout */}
        <div className="mt-5 sm:mt-6 bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-[#DCE1F0] shadow-[0_12px_30px_-22px_rgba(17,22,90,0.18)] flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-5">
          <div className="flex items-center gap-3 sm:gap-4 text-center sm:text-left flex-col sm:flex-row">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#FFF1F2] text-[#D91B2B] border border-[#FECDD3] flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-[#11165A] font-display">
                {siteSettings?.callbackTitle || 'Need Confidential VIP Executive Consultation?'}
              </h4>
              <p className="text-[11px] sm:text-xs text-[#555E7A] max-w-lg mt-0.5">
                {siteSettings?.callbackSubtitle || 'For distinguished business families, physicians, bureaucrats, and overseas expatriates requiring private matrimonial representation.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-center">
            <button
              onClick={() => showToast('VIP Desk Connected', `${siteSettings?.callbackCounselor || 'Our lead counselor Kabir'} (${siteSettings?.callbackPhone || siteSettings?.helplinePhone1 || '+880 1711-009988'}) has been requested for a confidential callback.`, 'info')}
              className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#EEF1FA] hover:bg-[#E2E7F6] text-[#1F2687] border border-[#C7CEE8] text-[11px] sm:text-xs font-bold transition-colors cursor-pointer"
            >
              {siteSettings?.callbackButtonText || 'VIP Callback'}
            </button>
            <button
              onClick={onOpenRegister}
              className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#D91B2B] hover:bg-[#b91422] text-white text-[11px] sm:text-xs font-bold transition-colors shadow-sm shadow-rose-900/20"
            >
              Register Candidate
            </button>
          </div>
        </div>

        {(isPreparingPayment || isStartingPayment) && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
            role="status"
            aria-live="polite"
            data-testid="status-opening-payment"
          >
            <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-sm font-semibold text-slate-800 shadow-2xl">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-[#1f2687]" />
              নিরাপদ payment page খোলা হচ্ছে…
            </div>
          </div>
        )}
        {selectedPlanForModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 text-[#D91B2B] flex items-center justify-center">
                <Crown className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">
                Register to Activate {selectedPlanForModal.name}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                To activate your <strong>{selectedPlanForModal.name} (৳{selectedPlanForModal.priceBDT.toLocaleString()})</strong>, please create your verified matrimonial profile first or log in to your existing account.
              </p>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  onClick={() => {
                    setSelectedPlanForModal(null);
                    onOpenRegister();
                  }}
                  className="w-full py-2.5 bg-[#D91B2B] hover:bg-[#b91422] text-white text-xs font-bold rounded-xl shadow-md"
                >
                  Create Matrimonial Profile
                </button>
                <button
                  onClick={() => {
                    setSelectedPlanForModal(null);
                    onOpenLogin();
                  }}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl"
                >
                  Log In to Existing Account
                </button>
                <button
                  onClick={() => setSelectedPlanForModal(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 mt-1"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        {billingPlanForModal && billingDraft && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5">
            <form
              onSubmit={(event) => void submitBillingDetails(event)}
              className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 text-left text-slate-900 shadow-2xl sm:rounded-3xl sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="payment-billing-title"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-rose-700">পেমেন্টের আগে</p>
                  <h3 id="payment-billing-title" className="mt-1 text-lg font-bold sm:text-xl">
                    শুধু প্রয়োজনীয় তথ্য পূরণ করুন
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    প্রোফাইলের তথ্য আগে থেকেই বসানো আছে। শুধু খালি তথ্যগুলো পূরণ করলেই payment শুরু হবে—প্রোফাইল edit করতে হবে না।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeBillingModal}
                  disabled={isStartingPayment}
                  aria-label="বন্ধ করুন"
                  className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {billingFieldsToCollect.map((field) => (
                  <label
                    key={field}
                    className={`block text-xs font-semibold text-slate-700 ${field === 'address' ? 'sm:col-span-2' : ''}`}
                  >
                    <span className="mb-1 block">
                      {BILLING_FIELD_LABELS[field]}
                      {field === 'postcode' && (
                        <span className="ml-1 font-normal text-slate-500">(payment provider requires this)</span>
                      )}
                    </span>
                    {field === 'state' ? (
                      <select
                        value={billingDraft.state}
                        onChange={(event) => updateBillingField(field, event.target.value)}
                        autoFocus={billingFieldsToCollect[0] === field}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/15"
                        required
                      >
                        <option value="">বিভাগ বেছে নিন</option>
                        {BANGLADESH_DIVISIONS.map((division) => (
                          <option key={division} value={division}>{division}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
                        value={billingDraft[field]}
                        onChange={(event) => updateBillingField(field, event.target.value)}
                        autoFocus={billingFieldsToCollect[0] === field}
                        autoComplete={{
                          name: 'name',
                          email: 'email',
                          phone: 'tel',
                          address: 'street-address',
                          city: 'address-level2',
                          postcode: 'postal-code',
                          country: 'country-name',
                          state: 'address-level1',
                        }[field]}
                        maxLength={
                          field === 'address' ? 250
                            : field === 'email' ? 200
                              : field === 'name' ? 120
                                : field === 'postcode' ? 30
                                  : field === 'phone' ? 11
                                    : 100
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/15"
                        required
                      />
                    )}
                    {billingErrors[field] && (
                      <span className="mt-1 block font-medium text-rose-700">{billingErrors[field]}</span>
                    )}
                  </label>
                ))}
              </div>

              <img
                src="/eps/checkout.png"
                alt="Pay with Visa, Mastercard, American Express, bKash, Nagad, Rocket and other methods"
                className="mt-5 w-full rounded-xl border border-slate-200"
              />
              <p className="mt-2 text-center text-xs leading-relaxed text-slate-600">
                পরের ধাপে bKash, Nagad, Rocket, কার্ডসহ যেকোনো মাধ্যম বেছে নিতে পারবেন।
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeBillingModal}
                  disabled={isStartingPayment}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isStartingPayment}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D91B2B] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#b91422] disabled:cursor-wait disabled:opacity-60"
                >
                  {isStartingPayment ? 'Payment শুরু হচ্ছে…' : `৳${billingPlanForModal.priceBDT.toLocaleString()} দিয়ে এগিয়ে যান`}
                  {!isStartingPayment && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};

