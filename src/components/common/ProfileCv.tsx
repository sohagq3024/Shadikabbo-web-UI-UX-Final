import React from 'react';
import type { MatrimonialProfile } from '../../types';

export interface CvOptions {
  /** Phone/email appear only when the viewer is permitted to see them. */
  showContact: boolean;
  /** Paid viewers may see a paid member's phone, but not email or precise address. */
  showPhoneOnly?: boolean;
  /** Photo appears only when the viewer is permitted to see it. */
  showPhoto: boolean;
}
export interface CvGroup { title: string; rows: Array<{ label: string; value: string }> }

const NOT_PROVIDED = 'Not provided';
const isRealPhoto = (src: string) => Boolean(src) && !src.startsWith('data:image/svg+xml');

const displayValue = (value: unknown): string => {
  if (typeof value === 'string') return value.trim() || NOT_PROVIDED;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return NOT_PROVIDED;
};

const displayList = (value: unknown): string => {
  if (Array.isArray(value)) {
    const items = value
      .map((item) => typeof item === 'string' ? item.trim() : '')
      .filter(Boolean);
    return items.length ? items.join(', ') : NOT_PROVIDED;
  }
  return displayValue(value);
};

const members = (p: MatrimonialProfile) =>
  (p.familyMembers || [])
    .map((m) => [m.name, m.relationship, m.profession].filter(Boolean).join(', '))
    .filter(Boolean).join('; ');

/** Only fields that registration actually collects. */
export function getCvGroups(p: MatrimonialProfile, o: CvOptions): CvGroup[] {
  const v = displayValue;
  const list = displayList;
  const groups: CvGroup[] = [
    { title: 'Personal', rows: [
      { label: 'Full name', value: v(p.name) },
      { label: 'Name in Bangla', value: v(p.candidateNameBangla) },
      { label: 'Profile created for', value: v(p.createdFor) },
      { label: 'Gender', value: v(p.gender) },
      { label: 'Date of birth', value: v(p.dateOfBirth) },
      { label: 'Age', value: v(p.age) },
      { label: 'Marital status', value: v(p.maritalStatus) },
      { label: 'Height', value: v(p.height) },
      { label: 'Weight', value: v(p.weight) },
      { label: 'Religion', value: v(p.religion) },
      { label: 'Religious sect', value: v(p.sect) },
      { label: 'About', value: v(p.bio) },
      { label: 'About in Bangla', value: v(p.bioBangla) },
    ] },
  ];
  if (o.showContact || o.showPhoneOnly) {
    groups.push({
      title: 'Contact',
      rows: [
        { label: 'Phone', value: v(p.phone) },
        ...(o.showContact ? [{ label: 'Email', value: v(p.email) }] : []),
      ],
    });
  }
  groups.push(
    { title: 'Residence', rows: [
      { label: 'Present country', value: v(p.presentCountry) }, { label: 'Present city', value: v(p.presentCity) },
      { label: 'Present address', value: o.showContact ? v(p.presentAddress) : (p.presentAddress ? 'Shared after contact approval' : NOT_PROVIDED) },
      { label: 'Permanent country', value: v(p.permanentCountry) }, { label: 'Permanent city / district', value: v(p.permanentDistrict) },
      { label: 'Permanent address', value: o.showContact ? v(p.permanentAddress) : (p.permanentAddress ? 'Shared after contact approval' : NOT_PROVIDED) },
      { label: 'Citizenship / residency', value: v(p.citizenshipStatus) },
    ] },
    { title: 'Education & career', rows: [
      { label: 'Education', value: v(p.education) },
      { label: 'Highest degree', value: v(p.highestDegree) },
      { label: 'Institution', value: v(p.institution) },
      { label: 'Profession', value: v(p.profession) },
      { label: 'Job title', value: v(p.jobTitle) },
      { label: 'Company / sector', value: v(p.companyOrSector) },
      { label: 'Job type', value: v(p.jobType) },
      { label: 'Monthly income', value: v(p.monthlyIncome) },
    ] },
    { title: 'Family', rows: [
      { label: "Father's name", value: v(p.fatherName) }, { label: "Father's profession", value: v(p.fatherProfession) },
      { label: "Mother's name", value: v(p.motherName) }, { label: "Mother's profession", value: v(p.motherProfession) },
      { label: 'Other family members', value: members(p) || NOT_PROVIDED },
      { label: 'Brothers', value: v(p.brotherCount) },
      { label: 'Brother details', value: v(p.brotherDetails) },
      { label: 'Sisters', value: v(p.sisterCount) },
      { label: 'Sister details', value: v(p.sisterDetails) },
      { label: 'Family values', value: v(p.familyValues) }, { label: 'Economic status', value: v(p.economicStatus) },
      { label: 'Family notes', value: v(p.familyNotes) },
    ] },
    { title: 'Partner expectations', rows: [
      { label: 'Preferred age range', value: p.partnerMinAge || p.partnerMaxAge
        ? `${p.partnerMinAge || '—'}–${p.partnerMaxAge || '—'}`
        : NOT_PROVIDED },
      { label: 'Minimum height', value: v(p.partnerMinHeight) },
      { label: 'Education', value: list(p.partnerEducation) },
      { label: 'Profession', value: list(p.partnerProfession) },
      { label: 'Marital status', value: list(p.partnerMaritalStatus) },
      { label: 'Preferred location', value: list(p.partnerLocation) },
      { label: 'Expectations', value: v(p.partnerOtherPreferences || p.partnerNotes) },
    ] },
  );
  return groups;
}

export const ProfileCv: React.FC<{ profile: MatrimonialProfile } & CvOptions> = ({ profile, showContact, showPhoneOnly, showPhoto }) => {
  const groups = getCvGroups(profile, { showContact, showPhoneOnly, showPhoto });
  const photo = showPhoto && isRealPhoto(profile.avatar) ? profile.avatar : '';
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
        {photo ? (
          <img src={photo} alt={profile.name} loading="lazy" decoding="async" className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 object-cover" />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 text-center text-[10px] text-slate-400">No photo</div>
        )}
        <div className="min-w-0">
          <h3 className="break-words text-lg font-bold text-slate-900">{profile.name}</h3>
          <p className="font-mono text-xs font-bold text-[#D91B2B]">{profile.profileId}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {groups.map((g) => (
          <section key={g.title} className="min-w-0 rounded-lg border border-slate-200 bg-white p-3">
            <h4 className="mb-2 border-b border-slate-100 pb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#1f2687]">{g.title}</h4>
            <dl className="space-y-1.5">
              {g.rows.map((r) => (
                <div key={r.label} className="grid grid-cols-[40%_1fr] gap-2 text-xs">
                  <dt className="text-slate-500">{r.label}</dt>
                  <dd className={`break-words ${r.value === NOT_PROVIDED ? 'text-slate-400' : 'font-semibold text-slate-800'}`}>{r.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** Safe printable HTML in a hidden iframe; users choose "Save as PDF" in the browser dialog. */
export function printProfileCv(profile: MatrimonialProfile, o: CvOptions): void {
  const groups = getCvGroups(profile, o);
  const photo = o.showPhoto && isRealPhoto(profile.avatar) ? new URL(profile.avatar, window.location.origin).href : '';
  const body = groups.map((g) => `<section><h2>${esc(g.title)}</h2><table>${g.rows.map((r) =>
    `<tr><th>${esc(r.label)}</th><td>${esc(r.value)}</td></tr>`).join('')}</table></section>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(profile.profileId)} biodata</title><style>
body{font:13px/1.45 Georgia,serif;color:#1e293b;margin:24px}header{display:flex;gap:16px;align-items:center;border-bottom:2px solid #1f2687;padding-bottom:12px;margin-bottom:12px}
header img{width:96px;height:96px;object-fit:cover;border:1px solid #cbd5e1}h1{margin:0;font-size:22px}p{margin:2px 0;color:#b91422;font-family:monospace}
h2{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#1f2687;margin:14px 0 4px;border-bottom:1px solid #e2e8f0}
table{width:100%;border-collapse:collapse}th{width:34%;text-align:left;color:#64748b;font-weight:normal;vertical-align:top;padding:3px 8px 3px 0}td{padding:3px 0;font-weight:bold}
section{break-inside:avoid}</style></head><body><header>${photo ? `<img src="${esc(photo)}" alt="">` : ''}<div><h1>${esc(profile.name)}</h1><p>${esc(profile.profileId)}</p></div></header>${body}</body></html>`;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => frame.remove(), 60_000);
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}
