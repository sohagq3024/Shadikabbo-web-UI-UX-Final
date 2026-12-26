import React, { useMemo, useRef, useState } from 'react';
import { useListRegistrationOptions, getListRegistrationOptionsQueryKey } from '@workspace/api-client-react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { MatrimonialProfile, UserAccount, FamilyMember } from '../../types';
import { useToast } from '../common/Toast';
import { SearchableSelect, SearchableSelectOption } from '../common/SearchableSelect';
import { FEATURED_COUNTRIES } from '../../data/locationData';
import { buildOptionCategories } from '../../utils/optionCategoriesFromGrouped';
import { citiesFor, flattenGroups, resolveCategories, stringOptions } from '../../utils/registrationCategories';
import { BANGLADESH_DIVISIONS } from '../../utils/paymentBilling';
import { optimizeAndUploadProfilePhoto } from '../../utils/profilePhotoUpload';

interface Props {
  currentUser: UserAccount;
  myProfile: MatrimonialProfile;
  onUpdateProfile: (updated: MatrimonialProfile) => void;
  onCancel: () => void;
}

const input = 'w-full rounded-xl border border-[#DCE1F0] bg-white px-3 py-2.5 text-xs text-[#11165A] focus:outline-none focus:ring-2 focus:ring-[#1F2687]/18 focus:border-[#1F2687] transition-colors';
const hasPhoto = (src: string) => Boolean(src) && !src.startsWith('data:image/svg+xml');

/** Own-biodata editor: exactly the registration fields and selectors, nothing else. */
export const EditBiodataSection: React.FC<Props> = ({ currentUser, myProfile, onUpdateProfile, onCancel }) => {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState<MatrimonialProfile>(myProfile);
  const [uploading, setUploading] = useState(false);
  const set = (patch: Partial<MatrimonialProfile>) => setF((p) => ({ ...p, ...patch }));

  const optionsQuery = useListRegistrationOptions({ grouped: true }, {
    query: { queryKey: getListRegistrationOptionsQueryKey({ grouped: true }), retry: false, staleTime: 5 * 60_000 },
  });
  const cats = useMemo(() => resolveCategories(buildOptionCategories(optionsQuery.data as never)), [optionsQuery.data]);
  const countryOpts: SearchableSelectOption[] = cats.countries.map((c) => ({ value: c, label: c, group: FEATURED_COUNTRIES.includes(c) ? 'Popular Countries' : 'All Countries A-Z' }));
  const cityOpts = (country: string): SearchableSelectOption[] => citiesFor(cats, country).map((c) => ({ value: c, label: c, group: country || 'Suggested locations' }));

  const pick = (label: string, key: keyof MatrimonialProfile, options: SearchableSelectOption[], patch?: Partial<MatrimonialProfile>) => (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
      <SearchableSelect value={(f[key] as string) ?? ''} onChange={(v) => set({ [key]: v, ...(patch ?? {}) } as Partial<MatrimonialProfile>)} options={options} placeholder="Select" aria-label={label} />
    </div>
  );
  const text = (label: string, key: keyof MatrimonialProfile, type = 'text') => (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
      <input type={type} value={(f[key] as string) ?? ''} onChange={(e) => set({ [key]: e.target.value } as Partial<MatrimonialProfile>)} className={input} />
    </div>
  );
  const box = 'space-y-3 rounded-2xl border border-[#E3E7F2] bg-[#F8FAFE] p-4 sm:p-5';
  const grid = 'grid grid-cols-1 gap-3 sm:grid-cols-2';
  const members = f.familyMembers ?? [];
  const setMember = (i: number, patch: Partial<FamilyMember>) => set({ familyMembers: members.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  const upload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Invalid photo', 'Select an image file to upload.', 'error');
      return;
    }
    setUploading(true);
    try {
      const u = await optimizeAndUploadProfilePhoto(file, { profileId: myProfile.id });
      set({ avatarObjectPath: u.objectPath, avatar: `/api/storage${u.objectPath}` });
    } catch (e) {
      showToast('Photo upload failed', e instanceof Error ? e.message : 'Please try again.', 'error');
    } finally { setUploading(false); }
  };

  return (
    <form className="dash-panel-enter max-w-5xl space-y-4 rounded-3xl border border-[#E3E7F2] bg-white p-4 sm:p-7 shadow-[0_14px_34px_-26px_rgba(17,22,90,0.18)]" onSubmit={(e) => {
      e.preventDefault();
      if (uploading) return;
      onUpdateProfile({ ...f, name: f.name.trim() || myProfile.name });
    }}>
      <section className={box}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#11165A]">Candidate</h3>
        <div className={grid}>
          {text('Candidate name', 'name')}
          {pick('Profile created for', 'createdFor', stringOptions(cats.createdFor))}
          {pick('Gender', 'gender', stringOptions(['Male', 'Female']))}
          {text('Date of birth', 'dateOfBirth', 'date')}
          <div><span className="mb-1 block text-xs font-semibold text-slate-700">Phone</span><p className={`${input} bg-slate-100 text-slate-600`}>{f.phone || currentUser.phone || 'Not provided'}</p></div>
          <div><span className="mb-1 block text-xs font-semibold text-slate-700">Email</span><p className={`${input} bg-slate-100 text-slate-600`}>{f.email || currentUser.email || 'Not provided'}</p></div>
        </div>
      </section>
      <section className={box}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Education, career and residence</h3>
        <p className="text-[11px] text-slate-500">বিভাগ ও পোস্টকোড একবার যোগ করলে membership payment-এর সময় আলাদা তথ্যের ফর্ম আসবে না।</p>
        <div className={grid}>
          {pick('Educational qualification', 'education', flattenGroups(cats.educationGroups))}
          {pick('Profession', 'profession', flattenGroups(cats.professionGroups))}
          {pick('Job type', 'jobType', stringOptions(cats.jobTypes))}
          {pick('Marital status', 'maritalStatus', stringOptions(cats.maritalStatuses))}
          {pick('Height', 'height', stringOptions(cats.heights))}
          <span className="hidden sm:block" />
          {pick('Present country', 'presentCountry', countryOpts, { presentCity: '' })}
          {pick('Present city', 'presentCity', cityOpts(f.presentCountry ?? ''))}
          {text('Present address', 'presentAddress')}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Membership billing division</label>
            <select value={f.billingState ?? ''} onChange={(e) => set({ billingState: e.target.value })} className={input}>
              <option value="">Select division</option>
              {BANGLADESH_DIVISIONS.map((division) => <option key={division} value={division}>{division}</option>)}
            </select>
          </div>
          {text('Membership billing postcode', 'billingPostcode')}
          <span className="hidden sm:block" />
          {pick('Permanent country', 'permanentCountry', countryOpts, { permanentDistrict: '' })}
          {pick('Permanent city / district', 'permanentDistrict', cityOpts(f.permanentCountry ?? ''))}
          {text('Permanent address', 'permanentAddress')}
        </div>
      </section>
      <section className={box}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Family</h3>
        <div className={grid}>
          {text("Father's name", 'fatherName')}{text("Father's profession", 'fatherProfession')}
          {text("Mother's name", 'motherName')}{text("Mother's profession", 'motherProfession')}
          {pick('Family values', 'familyValues', stringOptions(cats.familyValues))}
          {pick('Economic status', 'economicStatus', stringOptions(cats.economicStatuses))}
          {text('Family notes', 'familyNotes')}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-700">Other family members</span>
            <button type="button" onClick={() => set({ familyMembers: [...members, { id: `fm-${Math.random().toString(36).slice(2, 9)}`, name: '', relationship: '', profession: '' }] })} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold"><Plus className="h-3 w-3" />Add</button></div>
          {members.map((m, i) => (
            <div key={m.id ?? i} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              {(['name', 'relationship', 'profession'] as const).map((k) => (
                <input key={k} aria-label={`Member ${i + 1} ${k}`} placeholder={k[0].toUpperCase() + k.slice(1)} value={m[k] ?? ''} onChange={(e) => setMember(i, { [k]: e.target.value })} className={input} />
              ))}
              <button type="button" aria-label={`Remove member ${i + 1}`} onClick={() => set({ familyMembers: members.filter((_, j) => j !== i) })} className="rounded-md px-2 text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </section>
      <section className={box}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Partner expectations and photo</h3>
        <textarea rows={3} value={f.partnerOtherPreferences ?? ''} onChange={(e) => set({ partnerOtherPreferences: e.target.value, partnerNotes: e.target.value })} className={input} aria-label="Partner expectations" />
        <div className="flex flex-wrap items-center gap-3">
          {hasPhoto(f.avatar) ? <img loading="lazy" decoding="async" src={f.avatar} alt="Candidate" className="h-16 w-16 rounded-lg border border-slate-200 object-cover" /> : <span className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 text-[10px] text-slate-400">No photo</span>}
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void upload(file); }} />
          <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-60"><Upload className="h-3.5 w-3.5" />{uploading ? 'Uploading...' : 'Replace photo'}</button>
          <span className="text-[11px] text-slate-400">Large images are automatically resized before upload.</span>
        </div>
      </section>
      <div className="flex justify-end gap-2.5 pt-2">
        <button type="button" onClick={onCancel} className="dash-press rounded-full border border-[#DCE1F0] bg-[#F6F8FC] hover:bg-[#EEF1FA] px-5 py-2.5 text-xs font-bold text-[#1F2687] cursor-pointer">Cancel</button>
        <button type="submit" disabled={uploading} className="dash-press dash-shimmer-btn inline-flex items-center gap-1.5 rounded-full bg-[#D91B2B] hover:bg-[#b91422] px-6 py-2.5 text-xs font-bold text-white shadow-[0_10px_22px_-12px_rgba(217,27,43,0.55)] disabled:opacity-60 cursor-pointer"><Save className="h-4 w-4" />Save biodata</button>
      </div>
    </form>
  );
};
