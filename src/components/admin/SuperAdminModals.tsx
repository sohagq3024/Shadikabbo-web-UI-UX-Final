import React, { useState } from 'react';
import { useDialogDismiss } from '../common/useDialogDismiss';
import {
  getListRegistrationOptionsQueryKey,
  useListRegistrationOptions,
} from '@workspace/api-client-react';
import { UserAccount, MatrimonialProfile, UserRole } from '../../types';
import {
  X,
  Check,
  Shield,
  Crown,
  UserCheck,
  Mail,
  Lock,
  Phone,
  User,
  Calendar,
  Image as ImageIcon,
  Save,
  AlertTriangle,
  Upload,
  Trash2,
} from 'lucide-react';
import { useToast } from '../common/Toast';
import { ProfileCompletionIndicator } from './ProfileCompletionIndicator';
import { getProfileCompletion } from '../../utils/profileCompletion';
import { SearchableSelect } from '../common/SearchableSelect';
import { optimizeAndUploadProfilePhoto } from '../../utils/profilePhotoUpload';
import { PhoneWithCountryFlag } from '../common/PhoneWithCountryFlag';
import { ProfileCv, printProfileCv } from '../common/ProfileCv';
import { citiesFor, flattenGroups, resolveCategories, stringOptions } from '../../utils/registrationCategories';
import { buildOptionCategories } from '../../utils/optionCategoriesFromGrouped';
import { useFlagIcons } from '../../utils/flagIcons';
import type { RegistrationOptionCategories } from '../../data/registrationOptions';
import { FEATURED_COUNTRIES } from '../../data/locationData';
import { findCallingCountry } from '../../data/registrationOptions';

// -------------------------------------------------------------
// 1. CHANGE ASSIGN MODAL
// -------------------------------------------------------------
interface ChangeAssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: MatrimonialProfile | null;
  adminList: UserAccount[];
  onAssign: (profileId: string, adminId: string, adminName: string) => Promise<void>;
}

export const ChangeAssignModal: React.FC<ChangeAssignModalProps> = ({
  isOpen,
  onClose,
  profile,
  adminList,
  onAssign,
}) => {
  const [selectedAdminId, setSelectedAdminId] = useState<string>(
    profile?.assignedAdminId || ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const overlay = useDialogDismiss(isOpen && !isSaving, onClose);
  const [error, setError] = useState('');
  React.useEffect(() => {
    if (isOpen) {
      setSelectedAdminId(profile?.assignedAdminId || '');
      setError('');
    }
  }, [isOpen, profile?.id, profile?.assignedAdminId]);

  if (!isOpen || !profile) return null;

  const handleSave = async () => {
    if (isSaving) return;
    const matchedAdmin = adminList.find((a) => a.id === selectedAdminId);
    if (selectedAdminId && !matchedAdmin) {
      setError('Choose a counselor from the current list.');
      return;
    }
    const adminName = matchedAdmin ? matchedAdmin.name : 'Unassigned';
    setIsSaving(true);
    setError('');
    try {
      await onAssign(profile.profileId, selectedAdminId, adminName);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Assignment could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div ref={overlay} data-dialog-overlay className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#D91B2B] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display">Change Assigned Admin</h3>
              <p className="text-[11px] text-slate-500">Reassign candidate to a counselor</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close assignment dialog"
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
          <img loading="lazy" decoding="async"
            src={profile.avatar}
            alt={profile.name}
            className="w-12 h-12 rounded-xl object-cover border border-slate-200"
          />
          <div>
            <h4 className="text-xs font-bold text-slate-900">{profile.name}</h4>
            <p className="text-[11px] text-slate-500 font-mono">ID: {profile.profileId}</p>
            <p className="text-[11px] text-slate-500">
              Current Assignee:{' '}
              <strong className="text-slate-700">{profile.assignedAdminName || 'Not Assigned'}</strong>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Select New Assigned Counselor / Admin:
          </label>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setSelectedAdminId('')}
              className={`w-full p-3 rounded-2xl border text-left text-xs font-semibold ${selectedAdminId === '' ? 'border-[#D91B2B] bg-rose-50' : 'border-slate-200'}`}
            >
              Unassigned
            </button>
            {adminList.map((admin) => {
              const isSelected = selectedAdminId === admin.id;
              return (
                <button
                  type="button"
                  disabled={isSaving}
                  key={admin.id}
                  onClick={() => setSelectedAdminId(admin.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-[#D91B2B] bg-rose-50/60 ring-1 ring-[#D91B2B]'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img loading="lazy" decoding="async"
                      src={admin.avatar}
                      alt={admin.name}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{admin.name}</p>
                      <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500">
                        <span>{admin.role === 'super_admin' ? 'Super Admin' : 'Counselor Admin'} ·</span>
                        <PhoneWithCountryFlag phone={admin.phone} />
                      </p>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#D91B2B]" />}
                </button>
              );
            })}
          </div>
        </div>

        {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#D91B2B] to-[#b91422] text-white text-xs font-bold shadow hover:from-[#c21524] hover:to-[#9f0e1b] transition-all"
          >
            Save Assignment
          </button>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 2. FULL PROFILE VIEW & EDIT MODAL
// -------------------------------------------------------------
interface EditCandidateProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: MatrimonialProfile | null;
  adminList: UserAccount[];
  onSave: (updatedProfile: MatrimonialProfile) => Promise<void>;
  /** Normal admins must never see reassignment controls. Defaults to true. */
  canAssign?: boolean;
  /** Real registration settings so selectors match the registration form. */
  optionCategories?: Partial<RegistrationOptionCategories>;
}

const CREATED_FOR_OPTIONS = ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Friend', 'Relative'];
const FAMILY_VALUE_OPTIONS = ['Traditional', 'Moderate', 'Liberal', 'Religious'];
const ECONOMIC_OPTIONS = ['Middle Class', 'Upper Middle Class', 'Affluent', 'High Net Worth'];
const JOB_TYPE_OPTIONS = ['Government', 'Private', 'Multinational', 'Business', 'Doctor', 'Engineer', 'Freelance', 'Other'];
const inputCls = 'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white';

const PROFILE_DETAIL_SECTIONS: Array<{
  title: string;
  fields: Array<{ label: string; key: keyof MatrimonialProfile }>;
}> = [
  {
    title: 'Registration & personal details',
    fields: [
      { label: 'Profile ID', key: 'profileId' }, { label: 'Name', key: 'name' },
      { label: 'Bangla name', key: 'candidateNameBangla' }, { label: 'Profile created for', key: 'createdFor' },
      { label: 'Gender', key: 'gender' }, { label: 'Age', key: 'age' },
      { label: 'Date of birth', key: 'dateOfBirth' }, { label: 'Birth year', key: 'birthYear' },
      { label: 'Height', key: 'height' }, { label: 'Weight', key: 'weight' },
      { label: 'Marital status', key: 'maritalStatus' }, { label: 'Religion', key: 'religion' },
      { label: 'Sect', key: 'sect' },
    ],
  },
  {
    title: 'Contact & address',
    fields: [
      { label: 'Phone', key: 'phone' }, { label: 'Email', key: 'email' },
      { label: 'Present country', key: 'presentCountry' }, { label: 'Present city', key: 'presentCity' },
      { label: 'Present address', key: 'presentAddress' }, { label: 'Permanent country', key: 'permanentCountry' },
      { label: 'Permanent district', key: 'permanentDistrict' }, { label: 'Permanent address', key: 'permanentAddress' },
      { label: 'Citizenship / residency', key: 'citizenshipStatus' },
    ],
  },
  {
    title: 'Education & career',
    fields: [
      { label: 'Education', key: 'education' }, { label: 'Highest degree', key: 'highestDegree' },
      { label: 'Institution', key: 'institution' }, { label: 'Profession', key: 'profession' },
      { label: 'Job title', key: 'jobTitle' }, { label: 'Company / sector', key: 'companyOrSector' },
      { label: 'Job type', key: 'jobType' }, { label: 'Monthly income', key: 'monthlyIncome' },
    ],
  },
  {
    title: 'Family details',
    fields: [
      { label: "Father's name", key: 'fatherName' }, { label: "Father's profession", key: 'fatherProfession' },
      { label: "Mother's name", key: 'motherName' }, { label: "Mother's profession", key: 'motherProfession' },
      { label: 'Family members', key: 'familyMembers' }, { label: 'Brother count', key: 'brotherCount' },
      { label: 'Brother details', key: 'brotherDetails' }, { label: 'Sister count', key: 'sisterCount' },
      { label: 'Sister details', key: 'sisterDetails' }, { label: 'Family values', key: 'familyValues' },
      { label: 'Family economic status', key: 'economicStatus' }, { label: 'Family notes', key: 'familyNotes' },
    ],
  },
  {
    title: 'Partner preferences',
    fields: [
      { label: 'Minimum preferred age', key: 'partnerMinAge' }, { label: 'Maximum preferred age', key: 'partnerMaxAge' },
      { label: 'Preferred height', key: 'partnerMinHeight' }, { label: 'Education', key: 'partnerEducation' },
      { label: 'Profession', key: 'partnerProfession' }, { label: 'Marital status', key: 'partnerMaritalStatus' },
      { label: 'Preferred locations', key: 'partnerLocation' }, { label: 'Other preferences', key: 'partnerOtherPreferences' },
    ],
  },
  {
    title: 'Biography, privacy & account status',
    fields: [
      { label: 'Bio (English)', key: 'bio' }, { label: 'Bio (Bangla)', key: 'bioBangla' },
      { label: 'Partner notes', key: 'partnerNotes' }, { label: 'Photo privacy', key: 'photoPrivacy' },
      { label: 'Registration status', key: 'registrationStatus' }, { label: 'Missing required fields', key: 'missingRegistrationFields' },
      { label: 'Membership plan', key: 'membershipPlan' }, { label: 'Assigned counselor', key: 'assignedAdminName' },
      { label: 'Verified', key: 'isVerified' }, { label: 'Featured', key: 'isFeatured' },
      { label: 'Preview profile', key: 'isPreview' }, { label: 'Last active', key: 'lastActive' },
      { label: 'Registered date', key: 'registeredDate' }, { label: 'Last updated', key: 'updatedAt' },
      { label: 'Account ID', key: 'userId' },
    ],
  },
];

function candidateDetailText(value: unknown, key: keyof MatrimonialProfile): string {
  if ((key === 'age' || key === 'partnerMinAge' || key === 'partnerMaxAge') && value === 0) return '';
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (item && typeof item === 'object') {
        return Object.entries(item as Record<string, unknown>)
          .filter(([itemKey, itemValue]) => itemKey !== 'id' && itemValue !== undefined && itemValue !== '')
          .map(([itemKey, itemValue]) => `${itemKey}: ${String(itemValue)}`)
          .join(' · ');
      }
      return String(item);
    }).filter(Boolean).join(' • ');
  }
  return String(value);
}

export const EditCandidateProfileModal: React.FC<EditCandidateProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  adminList,
  onSave,
  canAssign = true,
  optionCategories,
}) => {
  useFlagIcons();
  const { showToast } = useToast();
  const [formData, setFormData] = useState<MatrimonialProfile | null>(profile);
  const [isSaving, setIsSaving] = useState(false);
  const overlay = useDialogDismiss(isOpen && !isSaving, onClose);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const fileRef = React.useRef<HTMLInputElement>(null);
  const loadedId = React.useRef<string | null>(profile?.id ?? null);
  const wasOpen = React.useRef(false);
  const registrationOptionsQuery = useListRegistrationOptions(
    { grouped: true },
    {
      query: {
        queryKey: getListRegistrationOptionsQueryKey({ grouped: true }),
        enabled: Boolean(isOpen && profile),
        staleTime: 5 * 60_000,
        retry: false,
      },
    },
  );
  const fetchedOptionCategories = React.useMemo(
    () => buildOptionCategories(registrationOptionsQuery.data as never),
    [registrationOptionsQuery.data],
  );

  // Reset only when a different profile is opened; background refreshes keep typed input.
  React.useEffect(() => {
    if (isOpen && profile && (!wasOpen.current || loadedId.current !== profile.id)) {
      loadedId.current = profile.id;
      setFormData(profile);
      setError('');
      setActiveTab('details');
    } else if (profile && !formData) {
      loadedId.current = profile.id;
      setFormData(profile);
    }
    wasOpen.current = isOpen;
  }, [profile, isOpen, formData]);

  if (!isOpen || !profile || !formData) return null;

  const completion = getProfileCompletion(formData as unknown as Record<string, unknown>);
  const set = (patch: Partial<MatrimonialProfile>) => setFormData((prev) => (prev ? { ...prev, ...patch } : prev));
  const missing = profile.missingRegistrationFields ?? [];
  const hasSavedPhoto = Boolean(
    formData.avatarObjectPath ||
    (formData.avatar && !formData.avatar.startsWith('data:image/svg+xml')),
  );
  const text = (label: string, key: keyof MatrimonialProfile, extra = '', type = 'text') => (
    <div>
      <label htmlFor={`ep-${key}`} className="block font-semibold text-slate-700 mb-1">{label}</label>
      <input
        id={`ep-${key}`}
        type={type}
        value={(formData[key] as string | undefined) ?? ''}
        onChange={(e) => set({ [key]: e.target.value } as Partial<MatrimonialProfile>)}
        className={`${inputCls} ${extra}`}
      />
    </div>
  );

  const cats = resolveCategories(optionCategories ?? fetchedOptionCategories);
  const phoneCallingCountry = findCallingCountry(cats.countryCallingCodes, formData.countryCode || '')
    || [...cats.countryCallingCodes]
      .sort((a, b) => b.dialCode.length - a.dialCode.length)
      .find((country) => String(formData.phone || '').replace(/[^\d+]/g, '').startsWith(country.dialCode));
  const pick = (label: string, key: keyof MatrimonialProfile, options: ReturnType<typeof stringOptions>, patch?: (v: string) => Partial<MatrimonialProfile>) => (
    <div>
      <label htmlFor={`ep-${key}`} className="block font-semibold text-slate-700 mb-1">{label}</label>
      <SearchableSelect
        id={`ep-${key}`}
        value={(formData[key] as string | undefined) ?? ''}
        onChange={(v) => set({ [key]: v, ...(patch?.(v) ?? {}) } as Partial<MatrimonialProfile>)}
        options={options}
        placeholder="Select"
        aria-label={label}
      />
    </div>
  );
  const countryOpts = cats.countries.map((c) => ({ value: c, label: c, group: FEATURED_COUNTRIES.includes(c) ? 'Popular Countries' : 'All Countries A-Z' }));
  const cityOpts = (country: string) => citiesFor(cats, country).map((c) => ({ value: c, label: c, group: country || 'Suggested locations' }));

  const uploadPhoto = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a photo (JPG, PNG, or WebP).');
      return;
    }
    setIsUploading(true);
    setError('');
    try {
      const upload = await optimizeAndUploadProfilePhoto(file, { profileId: profile.id });
      set({ avatarObjectPath: upload.objectPath, avatar: `/api/storage${upload.objectPath}` });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Photo upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isUploading) return;
    setIsSaving(true);
    setError('');
    try {
      await onSave(formData);
      showToast('Profile Updated', `${formData.name} biodata updated successfully.`, 'success');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const section = 'p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3';
  const h4 = 'font-bold text-slate-800 text-xs uppercase tracking-wider';
  const grid = 'grid grid-cols-1 sm:grid-cols-2 gap-3';

  return (
    <div ref={overlay} data-dialog-overlay className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60">
      <div role="dialog" aria-modal="true" aria-label="Candidate biodata" className="w-full max-w-3xl max-h-[calc(100dvh-1.5rem)] bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl border border-slate-200 min-w-0 flex flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            {hasSavedPhoto ? (
              <img loading="lazy" decoding="async" src={formData.avatar} alt={formData.name} className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-[10px] font-bold text-slate-400">No photo</div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 font-display break-words">{formData.name}</h3>
                <span className="text-[10px] font-mono font-bold bg-rose-50 text-[#D91B2B] px-2 py-0.5 rounded">{formData.profileId}</span>
              </div>
              <div className="text-xs text-slate-500" data-testid="edit-completion"><span className="inline-flex flex-wrap items-center gap-2"><ProfileCompletionIndicator stars={completion.stars} percentage={completion.percentage} /><span className="text-slate-400">{completion.filled}/{completion.total} fields</span></span></div>
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div role="tablist" aria-label="Candidate profile sections" className="flex shrink-0 gap-1 border-b border-slate-200 py-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'details'}
            onClick={() => setActiveTab('details')}
            className={`rounded-lg px-3 py-2 text-xs font-bold ${activeTab === 'details' ? 'bg-[#1f2687] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Full registration details
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'edit'}
            onClick={() => setActiveTab('edit')}
            className={`rounded-lg px-3 py-2 text-xs font-bold ${activeTab === 'edit' ? 'bg-[#1f2687] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Edit fields
          </button>
        </div>

        {activeTab === 'details' ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">Registration answers only. Unanswered fields show Not provided.</p>
              <button type="button" data-testid="button-download-profile" onClick={() => printProfileCv(formData, { showContact: true, showPhoto: hasSavedPhoto })} className="rounded-md bg-[#1f2687] px-3 py-1.5 text-xs font-bold text-white">Download / Print PDF</button>
            </div>
            <ProfileCv profile={formData} showContact showPhoto={hasSavedPhoto} />
          </div>
        ) : (
          <>
            {profile.registrationStatus === 'draft' && (
              <div className="mt-2 shrink-0 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <p className="font-bold flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Required before transfer</p>
                <p className="mt-1 break-words">{missing.length ? missing.join(', ') : 'All required fields are filled. Transfer to All Users from the Pending User list.'}</p>
              </div>
            )}

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col text-xs">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-4 py-3">
          <div className={section}>
            <h4 className={h4}>1. Candidate Identity</h4>
            <div className={grid}>
              {text('Full Name *', 'name')}
                            {pick('Profile Created For', 'createdFor', stringOptions(cats.createdFor))}
              <div>
                <label htmlFor="ep-gender" className="block font-semibold text-slate-700 mb-1">Gender</label>
                <SearchableSelect
                  id="ep-gender"
                  value={formData.gender ?? ''}
                  onChange={(value) => set({ gender: value as MatrimonialProfile['gender'] })}
                  options={[
                    { value: '', label: 'Select gender' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                  ]}
                  placeholder="Select gender"
                  searchPlaceholder="Search gender…"
                  aria-label="Candidate gender"
                />
              </div>
              {pick('Marital Status', 'maritalStatus', stringOptions(cats.maritalStatuses))}
              {text('Date of Birth', 'dateOfBirth', 'font-mono', 'date')}
              {pick('Height', 'height', stringOptions(cats.heights))}
            </div>
          </div>

          <div className={section}>
            <h4 className={h4}>2. Contact, Photo & Staff Assignment</h4>
            <div className={grid}>
              <div>
                <label htmlFor="ep-phone" className="block font-semibold text-slate-700 mb-1">Phone / WhatsApp Number</label>
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 focus-within:border-[#1f2687] focus-within:ring-2 focus-within:ring-[#1f2687]/10">
                  {phoneCallingCountry && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-700" aria-label={`${phoneCallingCountry.name} ${phoneCallingCountry.dialCode}`}>
                      <span aria-hidden="true" className={`fi fi-${phoneCallingCountry.code.toLowerCase()}`} />
                      <span>{phoneCallingCountry.dialCode}</span>
                    </span>
                  )}
                  <input
                    id="ep-phone"
                    type="tel"
                    value={formData.phone ?? ''}
                    onChange={(event) => set({ phone: event.target.value })}
                    className="min-w-0 flex-1 border-0 bg-transparent px-2 py-1.5 font-mono text-sm outline-none focus:ring-0"
                  />
                </div>
              </div>
              {canAssign && <div>
                <label htmlFor="ep-admin" className="block font-semibold text-slate-700 mb-1">Assigned Counselor</label>
                <SearchableSelect
                  id="ep-admin"
                  value={formData.assignedAdminId || ''}
                  onChange={(value) => {
                    const chosen = adminList.find((a) => a.id === value);
                    set({ assignedAdminId: value, assignedAdminName: chosen ? chosen.name : 'Unassigned' });
                  }}
                  options={[
                    { value: '', label: '-- Not Assigned --' },
                    ...adminList.map((admin) => ({
                      value: admin.id,
                      label: `${admin.name} (${admin.role === 'super_admin' ? 'Super Admin' : 'Admin'})`,
                    })),
                  ]}
                  placeholder="-- Not Assigned --"
                  searchPlaceholder="Search assigned admin…"
                  aria-label="Assigned counselor"
                />
              </div>}
              <div className="sm:col-span-2">
                <label htmlFor="ep-photo" className="block font-semibold text-slate-700 mb-1">Candidate Photo</label>
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white">
                  {hasSavedPhoto ? (
                    <img loading="lazy" decoding="async" src={formData.avatar} alt="Candidate" className="w-14 h-14 rounded-xl object-cover border border-slate-200" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-slate-400"><ImageIcon className="w-5 h-5" /></div>
                  )}
                  <input
                    id="ep-photo"
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void uploadPhoto(f);
                    }}
                  />
                  <button type="button" disabled={isUploading || isSaving} onClick={() => fileRef.current?.click()} className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 flex items-center gap-1.5 disabled:opacity-60">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Uploading...' : hasSavedPhoto ? 'Replace photo' : 'Upload photo'}</span>
                  </button>
                  <span className="text-[11px] text-slate-400">Large images are automatically optimized before upload</span>
                </div>
              </div>
              {text('Email', 'email' as keyof MatrimonialProfile, '', 'email')}
              {pick('Present Country', 'presentCountry', countryOpts, () => ({ presentCity: '' }))}
              {pick('Present City', 'presentCity', cityOpts(formData.presentCountry ?? ''))}
              {pick('Permanent Country', 'permanentCountry', countryOpts, () => ({ permanentDistrict: '' }))}
              {pick('Permanent City / District', 'permanentDistrict', cityOpts(formData.permanentCountry ?? ''))}
              {text('Present Address', 'presentAddress')}
              {text('Permanent Address', 'permanentAddress')}
            </div>
          </div>

          <div className={section}>
            <h4 className={h4}>3. Education & Career</h4>
            <div className={grid}>
              {pick('Education', 'education', flattenGroups(cats.educationGroups))}
              {pick('Profession', 'profession', flattenGroups(cats.professionGroups))}
              {pick('Job Type', 'jobType', stringOptions(cats.jobTypes))}
              <div className="sm:col-span-2 flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="isVerifiedToggle"
                  checked={!!formData.isVerified}
                  onChange={(e) => set({ isVerified: e.target.checked })}
                  className="w-4 h-4 text-[#D91B2B] rounded border-slate-300 focus:ring-[#D91B2B]"
                />
                <label htmlFor="isVerifiedToggle" className="cursor-pointer">
                  <span className="font-bold text-slate-900 block">NID & Educational Credential Verified</span>
                  <span className="text-[11px] text-slate-500">Displays verified badge on public biodata card.</span>
                </label>
              </div>
              <div className="sm:col-span-2 flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="isFeaturedToggle"
                  checked={!!formData.isFeatured}
                  onChange={(e) => set({ isFeatured: e.target.checked })}
                  className="w-4 h-4 text-[#D91B2B] rounded border-slate-300 focus:ring-[#D91B2B]"
                />
                <label htmlFor="isFeaturedToggle" className="cursor-pointer">
                  <span className="font-bold text-slate-900 block">Feature this profile</span>
                  <span className="text-[11px] text-slate-500">Include this biodata in featured profile placements.</span>
                </label>
              </div>
            </div>
          </div>

          <div className={section}>
            <h4 className={h4}>4. Family</h4>
            <div className={grid}>
              {text("Father's Name", 'fatherName')}
              {text("Father's Profession", 'fatherProfession')}
              {text("Mother's Name", 'motherName')}
              {text("Mother's Profession", 'motherProfession')}
              {pick('Family Values', 'familyValues', stringOptions(cats.familyValues))}
              {pick('Economic Status', 'economicStatus', stringOptions(cats.economicStatuses))}
              {text('Family Notes', 'familyNotes')}
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Additional family members</span>
                  <button type="button" onClick={() => set({ familyMembers: [...(formData.familyMembers ?? []), { id: `fm-${Math.random().toString(36).slice(2, 9)}`, name: '', relationship: '', profession: '' }] })} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50">Add member</button>
                </div>
                {(formData.familyMembers ?? []).length === 0 && <p className="text-[11px] text-slate-400">None added.</p>}
                {(formData.familyMembers ?? []).map((m, i) => (
                  <div key={m.id ?? i} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    {(['name', 'relationship', 'profession'] as const).map((k) => (
                      <input key={k} aria-label={`Member ${i + 1} ${k}`} placeholder={k[0].toUpperCase() + k.slice(1)} value={m[k] ?? ''} onChange={(e) => set({ familyMembers: (formData.familyMembers ?? []).map((x, j) => j === i ? { ...x, [k]: e.target.value } : x) })} className={inputCls} />
                    ))}
                    <button type="button" aria-label={`Remove member ${i + 1}`} onClick={() => set({ familyMembers: (formData.familyMembers ?? []).filter((_, j) => j !== i) })} className="rounded-lg px-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ep-prefs" className="block font-semibold text-slate-700 mb-1">Partner Expectations</label>
                <textarea
                  id="ep-prefs"
                  rows={3}
                  value={formData.partnerOtherPreferences ?? ''}
                  onChange={(e) => set({ partnerOtherPreferences: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-semibold break-words">{error}</p>
          )}

          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} disabled={isSaving} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-60">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D91B2B] to-[#b91422] text-white font-bold shadow hover:from-[#c21524] hover:to-[#9f0e1b] flex items-center gap-1.5 transition-all disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Biodata Changes'}</span>
            </button>
          </div>
        </form>
          </>
        )}
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 3. CREATE ADMIN / SUPER ADMIN ACCOUNT MODAL
// -------------------------------------------------------------
interface CreateAdminAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (newAccount: UserAccount, password: string) => Promise<void>;
}

export const CreateAdminAccountModal: React.FC<CreateAdminAccountModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const { showToast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+880 17');
  const [avatar, setAvatar] = useState<string>('');
  const [role, setRole] = useState<'admin' | 'super_admin'>('admin');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const overlay = useDialogDismiss(isOpen, onClose);
  if (!isOpen) return null;

  const uploadAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Invalid File', 'Please upload a photo (JPG, PNG, or WebP).', 'error');
      return;
    }
    setIsUploadingAvatar(true);
    try {
      const upload = await optimizeAndUploadProfilePhoto(file, { visibility: 'public' });
      setAvatar(`/api/storage/public-preview-objects${upload.objectPath}`);
    } catch (error) {
      showToast('Photo upload failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void uploadAvatar(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    void uploadAvatar(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || isUploadingAvatar) {
      showToast('Missing Details', 'Please provide name, email, and password.', 'error');
      return;
    }

    if (password.length < 8) {
      showToast('Invalid Password', 'Password must be at least 8 characters long.', 'error');
      return;
    }

    if (!email.includes('@')) {
      showToast('Invalid Email', 'Please provide a valid email address.', 'error');
      return;
    }

    const fallbackAvatar =
      role === 'super_admin'
        ? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop&crop=face'
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=face';

    const newAccount: UserAccount = {
      id: (role === 'super_admin' ? 'sup-' : 'adm-') + Math.random().toString(36).substring(2, 7),
      name,
      email,
      phone,
      avatar: avatar || fallbackAvatar,
      role,
      membershipPlan: 'special',
      createdAt: new Date().toISOString().split('T')[0],
      status: 'active',
    };

    try {
      await onCreate(newAccount, password);
      showToast(
        'Account Created',
        `New ${role === 'super_admin' ? 'Super Admin' : 'Staff'} account for ${name} created.`,
        'success'
      );
      onClose();
      setName('');
      setEmail('');
      setPassword('');
      setPhone('+880 17');
      setAvatar('');
      setRole('admin');
    } catch (error: any) {
      // Display the useful server/Clerk error message
      const message = error.response?.data?.error || error.message || 'Please try again.';
      showToast('Account creation failed', message, 'error');
    }
  };

  return (
    <div ref={overlay} data-dialog-overlay className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#1f2687] text-white flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display">
                Create Admin / Super Admin
              </h3>
              <p className="text-[11px] text-slate-500">Authorize official personnel</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Account Role *</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`py-2 px-3 rounded-xl border text-center font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  role === 'admin'
                    ? 'border-[#1f2687] bg-[#1f2687] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin (Counselor)</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('super_admin')}
                className={`py-2 px-3 rounded-xl border text-center font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  role === 'super_admin'
                    ? 'border-[#D91B2B] bg-[#D91B2B] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Super Admin</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Admin Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Farhana Sultana"
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farhana@shadikabbo.com"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password *</label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="SecurePass123"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+880 1711-xxxxxx"
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
            />
          </div>

          {/* Profile Picture Upload Section (No URL input, No demo presets) */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Profile Photo (Upload)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {avatar ? (
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <img loading="lazy" decoding="async"
                    src={avatar}
                    alt="Uploaded preview"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-2xs"
                  />
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">Photo uploaded</span>
                    <span className="text-[11px] text-emerald-600 font-medium">Ready for profile</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatar('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-slate-200 hover:border-[#D91B2B]/60 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-rose-50/20 group"
              >
                <div className="w-9 h-9 mx-auto mb-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-[#D91B2B] group-hover:border-rose-200 transition-colors">
                  <Upload className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  Click to browse photo or drag & drop
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Large images are automatically optimized before upload
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="create-account-submit"
              className="px-5 py-2 rounded-xl bg-[#D91B2B] hover:bg-[#b91422] text-white font-bold transition-all shadow"
            >
              Create Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 4. RESET PASSWORD & EMAIL MODAL
// -------------------------------------------------------------
interface ResetAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: UserAccount | null;
  onUpdate: (updatedAccount: UserAccount, password?: string) => Promise<void>;
  selfOnly?: boolean;
  lockCredentials?: boolean;
}

export const ResetAccountModal: React.FC<ResetAccountModalProps> = ({
  isOpen,
  onClose,
  account,
  onUpdate,
  selfOnly = false,
  lockCredentials = false,
}) => {
  const { showToast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [role, setRole] = useState<'admin' | 'superadmin'>('admin');
  const [status, setStatus] = useState<'active' | 'suspended'>('active');
  const [password, setPassword] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const overlay = useDialogDismiss(isOpen && !isSaving, onClose);

  React.useEffect(() => {
    if (account) {
      setName(account.name);
      setEmail(account.email);
      setPhone(account.phone);
      setAvatar(account.avatar);
      setRole(account.role === 'super_admin' || account.role === 'superadmin' ? 'superadmin' : 'admin');
      setStatus(account.status === 'suspended' ? 'suspended' : 'active');
      setPassword('');
    }
  }, [account]);

  if (!isOpen || !account) return null;

  const uploadAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Invalid photo', 'Select an image file to upload.', 'error');
      return;
    }
    setIsUploadingAvatar(true);
    try {
      const upload = await optimizeAndUploadProfilePhoto(file, { visibility: 'public' });
      setAvatar(`/api/storage/public-preview-objects${upload.objectPath}`);
    } catch (error) {
      showToast('Photo upload failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || isUploadingAvatar || (password && password.length < 8)) {
      showToast('Invalid details', 'Name and email are required. A new password must be at least 8 characters.', 'error');
      return;
    }

    const updated: UserAccount = {
      ...account,
      name,
      email,
      phone,
      avatar,
      role,
      status,
    };

    setIsSaving(true);
    try {
      await onUpdate({ ...updated, email: lockCredentials ? account.email : email }, lockCredentials ? undefined : password || undefined);
      showToast('Account updated', `${name}'s Clerk login and account information were updated.`, 'success');
      onClose();
    } catch (error) {
      showToast('Account update failed', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div ref={overlay} data-dialog-overlay className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display">{selfOnly ? 'Update My Account' : 'Edit Staff Account'}</h3>
              <p className="text-[11px] text-slate-500">
                {selfOnly ? 'Update your own Clerk login and profile information' : 'Update Clerk login, role, status, and profile information'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
          {account.avatar ? (
            <img loading="lazy" decoding="async"
              src={account.avatar}
              alt={account.name}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400">
              <User className="h-4 w-4" />
            </div>
          )}
          <div>
            <h4 className="text-xs font-bold text-slate-900">{account.name}</h4>
            <p className="text-[11px] text-slate-500 font-mono">ID: {account.id}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs max-h-[70vh] overflow-y-auto pr-1">
          {!selfOnly && <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Role</label>
              <SearchableSelect
                value={role}
                onChange={(value) => setRole(value as 'admin' | 'superadmin')}
                options={[
                  { value: 'admin', label: 'Staff' },
                  { value: 'superadmin', label: 'Super Admin' },
                ]}
                placeholder="Select role"
                searchPlaceholder="Search role…"
                aria-label="Staff role"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status</label>
              <SearchableSelect
                value={status}
                onChange={(value) => setStatus(value as 'active' | 'suspended')}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'suspended', label: 'Suspended' },
                ]}
                placeholder="Select status"
                searchPlaceholder="Search status…"
                aria-label="Account status"
              />
            </div>
          </div>}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Profile Picture</label>
            <div className="flex items-center gap-3">
              {avatar ? (
                <img loading="lazy" decoding="async" src={avatar} alt="" className="h-12 w-12 rounded-xl border border-slate-200 object-cover" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                  <User className="h-4 w-4" />
                </div>
              )}
              <button type="button" onClick={() => fileInputRef.current?.click()} className="px-3 py-2 rounded-xl border border-slate-200 font-semibold">
                <Upload className="inline h-3.5 w-3.5 mr-1" />
                {isUploadingAvatar ? 'Uploading…' : 'Change Photo'}
              </button>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void uploadAvatar(file);
              }} />
            </div>
          </div>
          {lockCredentials ? (
            <p className="rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">Email and password can only be changed by a Super Admin.</p>
          ) : (<>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">New Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep current password"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Leave blank to keep the current password. New passwords require at least 8 characters.
            </p>
          </div>

          </>)}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingAvatar}
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold transition-all shadow"
            >
              {isSaving ? 'Saving…' : 'Save Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
