import React, { useEffect, useState } from 'react';
import { requestUploadUrl } from '@workspace/api-client-react';
import { Check, ImageIcon, Loader2, Save, Upload } from 'lucide-react';
import type { HomePromoBannerSetting, SiteSettings } from '../../types';
import { DEFAULT_SITE_SETTINGS } from '../../data/mockData';
import { useToast } from '../common/Toast';
import { HomePromoBanner } from '../public/HomePromoBanner';

interface Props {
  siteSettings: SiteSettings;
  canManage: boolean;
  onUpdateSiteSettings?: (next: SiteSettings) => Promise<boolean>;
}

const DEFAULT_BANNER = DEFAULT_SITE_SETTINGS.homePromoBanner as HomePromoBannerSetting;

function optimizeBanner(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const source = new Image();
    const objectUrl = URL.createObjectURL(file);
    source.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 1800 / source.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(source.naturalWidth * scale);
      canvas.height = Math.round(source.naturalHeight * scale);
      const context = canvas.getContext('2d');
      if (!context || !canvas.width || !canvas.height) {
        reject(new Error('Could not prepare this image.'));
        return;
      }
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not prepare this image.'));
          return;
        }
        const name = file.name.replace(/\.[^/.]+$/, '') || 'homepage-promotion';
        resolve(new File([blob], `${name}-banner.jpg`, { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.86);
    };
    source.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This image could not be read.'));
    };
    source.src = objectUrl;
  });
}

export const SuperAdminHomepageBannerTab: React.FC<Props> = ({ siteSettings, canManage, onUpdateSiteSettings }) => {
  const { showToast } = useToast();
  const [form, setForm] = useState<HomePromoBannerSetting>({
    ...DEFAULT_BANNER,
    ...(siteSettings.homePromoBanner ?? {}),
  });
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...DEFAULT_BANNER, ...(siteSettings.homePromoBanner ?? {}) });
    setDirty(false);
  }, [siteSettings.homePromoBanner]);

  const update = <K extends keyof HomePromoBannerSetting>(key: K, value: HomePromoBannerSetting[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
  };

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!canManage) {
      showToast('Superadmin access required', 'Only a superadmin can change the homepage banner.', 'error');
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
        const prepared = await optimizeBanner(file);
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
        showToast('Banner image uploaded', 'Save the homepage banner to publish this image.', 'success');
      } catch (error) {
        showToast('Image upload failed', error instanceof Error ? error.message : 'Please try again.', 'error');
      } finally {
        setUploading(false);
      }
    })();
  };

  const handleSave = async () => {
    if (!canManage || !onUpdateSiteSettings || saving) return;
    const linkUrl = form.linkUrl.trim();
    if (form.enabled && (!form.imageUrl || !linkUrl)) {
      showToast('Image and link required', 'An enabled homepage banner needs an image and a destination link.', 'error');
      return;
    }
    if (linkUrl && !/^https?:\/\//i.test(linkUrl) && (!linkUrl.startsWith('/') || linkUrl.startsWith('//'))) {
      showToast('Check the link', 'Use https:// or a site path starting with /.', 'error');
      return;
    }
    const next = { ...form, linkUrl, version: Date.now() };
    setSaving(true);
    try {
      const saved = await onUpdateSiteSettings({ ...siteSettings, homePromoBanner: next });
      if (!saved) return;
      setForm(next);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1f2687] focus:outline-none focus:ring-2 focus:ring-[#1f2687]/15';
  const labelClass = 'mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500';

  return (
    <div className="space-y-5" data-testid="superadmin-homepage-banner">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#ad7913]">
            <ImageIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-[#1f2687]">Homepage Promotion</h2>
            <p className="text-sm text-slate-500">A clickable animated banner below the homepage search and above Featured Profiles.</p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[#1f2687]"
            checked={form.enabled}
            onChange={(event) => update('enabled', event.target.checked)}
            disabled={!canManage}
            data-testid="toggle-homepage-banner"
          />
          Show on Home
        </label>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <span className={labelClass}>Banner image</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1f2687] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#11165a] ${!canManage || uploading ? 'pointer-events-none opacity-60' : ''}`}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploading ? 'Uploading…' : 'Replace image'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleUpload} disabled={!canManage || uploading} />
              </label>
              <p className="text-xs text-slate-500">JPG, PNG or WEBP; up to 8 MB. Original ratio is preserved and images are optimized.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="home-banner-link">Where should the banner open?</label>
              <input id="home-banner-link" className={fieldClass} value={form.linkUrl} onChange={(event) => update('linkUrl', event.target.value)} disabled={!canManage} placeholder="https://example.com or /membership" />
            </div>
            <div>
              <label className={labelClass} htmlFor="home-banner-label">Campaign label (optional)</label>
              <input id="home-banner-label" className={fieldClass} value={form.label ?? ''} onChange={(event) => update('label', event.target.value)} disabled={!canManage} placeholder="Event, offer, announcement…" />
            </div>
            <div>
              <label className={labelClass} htmlFor="home-banner-button">Button text (optional)</label>
              <input id="home-banner-button" className={fieldClass} value={form.buttonText ?? ''} onChange={(event) => update('buttonText', event.target.value)} disabled={!canManage} placeholder="Leave blank if image has a button" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="home-banner-alt">Accessible image description</label>
              <input id="home-banner-alt" className={fieldClass} value={form.altText ?? ''} onChange={(event) => update('altText', event.target.value)} disabled={!canManage} placeholder="Describe the promotion for screen readers" />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2">
              <input type="checkbox" className="h-4 w-4 accent-[#1f2687]" checked={form.openInNewTab ?? true} onChange={(event) => update('openInNewTab', event.target.checked)} disabled={!canManage} />
              Open the destination in a new tab
            </label>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => void handleSave()} disabled={!canManage || uploading || saving || !dirty} className="inline-flex items-center gap-2 rounded-xl bg-[#d91b2b] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#b91422] disabled:opacity-50" data-testid="button-save-homepage-banner">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {saving ? 'Saving…' : 'Save homepage banner'}
            </button>
            {dirty && <span className="self-center text-xs font-semibold text-amber-700">Unsaved changes</span>}
            {!dirty && <span className="inline-flex items-center gap-1 self-center text-xs font-semibold text-emerald-700"><Check className="h-4 w-4" /> Saved</span>}
          </div>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className={labelClass}>Live appearance</span>
          <div className="mt-3">
            <HomePromoBanner promotion={{ ...form, enabled: true }} preview />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">The whole image area is clickable. Replace this poster and destination for future events or announcements.</p>
        </aside>
      </div>
    </div>
  );
};

export default SuperAdminHomepageBannerTab;
