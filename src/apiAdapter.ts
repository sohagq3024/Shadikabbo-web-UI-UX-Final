import type {
  MembershipPlan as ApiMembershipPlan,
  MemberProfile as ApiMemberProfile,
  Me,
  Profile as ApiProfile,
  PublicProfile as ApiPublicProfile,
  Proposal as ApiProposal,
  SiteSettings as ApiSiteSettings,
} from '@workspace/api-client-react';
import type { MatrimonialProfile, MembershipPlan, ProposalItem, SiteSettings, UserAccount } from './types';
import { DEFAULT_SITE_SETTINGS, MEMBERSHIP_PLANS } from './data/mockData';

const fallbackAvatar =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 96 96%22%3E%3Crect width=%2296%22 height=%2296%22 rx=%2248%22 fill=%22%23eef2f7%22/%3E%3Ccircle cx=%2248%22 cy=%2236%22 r=%2217%22 fill=%22%2394a3b8%22/%3E%3Cpath d=%22M16 88c3-20 15-30 32-30s29 10 32 30%22 fill=%22%2394a3b8%22/%3E%3C/svg%3E';

export function servingUrl(
  objectPath: unknown,
  publicPhoto?: { profileId: string; imageKey: string },
): string {
  if (typeof objectPath !== 'string' || !objectPath) return '';
  if (publicPhoto && (objectPath.startsWith('/objects/') || objectPath.startsWith('/api/storage/objects/'))) {
    return `/api/storage/profile-photos/${publicPhoto.profileId}/${publicPhoto.imageKey}`;
  }
  return objectPath.startsWith('/objects/') ? `/api/storage${objectPath}` : objectPath;
}

export function toUserAccount(
  me: Me,
  membershipPlan: UserAccount['membershipPlan'] = 'free',
  canViewAllProfiles: boolean = membershipPlan !== 'free',
): UserAccount {
  return {
    id: me.id,
    name: me.name || me.email?.split('@')[0] || 'Shadikabbo.com Member',
    email: me.email || '',
    role: me.role === 'superadmin' ? 'super_admin' : me.role,
    phone: me.phone || '',
    avatar: me.imageUrl || fallbackAvatar,
    membershipPlan,
    canViewAllProfiles,
    createdAt: me.createdAt.slice(0, 10),
    status: me.status,
  };
}

function value<T>(payload: Record<string, unknown>, key: string, fallback: T): T {
  return (payload[key] as T | undefined) ?? fallback;
}

export function toMatrimonialProfile(profile: ApiProfile | ApiPublicProfile | ApiMemberProfile): MatrimonialProfile {
  const payload = (profile.payload || {}) as Record<string, unknown>;
  // Response validators may serialize a SQL date as midnight ISO after PATCH,
  // while list endpoints return YYYY-MM-DD. A biodata date is a calendar date,
  // never a timestamp; normalize both paths before scoring or editing it.
  const rawBirthDate = ('dateOfBirth' in profile ? profile.dateOfBirth : undefined) || value(payload, 'dateOfBirth', '');
  const dateOfBirth = typeof rawBirthDate === 'string' && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(rawBirthDate)
    ? rawBirthDate.slice(0, 10) : '';
  const partnerArray = (key: string) => {
    const item = payload[key];
    if (Array.isArray(item)) return item.map(String);
    return typeof item === 'string' && item ? [item] : [];
  };
  const canUsePublicPhoto = profile.photoPrivacy === 'Public' &&
    profile.status === 'active' && profile.registrationStatus === 'completed';
  const avatarPublicRoute = canUsePublicPhoto ? { profileId: profile.id, imageKey: 'avatar' } : undefined;
  const avatar = servingUrl(payload.avatar, avatarPublicRoute) ||
    servingUrl(payload.avatarUrl, avatarPublicRoute) ||
    servingUrl(payload.avatarObjectPath, avatarPublicRoute) ||
    fallbackAvatar;

  return {
    id: profile.id,
    registrationStatus: profile.registrationStatus || 'completed',
    missingRegistrationFields: ('missingRegistrationFields' in profile ? profile.missingRegistrationFields : undefined) || [],
    avatarObjectPath: value(payload, 'avatarObjectPath', ''),
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    userId: ('userId' in profile ? profile.userId : '') || '',
    profileId: profile.profileCode,
    name: profile.name,
    email: value(payload, 'email', ''),
    candidateNameBangla: value(payload, 'candidateNameBangla', ''),
    createdFor: value(payload, 'createdFor', '') as MatrimonialProfile['createdFor'],
    gender: (profile.gender || value(payload, 'gender', '')) as MatrimonialProfile['gender'],
    age: profile.age ?? value(payload, 'age', 0),
    dateOfBirth,
    height: value(payload, 'height', ''),
    weight: value(payload, 'weight', ''),
    maritalStatus: (profile.maritalStatus || value(payload, 'maritalStatus', '')) as MatrimonialProfile['maritalStatus'],
    religion: profile.religion || value(payload, 'religion', ''),
    sect: value(payload, 'sect', ''),
    education: value(payload, 'education', ''),
    highestDegree: value(payload, 'highestDegree', ''),
    institution: value(payload, 'institution', ''),
    profession: profile.profession || value(payload, 'profession', ''),
    jobTitle: value(payload, 'jobTitle', ''),
    companyOrSector: value(payload, 'companyOrSector', ''),
    jobType: value(payload, 'jobType', '') as MatrimonialProfile['jobType'],
    monthlyIncome: value(payload, 'monthlyIncome', ''),
    presentCountry: profile.presentCountry || value(payload, 'presentCountry', ''),
    presentCity: profile.presentCity || value(payload, 'presentCity', ''),
    presentAddress: value(payload, 'presentAddress', ''),
    billingState: value(payload, 'billingState', ''),
    billingPostcode: value(payload, 'billingPostcode', ''),
    permanentCountry: value(payload, 'permanentCountry', ''),
    permanentDistrict: value(payload, 'permanentDistrict', ''),
    permanentAddress: value(payload, 'permanentAddress', ''),
    citizenshipStatus: value(payload, 'citizenshipStatus', ''),
    fatherName: value(payload, 'fatherName', ''),
    fatherProfession: value(payload, 'fatherProfession', ''),
    motherName: value(payload, 'motherName', ''),
    motherProfession: value(payload, 'motherProfession', ''),
    familyMembers: value(payload, 'familyMembers', []),
    brotherCount: value(payload, 'brotherCount', undefined),
    brotherDetails: value(payload, 'brotherDetails', ''),
    sisterCount: value(payload, 'sisterCount', undefined),
    sisterDetails: value(payload, 'sisterDetails', ''),
    familyValues: value(payload, 'familyValues', '') as MatrimonialProfile['familyValues'],
    economicStatus: value(payload, 'economicStatus', '') as MatrimonialProfile['economicStatus'],
    familyNotes: value(payload, 'familyNotes', ''),
    partnerMinAge: value(payload, 'partnerMinAge', 0),
    partnerMaxAge: value(payload, 'partnerMaxAge', 0),
    partnerMinHeight: value(payload, 'partnerMinHeight', ''),
    partnerEducation: partnerArray('partnerEducation'),
    partnerProfession: partnerArray('partnerProfession'),
    partnerMaritalStatus: partnerArray('partnerMaritalStatus'),
    partnerLocation: partnerArray('partnerLocation'),
    partnerOtherPreferences: value(payload, 'partnerOtherPreferences', value(payload, 'partnerNotes', '')),
    avatar,
    galleryImages: (Array.isArray(payload.galleryImages) ? payload.galleryImages : [])
      .map((image, index) => servingUrl(
        image,
        canUsePublicPhoto ? { profileId: profile.id, imageKey: `gallery-${index}` } : undefined,
      )),
    isVerified: profile.isVerified,
    isFeatured: profile.isFeatured,
    status: profile.status as MatrimonialProfile['status'],
    isPreview: value(payload, 'isPreview', false),
    photoPrivacy: (profile.photoPrivacy || 'Public') as MatrimonialProfile['photoPrivacy'],
    bio: value(payload, 'bio', ''),
    partnerNotes: value(payload, 'partnerNotes', ''),
    bioBangla: value(payload, 'bioBangla', ''),
    lastActive: value(payload, 'lastActive', '—'),
    registeredDate: profile.createdAt.slice(0, 10),
    phone: value(payload, 'phone', ''),
    countryCode: value(payload, 'countryCode', ''),
    assignedAdminId: value(payload, 'assignedAdminId', ''),
    assignedAdminName: value(payload, 'assignedAdminName', ''),
    membershipPlan: value(payload, 'membershipPlan', 'free'),
    manualMatchmakingOnly: 'manualMatchmakingOnly' in profile
      ? profile.manualMatchmakingOnly === true
      : false,
    birthYear: value(payload, 'birthYear', undefined),
  };
}

type ProposalWithCards = ApiProposal & {
  fromProfile?: ApiPublicProfile | null;
  toProfile?: ApiPublicProfile | null;
};

/** Public cards of both people, as sent along with a proposal. */
export function proposalCards(proposal: ApiProposal): MatrimonialProfile[] {
  const { fromProfile, toProfile } = proposal as ProposalWithCards;
  return [fromProfile, toProfile].flatMap((card) => card ? [toMatrimonialProfile(card)] : []);
}

export function toProposalItem(proposal: ApiProposal, profiles: MatrimonialProfile[]): ProposalItem {
  const sender = profiles.find((profile) => profile.id === proposal.fromProfileId);
  const receiver = profiles.find((profile) => profile.id === proposal.toProfileId);
  return {
    id: proposal.id,
    senderId: proposal.fromUserId,
    // Screens compare and display the SK- profile ID, never the internal database ID.
    senderProfileId: sender?.profileId || proposal.fromProfileId,
    senderName: sender?.name || 'Member',
    receiverProfileId: receiver?.profileId || proposal.toProfileId,
    receiverName: receiver?.name || 'Candidate',
    createdAt: proposal.createdAt,
    status: proposal.status === 'withdrawn' ? 'rejected' : proposal.status,
    message: proposal.message || '',
  };
}

export function toMembershipPlan(plan: ApiMembershipPlan): MembershipPlan {
  return {
    id: plan.id as MembershipPlan['id'],
    name: plan.name,
    nameBangla: plan.nameBangla || '',
    priceBDT: plan.priceBdt,
    duration: formatMembershipDuration(plan.durationMonths),
    badge: plan.id === 'special' ? 'VIP' : plan.id === 'standard' ? 'Popular' : 'Starter',
    isPopular: plan.id === 'standard',
    proposalsAllowed: plan.features[0] || 'Profile creation',
    proposalLimit: plan.proposalLimit,
    dailyProposalLimit: plan.dailyProposalLimit,
    contactViews: plan.features[1] || 'Verified discovery',
    features: plan.features,
    description: plan.description || '',
  };
}

function formatMembershipDuration(months: number): string {
  if (months <= 0) return 'Free';
  if (months % 12 === 0) {
    const years = months / 12;
    return `${years} ${years === 1 ? 'year' : 'years'}`;
  }
  return `${months} ${months === 1 ? 'month' : 'months'}`;
}

export function toSiteSettings(settings: ApiSiteSettings): SiteSettings {
  return { ...DEFAULT_SITE_SETTINGS, ...(settings as Partial<SiteSettings>) };
}

export function toApiProfileInput(profile: MatrimonialProfile, includeStaffFlags = false) {
  // PATCH merges payload server-side. Send only registration answers, not
  // UI defaults, generated summaries, staff state or unrelated legacy fields.
  // Existing legacy records stay intact without copying invented defaults back.
  const answers = [
    'name', 'email', 'phone', 'countryCode', 'createdFor', 'gender', 'dateOfBirth', 'age',
    'height', 'education', 'profession', 'jobType', 'maritalStatus',
    'presentCountry', 'presentCity', 'presentAddress', 'billingState', 'billingPostcode', 'permanentCountry',
    'permanentDistrict', 'permanentAddress', 'fatherName', 'fatherProfession',
    'motherName', 'motherProfession', 'familyMembers', 'familyValues',
    'economicStatus', 'familyNotes', 'partnerOtherPreferences',
    'avatar', 'avatarObjectPath', 'photoPrivacy',
  ];
  const source = profile as unknown as Record<string, unknown>;
  const payload = Object.fromEntries(answers.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]));
  payload.partnerNotes = profile.partnerOtherPreferences ?? profile.partnerNotes ?? '';
  if (typeof payload.avatar === 'string' && payload.avatar.startsWith('data:image/svg+xml')) delete payload.avatar;
  const birth = profile.dateOfBirth ? new Date(`${profile.dateOfBirth}T00:00:00Z`) : null;
  const today = new Date();
  let age = birth && Number.isFinite(birth.getTime()) ? today.getUTCFullYear() - birth.getUTCFullYear() : null;
  if (birth && age !== null && (today.getUTCMonth() < birth.getUTCMonth() ||
      (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate()))) age--;
  return {
    expectedUpdatedAt: profile.updatedAt,
    name: profile.name,
    gender: profile.gender || '',
    dateOfBirth: profile.dateOfBirth || null,
    age: age !== null && age >= 18 ? age : null,
    presentCountry: profile.presentCountry || '',
    presentCity: profile.presentCity || '',
    religion: profile.religion || undefined,
    profession: profile.profession || '',
    maritalStatus: profile.maritalStatus || '',
    photoPrivacy: profile.photoPrivacy,
    ...(includeStaffFlags ? { isVerified: profile.isVerified, isFeatured: profile.isFeatured } : {}),
    payload,
  };
}