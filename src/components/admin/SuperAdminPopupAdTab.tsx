import React, { useEffect, useState } from 'react';
import { requestUploadUrl } from '@workspace/api-client-react';
import { Eye, ImageIcon, Loader2, Megaphone, Save, Trash2, Upload } from 'lucide-react';
import type { PopupAdFrequency, PopupAdSetting, SiteSettings } from '../../types';
import { useToast } from '../common/Toast';
import { PopupAd } from '../public/PopupAd';

const EMPTY_AD: PopupAdSetting = {
  enabled: false,
  imageUrl: '',
  altText: '',
  linkUrl: '',
  openInNewTab: true,
  buttonText: '',
  closeDelaySeconds: 5,
  frequency: 'always',
  startsAt: '',
  endsAt: '',
  version: 0,
};

function preparePoster(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 1080 / image.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext('2d');
      if (!context || !canvas.width || !canvas.height) {
        reject(new Error('Could not prepare this image.'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not prepare this image.'));
          return;
        }
        const baseName = file.name.replace(/\.[^/.]+$/, '') || 'popup-ad';
        resolve(new File([blob], `${baseName}-popup.jpg`, { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.88);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This image could not be read.'));
    };
    image.src = objectUrl;
  });
}

interface Props {
  siteSettings: SiteSettings;
  canManage: boolean;
  onUpdateSiteSettings?: (next: SiteSettings) => Promise<boolean>;
}

export const SuperAdminPopupAdTab: React.FC<Props> = ({ siteSettings, canManage, onUpdateSiteSettings }) => {
  const { showToast } = useToast();
  const [form, setForm] = useState<PopupAdSetting>({ ...EMPTY_AD, ...(siteSettings.popupAd ?? {}) });
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...EMPTY_AD, ...(siteSettings.popupAd ?? {}) });
    setDirty(false);
  }, [siteSettings.popupAd]);

  const update = <K extends keyof PopupAdSetting>(key: K, value: PopupAdSetting[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
  };

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!canManage) {
      showToast('Superadmin access required', 'Only a superadmin can change the popup ad.', 'error');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Invalid image', 'Please choose a JPG, PNG or WEBP image.', 'error');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast('Image too large', 'Please choose an image under 8 MB.', 'error');
      return;
    }

    void (async () => {
      setUploading(true);
      try {
        const prepared = await preparePoster(file);
        const upload = await requestUploadUrl({
          name: prepared.name,
          size: prepared.size,
          contentType: prepared.type,
          visibility: 'public',
        });
        const response = await fetch(upload.uploadURL, {
          method: 'PUT',
          headers: { 'Content-Type': prepared.type },
          body: prepared,
        });
        if (!response.ok) throw new Error(`Image upload failed (${response.status}).`);
        update('imageUrl', `/api/storage/public-preview-objects${upload.objectPath}`);
        showToast('Image uploaded', 'Save the popup ad to make it live.', 'success');
      } catch (error) {
        showToast('Image upload failed', error instanceof Error ? error.message : 'Please try again.', 'error');
      } finally {
        setUploading(false);
      }
    })();
  };

  const handleSave = async () => {
    if (!canManage || !onUpdateSiteSettings || saving) return;
    const closeDelaySeconds = form.closeDelaySeconds ?? 5;
    if (form.enabled && !form.imageUrl) {
      showToast('Image needed', 'Upload an image before turning the popup on.', 'error');
      return;
    }
    if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) {
      showToast('Check the dates', 'The end date must be after the start date.', 'error');
      return;
    }
    if (!Number.isInteger(closeDelaySeconds) || closeDelaySeconds < 5 || closeDelaySeconds > 120) {
      showToast('Check the close delay', 'Choose a whole number between 5 and 120 seconds.', 'error');
      return;
    }
    const link = form.linkUrl?.trim() ?? '';
    if (link && !/^https?:\/\//i.test(link) && (!link.startsWith('/') || link.startsWith('//'))) {
      showToast('Check the link', 'Use https:// or a site path starting with /.', 'error');
      return;
    }
    const next = { ...form, closeDelaySeconds, frequency: 'always' as PopupAdFrequency, linkUrl: link, version: Date.now() };
    setSaving(true);
    try {
      const saved = await onUpdateSiteSettings({ ...siteSettings, popupAd: next });
      if (!saved) return;
      setForm(next);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1f2687] focus:outline-none focus:ring-2 focus:ring-[#1f2687]/15';
  const labelClass = 'mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500';
  const status = !form.enabled
    ? { text: 'Off', className: 'bg-slate-100 text-slate-600' }
    : !form.imageUrl
      ? { text: 'No image', className: 'bg-amber-50 text-amber-800' }
      : { text: 'Enabled', className: 'bg-emerald-50 text-emerald-700' };

  return (
    <div className="space-y-5" data-testid="superadmin-popup-ad">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-[#d91b2b]">
            <Megaphone className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-[#1f2687]">Popup Ad</h2>
            <p className="text-sm text-slate-500">Show this popup only on the Home page, every time Home is refreshed.</p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${status.className}`}>{status.text}</span>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span>
              <span className="block font-bold text-slate-900">Show popup on the website</span>
              <span className="text-sm text-slate-500">Turn it off to hide the ad from visitors.</span>
            </span>
            <input
              type="checkbox"
              className="h-6 w-11 accent-[#1f2687]"
              checked={form.enabled}
              onChange={(event) => update('enabled', event.target.checked)}
              disabled={!canManage}
              data-testid="toggle-popup-ad"
            />
          </label>

          <div>
            <span className={labelClass}>Ad image</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1f2687] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#11165a] ${!canManage || uploading ? 'pointer-events-none opacity-60' : ''}`}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploading ? 'Uploading…' : form.imageUrl ? 'Replace image' : 'Upload image'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleUpload} disabled={!canManage || uploading} />
              </label>
              {form.imageUrl && (
                <button type="button" onClick={() => update('imageUrl', '')} disabled={!canManage} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-600 hover:bg-rose-50 hover:text-[#d91b2b]">
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">JPG, PNG or WEBP; up to 8 MB. Large images are compressed before upload.</p>
            <p className="mt-1 text-xs text-slate-500">Portrait, square and landscape ratios are supported. The uploaded image keeps its original proportions without a padded background.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="popup-ad-link">Link when clicked (optional)</label>
              <input id="popup-ad-link" className={fieldClass} placeholder="https://… or /membership" value={form.linkUrl ?? ''} onChange={(event) => update('linkUrl', event.target.value)} disabled={!canManage} />
            </div>
            <div>
              <label className={labelClass} htmlFor="popup-ad-button">Button text (optional)</label>
              <input id="popup-ad-button" className={fieldClass} placeholder="Get your ticket" value={form.buttonText ?? ''} onChange={(event) => update('buttonText', event.target.value)} disabled={!canManage} />
            </div>
            <div>
              <label className={labelClass} htmlFor="popup-ad-alt">Image description</label>
              <input id="popup-ad-alt" className={fieldClass} placeholder="Short description for screen readers" value={form.altText ?? ''} onChange={(event) => update('altText', event.target.value)} disabled={!canManage} />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2">
              <input type="checkbox" className="h-4 w-4 accent-[#1f2687]" checked={form.openInNewTab ?? true} onChange={(event) => update('openInNewTab', event.target.checked)} disabled={!canManage} />
              Open the link in a new tab
            </label>
          </div>

          <div className="max-w-xs">
            <label className={labelClass} htmlFor="popup-ad-close-delay">Wait before the close button works (seconds)</label>
            <input
              id="popup-ad-close-delay"
              type="number"
              min={5}
              max={120}
              step={1}
              className={fieldClass}
              value={form.closeDelaySeconds ?? 5}
              onChange={(event) => update('closeDelaySeconds', Number(event.target.value))}
              disabled={!canManage}
              data-testid="input-popup-ad-close-delay"
            />
            <p className="mt-1 text-xs text-slate-500">The X is the only way to close the popup. It unlocks after at least 5 seconds.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="popup-ad-start">Start date</label>
              <input id="popup-ad-start" type="date" className={fieldClass} value={form.startsAt ?? ''} onChange={(event) => update('startsAt', event.target.value)} disabled={!canManage} />
            </div>
            <div>
              <label className={labelClass} htmlFor="popup-ad-end">End date</label>
              <input id="popup-ad-end" type="date" className={fieldClass} value={form.endsAt ?? ''} onChange={(event) => update('endsAt', event.target.value)} disabled={!canManage} />
            </div>
            <p className="text-xs text-slate-500 sm:col-span-2">Dates are optional. Outside this range, the popup is hidden automatically.</p>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => void handleSave()} disabled={!canManage || uploading || saving || !dirty} className="inline-flex items-center gap-2 rounded-xl bg-[#d91b2b] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#b91422] disabled:opacity-50" data-testid="button-save-popup-ad">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {saving ? 'Saving…' : 'Save popup ad'}
            </button>
            <button type="button" onClick={() => setPreviewing(true)} disabled={!form.imageUrl} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-[#1f2687] hover:bg-slate-50 disabled:opacity-50">
              <Eye className="h-4 w-4" /> Preview
            </button>
            {dirty && <span className="self-center text-xs font-semibold text-amber-700">Unsaved changes</span>}
          </div>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className={labelClass}>Current image</span>
          {form.imageUrl ? (
            <img src={form.imageUrl} alt={form.altText || 'Popup ad'} className="w-full rounded-xl border border-slate-200" loading="lazy" decoding="async" />
          ) : (
            <div className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-slate-400">
              <ImageIcon className="h-8 w-8" />
              <span className="text-sm font-semibold">No image yet</span>
            </div>
          )}
          <p className="mt-3 text-xs leading-relaxed text-slate-500">Saving an updated ad displays it once to visitors who dismissed the previous version.</p>
        </aside>
      </div>

      {previewing && form.imageUrl && <PopupAd ad={{ ...form, enabled: true }} preview onClose={() => setPreviewing(false)} />}
    </div>
  );
};

export default SuperAdminPopupAdTab;
