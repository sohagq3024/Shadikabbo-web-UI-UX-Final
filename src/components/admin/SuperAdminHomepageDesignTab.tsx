import React, { useEffect, useState } from 'react';
import { requestUploadUrl } from '@workspace/api-client-react';
import { Check, ExternalLink, ImagePlus, LayoutTemplate, Loader2, RotateCcw, Save } from 'lucide-react';
import type { HomepageDesignSetting, SiteSettings } from '../../types';
import { useToast } from '../common/Toast';
import { ImageCropDialog, type CropOutput } from './ImageCropDialog';

interface Props {
  siteSettings: SiteSettings;
  canManage: boolean;
  onUpdateSiteSettings?: (next: SiteSettings) => Promise<boolean>;
}

const BASE = import.meta.env.BASE_URL;
const DEF = (name: string) => `${BASE}home-v2/${name}`;

type SlotKey = 'hero' | 'why' | 'avatar' | `window${0 | 1 | 2 | 3}` | `panel${0 | 1 | 2}`;
interface Slot {
  key: SlotKey;
  label: string;
  aspect: number;
  ratioLabel: string;
  outputs: CropOutput[];
  fallback: string;
}

const SLOTS: Record<string, Slot> = {
  hero: { key: 'hero', label: 'Hero photo (top of the homepage)', aspect: 16 / 9, ratioLabel: '16:9', outputs: [{ width: 1600, height: 900, suffix: '1600' }, { width: 960, height: 540, suffix: '960' }], fallback: DEF('hero-couple-1600.webp') },
  why: { key: 'why', label: '"Why Shadikabbo" photo', aspect: 4 / 5, ratioLabel: '4:5 (portrait)', outputs: [{ width: 800, height: 1000, suffix: '800x1000' }], fallback: DEF('why-story.webp') },
  avatar: { key: 'avatar', label: 'Privacy phone avatar', aspect: 1, ratioLabel: '1:1 (square)', outputs: [{ width: 240, height: 240, suffix: '240' }], fallback: DEF('privacy-avatar.webp') },
};
const WINDOW_DEFAULTS = ['bd', 'uk', 'us', 'ca'].map((c) => DEF(`couple-${c}.webp`));
const PANEL_DEFAULTS = ['uk', 'bd', 'ca'].map((c) => DEF(`couple-${c}.webp`));
const PANEL_NAMES = ['Meet (panel 1)', 'Choose (panel 2)', 'Marry (panel 3)'];
for (let i = 0; i < 4; i++) {
  SLOTS[`window${i}`] = { key: `window${i}` as SlotKey, label: `Window banner photo ${i + 1}`, aspect: 9 / 16, ratioLabel: '9:16 (tall)', outputs: [{ width: 600, height: 1067, suffix: '600' }], fallback: WINDOW_DEFAULTS[i] };
}
for (let i = 0; i < 3; i++) {
  SLOTS[`panel${i}`] = { key: `panel${i}` as SlotKey, label: `Story ${PANEL_NAMES[i]}`, aspect: 9 / 16, ratioLabel: '9:16 (tall)', outputs: [{ width: 720, height: 1280, suffix: '720' }], fallback: PANEL_DEFAULTS[i] };
}

const getSlotUrl = (d: HomepageDesignSetting, key: SlotKey): string | undefined => {
  if (key === 'hero') return d.heroImage;
  if (key === 'why') return d.whyImage;
  if (key === 'avatar') return d.privacyAvatar;
  if (key.startsWith('window')) return d.windowImages?.[Number(key.slice(6))];
  return d.panelImages?.[Number(key.slice(5))];
};

const setSlotUrls = (d: HomepageDesignSetting, key: SlotKey, urls: string[] | null): HomepageDesignSetting => {
  const first = urls?.[0] ?? '';
  if (key === 'hero') return { ...d, heroImage: first, heroImageMobile: urls?.[1] ?? '' };
  if (key === 'why') return { ...d, whyImage: first };
  if (key === 'avatar') return { ...d, privacyAvatar: first };
  const isWindow = key.startsWith('window');
  const i = Number(key.slice(isWindow ? 6 : 5));
  const list = [...((isWindow ? d.windowImages : d.panelImages) ?? [])];
  while (list.length <= i) list.push('');
  list[i] = first;
  return isWindow ? { ...d, windowImages: list } : { ...d, panelImages: list };
};

async function uploadPublic(file: File): Promise<string> {
  const upload = await requestUploadUrl({ name: file.name, size: file.size, contentType: file.type, visibility: 'public' });
  const response = await fetch(upload.uploadURL, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
  if (!response.ok) throw new Error(`Image upload failed (${response.status}).`);
  return `/api/storage/public-preview-objects${upload.objectPath}`;
}

const lines = (v?: string[]) => (v ?? []).join('\n');
// keep empty lines while typing; they are removed when saving
const toList = (v: string) => v.split('\n').slice(0, 6);
const cleanList = (v?: string[]) => v?.map((x) => x.trim()).filter(Boolean);

export const SuperAdminHomepageDesignTab: React.FC<Props> = ({ siteSettings, canManage, onUpdateSiteSettings }) => {
  const { showToast } = useToast();
  const [form, setForm] = useState<HomepageDesignSetting>(siteSettings.homepageDesign ?? {});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [crop, setCrop] = useState<{ slot: Slot; file: File } | null>(null);

  useEffect(() => {
    setForm(siteSettings.homepageDesign ?? {});
    setDirty(false);
  }, [siteSettings.homepageDesign]);

  const patch = (next: Partial<HomepageDesignSetting>) => {
    setForm((p) => ({ ...p, ...next }));
    setDirty(true);
  };
  const sections = form.sections ?? {};

  const choose = (slot: Slot) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Invalid image', 'Please choose a JPG, PNG or WEBP image.', 'error');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast('Image too large', 'Please choose an image under 15 MB.', 'error');
      return;
    }
    setCrop({ slot, file });
  };

  const handleCropped = async (files: File[]) => {
    if (!crop) return;
    const urls: string[] = [];
    for (const f of files) urls.push(await uploadPublic(f));
    setForm((p) => setSlotUrls(p, crop.slot.key, urls));
    setDirty(true);
    setCrop(null);
    showToast('Photo uploaded', 'Press "Save homepage design" to show it on the website.', 'success');
  };

  const resetSlot = (slot: Slot) => {
    setForm((p) => setSlotUrls(p, slot.key, null));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!canManage || !onUpdateSiteSettings || saving) return;
    const next: HomepageDesignSetting = { ...form, rotatingEn: cleanList(form.rotatingEn), rotatingBn: cleanList(form.rotatingBn), version: Date.now() };
    setSaving(true);
    try {
      const ok = await onUpdateSiteSettings({ ...siteSettings, homepageDesign: next });
      if (ok) {
        setForm(next);
        setDirty(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#7A1426] focus:outline-none focus:ring-2 focus:ring-[#7A1426]/15 disabled:bg-slate-50';
  const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500';
  const card = 'space-y-4 rounded-2xl border border-slate-200 bg-white p-5';

  const slotCard = (slot: Slot) => {
    const url = getSlotUrl(form, slot.key)?.trim();
    return (
      <div key={slot.key} className="rounded-xl border border-slate-200 p-3">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-slate-800">{slot.label}</p>
            <p className="text-[11px] font-semibold text-[#7A1426]">Ratio {slot.ratioLabel} · {slot.outputs[0].width}×{slot.outputs[0].height}</p>
          </div>
          {url ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Custom</span> : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">Default</span>}
        </div>
        <div className="mx-auto overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200" style={{ aspectRatio: String(slot.aspect), maxWidth: slot.aspect < 1 ? 150 : slot.aspect === 1 ? 180 : '100%' }}>
          <img src={url || slot.fallback} alt="" className="h-full w-full object-cover" loading="lazy" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7A1426] px-3 py-2 text-xs font-bold text-white hover:bg-[#5A0F1E] ${!canManage ? 'pointer-events-none opacity-50' : ''}`}>
            <ImagePlus className="h-3.5 w-3.5" /> {url ? 'Change & crop' : 'Upload & crop'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={choose(slot)} disabled={!canManage} />
          </label>
          {url && (
            <button type="button" onClick={() => resetSlot(slot)} disabled={!canManage} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              <RotateCcw className="h-3.5 w-3.5" /> Use default
            </button>
          )}
        </div>
      </div>
    );
  };

  const toggle = (checked: boolean, onChange: (v: boolean) => void, title: string, hint?: string) => (
    <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#7A1426]" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={!canManage} />
      <span>
        <span className="block text-sm font-bold text-slate-800">{title}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );

  const textPair = (p: { title: string; en?: string; bn?: string; onEn: (v: string) => void; onBn: (v: string) => void; multiline?: boolean; hint?: string; placeholderEn?: string; placeholderBn?: string }) => (
    <div>
      <span className={label}>{p.title}</span>
      {p.hint && <p className="-mt-0.5 mb-1.5 text-xs text-slate-500">{p.hint}</p>}
      <div className="grid gap-2 md:grid-cols-2">
        {p.multiline ? (
          <>
            <textarea rows={3} className={field} value={p.en ?? ''} onChange={(e) => p.onEn(e.target.value)} disabled={!canManage} placeholder={p.placeholderEn} aria-label={`${p.title} (English)`} />
            <textarea rows={3} className={field} value={p.bn ?? ''} onChange={(e) => p.onBn(e.target.value)} disabled={!canManage} placeholder={p.placeholderBn} aria-label={`${p.title} (বাংলা)`} />
          </>
        ) : (
          <>
            <input className={field} value={p.en ?? ''} onChange={(e) => p.onEn(e.target.value)} disabled={!canManage} placeholder={p.placeholderEn} aria-label={`${p.title} (English)`} />
            <input className={field} value={p.bn ?? ''} onChange={(e) => p.onBn(e.target.value)} disabled={!canManage} placeholder={p.placeholderBn} aria-label={`${p.title} (বাংলা)`} />
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5" data-testid="superadmin-homepage-design">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F6E6D3] text-[#7A1426]">
            <LayoutTemplate className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-[#3D0A14]">Homepage Design</h2>
            <p className="text-sm text-slate-500">Photos, hero text, top bar and sections of the new homepage. Empty fields use the built-in design.</p>
          </div>
        </div>
        <a href={BASE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <ExternalLink className="h-3.5 w-3.5" /> Open homepage
        </a>
      </header>

      <section className={card}>
        <h3 className="text-base font-bold text-[#3D0A14]">Look & sections</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {toggle(form.newTopBar !== false, (v) => patch({ newTopBar: v }), 'New maroon & gold top bar on the homepage', 'The logo stays exactly the same.')}
          {toggle(form.showLangToggle !== false, (v) => patch({ showLangToggle: v }), 'Show the বাংলা / EN switch')}
          {toggle(sections.story !== false, (v) => patch({ sections: { ...sections, story: v } }), 'Why us, problems, old vs new, window banner')}
          {toggle(sections.ribbon !== false, (v) => patch({ sections: { ...sections, ribbon: v } }), "Country flags and 'who it is for' ribbon")}
          {toggle(sections.journey !== false, (v) => patch({ sections: { ...sections, journey: v } }), '5 steps, privacy phones, story panels, features')}
          {toggle(sections.closing !== false, (v) => patch({ sections: { ...sections, closing: v } }), 'FAQ and closing call to action')}
        </div>
        <div className="max-w-xs">
          <label className={label} htmlFor="hd-lang">First language for new visitors</label>
          <select id="hd-lang" className={field} value={form.defaultLang ?? 'en'} onChange={(e) => patch({ defaultLang: e.target.value as 'en' | 'bn' })} disabled={!canManage}>
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
          </select>
        </div>
      </section>

      <section className={card}>
        <h3 className="text-base font-bold text-[#3D0A14]">Hero</h3>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          {slotCard(SLOTS.hero)}
          <div className="space-y-2 text-xs text-slate-500">
            <p><b className="text-slate-700">Tip:</b> keep the people on the right half of the photo. The text sits on the left on computers; on phones the photo shows above the text.</p>
            <p>One upload makes two sizes: 1600×900 for computers and 960×540 for phones.</p>
            <div>
              <label className={label} htmlFor="hd-alt">Photo description (for screen readers)</label>
              <input id="hd-alt" className={field} value={form.heroAlt ?? ''} onChange={(e) => patch({ heroAlt: e.target.value })} disabled={!canManage} placeholder="Groom proposing with a ring, happy bride" />
            </div>
          </div>
        </div>
        {textPair({ title: 'Small line above the headline', en: form.eyebrowEn, bn: form.eyebrowBn, onEn: (v) => patch({ eyebrowEn: v }), onBn: (v) => patch({ eyebrowBn: v }), placeholderEn: 'Serving Bangladeshi families at home and abroad since 2015', placeholderBn: '২০১৫ থেকে দেশ ও প্রবাসের বাঙালি পরিবারের পাশে' })}
        {textPair({ title: 'Headline', hint: 'Write {word} where the rotating gold word should appear.', en: form.headlineEn, bn: form.headlineBn, onEn: (v) => patch({ headlineEn: v }), onBn: (v) => patch({ headlineBn: v }), placeholderEn: 'Find the {word} to marry, the safe and respectful way', placeholderBn: 'বিয়ের জন্য {word} খুঁজুন, আরও নিরাপদ আর সম্মানের পথে' })}
        <div>
          <span className={label}>Rotating gold words (one per line, up to 6)</span>
          <div className="grid gap-2 md:grid-cols-2">
            <textarea rows={3} className={field} value={lines(form.rotatingEn)} onChange={(e) => patch({ rotatingEn: toList(e.target.value) })} disabled={!canManage} placeholder={'right person\nlife partner\nsoulmate'} aria-label="Rotating words (English)" />
            <textarea rows={3} className={field} value={lines(form.rotatingBn)} onChange={(e) => patch({ rotatingBn: toList(e.target.value) })} disabled={!canManage} placeholder={'সঠিক মানুষটি\nজীবনসঙ্গী\nমনের মানুষ'} aria-label="Rotating words (বাংলা)" />
          </div>
        </div>
        {textPair({ title: 'Short description', multiline: true, en: form.leadEn, bn: form.leadBn, onEn: (v) => patch({ leadEn: v }), onBn: (v) => patch({ leadBn: v }), placeholderEn: 'Shadikabbo is a verified, family-first matrimonial service…', placeholderBn: 'শাদী কাব্য বাংলাদেশ আর বিশ্বজুড়ে বাঙালি পরিবারের জন্য…' })}
        <p className="text-xs text-slate-500">Leave a box empty to keep the built-in text. Left box = English, right box = বাংলা.</p>
      </section>

      <section className={card}>
        <h3 className="text-base font-bold text-[#3D0A14]">Other homepage photos</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {slotCard(SLOTS.why)}
          {slotCard(SLOTS.avatar)}
        </div>
        <p className={label}>Window banner (4 photos side by side)</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => slotCard(SLOTS[`window${i}`]))}
        </div>
        <p className={label}>Full-screen story panels</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => slotCard(SLOTS[`panel${i}`]))}
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
        <button type="button" onClick={() => void handleSave()} disabled={!canManage || saving || !dirty} className="inline-flex items-center gap-2 rounded-xl bg-[#7A1426] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#5A0F1E] disabled:opacity-50" data-testid="button-save-homepage-design">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {saving ? 'Saving…' : 'Save homepage design'}
        </button>
        {dirty ? <span className="text-xs font-semibold text-amber-700">Unsaved changes</span> : <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><Check className="h-4 w-4" /> Saved</span>}
        {!canManage && <span className="text-xs text-slate-500">Only a Super Admin can change this.</span>}
      </div>

      {crop && (
        <ImageCropDialog
          file={crop.file}
          title={`Crop: ${crop.slot.label}`}
          aspect={crop.slot.aspect}
          ratioLabel={crop.slot.ratioLabel}
          outputs={crop.slot.outputs}
          onCancel={() => setCrop(null)}
          onDone={handleCropped}
        />
      )}
    </div>
  );
};

export default SuperAdminHomepageDesignTab;
