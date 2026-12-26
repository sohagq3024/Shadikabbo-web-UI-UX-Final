import React, { useState } from 'react';
import { requestUploadUrl } from '@workspace/api-client-react';
import {
  SiteSettings,
  MatrimonialProfile,
  HeroMobileMockup,
  CountryCardSetting,
  FeaturedProfilePreview,
} from '../../types';
import {
  PhoneCall,
  Crown,
  Save,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  Eye,
  DollarSign,
  Building,
  Mail,
  MessageCircle,
  Smartphone,
  Users,
  Globe,
  Upload,
  Image as ImageIcon,
  Check,
  Plus,
  Trash2,
  Clock,
  ShieldCheck,
  MapPin,
  Briefcase,
  GraduationCap,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '../common/Toast';
import { SearchableSelect } from '../common/SearchableSelect';
import { RegistrationOptionsManager } from './RegistrationOptionsManager';
import { DEFAULT_FEATURED_PROFILE_PREVIEWS } from '../../data/mockData';

function prepareImage(file: File, shape: 'square' | 'portrait'): Promise<File> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const targetWidth = shape === 'portrait' ? 720 : 800;
      const targetHeight = shape === 'portrait' ? 1280 : 800;
      const targetRatio = targetWidth / targetHeight;
      const sourceRatio = image.naturalWidth / image.naturalHeight;
      const sourceWidth =
        sourceRatio > targetRatio ? image.naturalHeight * targetRatio : image.naturalWidth;
      const sourceHeight =
        sourceRatio > targetRatio ? image.naturalHeight : image.naturalWidth / targetRatio;
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const context = canvas.getContext('2d');

      if (!context || sourceWidth <= 0 || sourceHeight <= 0) {
        reject(new Error('Could not prepare this image for upload.'));
        return;
      }

      const sourceX = (image.naturalWidth - sourceWidth) / 2;
      const sourceY = (image.naturalHeight - sourceHeight) / 2;
      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        targetWidth,
        targetHeight
      );
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Could not create a square image.'));
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, '') || 'homepage-preview';
          resolve(new File([blob], `${baseName}-${shape}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.86
      );
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This image could not be read.'));
    };
    image.src = objectUrl;
  });
}

interface SiteControlCMSProps {
  settings: SiteSettings;
  allProfiles?: MatrimonialProfile[];
  onUpdateSettings: (newSettings: SiteSettings) => void | Promise<boolean>;
  canManageSiteSettings: boolean;
  onUpdateProfile?: (updated: MatrimonialProfile) => void;
  initialSection?: SiteControlSection;
}

export type SiteControlSection =
  | 'hero_frames'
  | 'featured_profiles'
  | 'country_cards'
  | 'callback_desk'
  | 'registration_options';

export const SiteControlCMS: React.FC<SiteControlCMSProps> = ({
  settings,
  allProfiles = [],
  onUpdateSettings,
  canManageSiteSettings,
  onUpdateProfile,
  initialSection = 'hero_frames',
}) => {
  const { showToast } = useToast();

  // Active Sub-Tab: hero_frames | featured_profiles | country_cards | callback_desk | registration_options
  const [activeSubTab, setActiveSubTab] = useState<SiteControlSection>(initialSection);

  React.useEffect(() => {
    setActiveSubTab(initialSection);
  }, [initialSection]);

  // Local state for immediate responsiveness and form editing
  const [formData, setFormData] = useState<SiteSettings>({ ...settings });
  const [featuredProfilesData, setFeaturedProfilesData] = useState<FeaturedProfilePreview[]>(() => {
    const saved = settings.featuredProfiles || [];
    return Array.from({ length: 3 }, (_, index) => saved[index] || DEFAULT_FEATURED_PROFILE_PREVIEWS[index]);
  });
  const [featuredSearch, setFeaturedSearch] = useState('');
  const [featuredOverrides, setFeaturedOverrides] = useState<Record<string, boolean>>({});
  const [updatingFeaturedId, setUpdatingFeaturedId] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Sync with prop changes if settings update from outside
  React.useEffect(() => {
    setFormData({ ...settings });
    const saved = settings.featuredProfiles || [];
    setFeaturedProfilesData(
      Array.from({ length: 3 }, (_, index) => saved[index] || DEFAULT_FEATURED_PROFILE_PREVIEWS[index]),
    );
  }, [settings]);

  const isProfileFeatured = (profile: MatrimonialProfile) =>
    featuredOverrides[profile.id] ?? profile.isFeatured;
  const eligibleFeaturedProfiles = React.useMemo(
    () => allProfiles
      .filter((profile) =>
        profile.registrationStatus === 'completed' &&
        profile.status === 'active' &&
        profile.photoPrivacy === 'Public' &&
        !profile.isPreview &&
        Boolean(profile.id && profile.profileId),
      )
      .sort((a, b) => {
        const selectedDifference = Number(isProfileFeatured(b)) - Number(isProfileFeatured(a));
        return selectedDifference || (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      }),
    [allProfiles, featuredOverrides],
  );
  const matchingFeaturedProfiles = eligibleFeaturedProfiles
    .filter((profile) => {
      const query = featuredSearch.trim().toLocaleLowerCase();
      return !query || `${profile.name} ${profile.profileId} ${profile.profession} ${profile.presentCity}`
        .toLocaleLowerCase().includes(query);
    })
    .slice(0, 60);

  const handleFeaturedPreviewChange = (
    previewIndex: number,
    field: keyof FeaturedProfilePreview,
    value: string | number,
  ) => {
    setFeaturedProfilesData((previous) =>
      previous.map((profile, index) =>
        index === previewIndex ? { ...profile, [field]: value } : profile,
      ),
    );
    setIsSaved(false);
  };

  // Image upload helper
  const handleImageFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    onUrlReady: (imageUrl: string) => void,
    shape: 'square' | 'portrait' = 'square'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!canManageSiteSettings) {
      showToast('Superadmin access required', 'Only a superadmin can change site management content.', 'error');
      return;
    }

    if (!file.type.startsWith('image/')) {
      showToast('Invalid Image', 'Please select a JPG, PNG, WEBP, or GIF image.', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image Too Large', 'Please select an image under 4MB for fast loading.', 'error');
      return;
    }

    void (async () => {
      setUploadingImage(true);
      try {
        const preparedFile = await prepareImage(file, shape);
        const upload = await requestUploadUrl({
          name: preparedFile.name,
          size: preparedFile.size,
          contentType: preparedFile.type,
          visibility: 'public',
        });
        const uploadResponse = await fetch(upload.uploadURL, {
          method: 'PUT',
          headers: { 'Content-Type': preparedFile.type },
          body: preparedFile,
        });
        if (!uploadResponse.ok) {
          throw new Error(`Image upload failed with status ${uploadResponse.status}.`);
        }

        onUrlReady(`/api/storage/public-preview-objects${upload.objectPath}`);
        showToast('Image Uploaded', 'Image uploaded successfully. Click Save to apply.', 'success');
      } catch (error) {
        showToast(
          'Image Upload Failed',
          error instanceof Error ? error.message : 'Please try again.',
          'error'
        );
      } finally {
        setUploadingImage(false);
      }
    })();
  };

  const handleToggleFeaturedProfile = async (profile: MatrimonialProfile) => {
    if (!canManageSiteSettings || !onUpdateProfile || updatingFeaturedId) return;
    const nextFeatured = !isProfileFeatured(profile);
    const selectedCount = eligibleFeaturedProfiles.filter(isProfileFeatured).length;
    if (nextFeatured && selectedCount >= 3) {
      showToast('Selection limit reached', 'Choose up to 3 real profiles for the homepage.', 'info');
      return;
    }

    setUpdatingFeaturedId(profile.id);
    try {
      await onUpdateProfile({ ...profile, isFeatured: nextFeatured });
      setFeaturedOverrides((previous) => ({ ...previous, [profile.id]: nextFeatured }));
      showToast(
        nextFeatured ? 'Featured profile selected' : 'Featured profile removed',
        `${profile.name} ${nextFeatured ? 'will appear' : 'will no longer appear'} in the homepage collection.`,
        'success',
      );
    } catch (error) {
      showToast('Featured selection could not be saved', error instanceof Error ? error.message : 'Please try again.', 'error');
    } finally {
      setUpdatingFeaturedId(null);
    }
  };

  // Handle Country Card edit
  const handleCountryCardChange = (
    cardIdx: number,
    field: keyof CountryCardSetting,
    value: any
  ) => {
    const currentCards = formData.countryCards ? [...formData.countryCards] : [];
    if (currentCards[cardIdx]) {
      currentCards[cardIdx] = { ...currentCards[cardIdx], [field]: value };
      setFormData({ ...formData, countryCards: currentCards });
      setIsSaved(false);
    }
  };

  // Handle save
  const handleSaveAll = async () => {
    if (!canManageSiteSettings || isSaving) return;
    setIsSaving(true);
    let saved: void | boolean;
    try {
      saved = await onUpdateSettings({
        ...formData,
        featuredProfiles: featuredProfilesData.slice(0, 3),
        // Keep the stored selection when the candidate list has not been loaded.
        ...(allProfiles.length ? {
          featuredProfileIds: eligibleFeaturedProfiles
            .filter(isProfileFeatured)
            .slice(0, 3)
            .map((profile) => profile.id),
        } : {}),
      });
    } finally {
      setIsSaving(false);
    }
    // The app shows the real result; only a confirmed save turns the button green.
    if (saved === false) return;
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="space-y-4 animate-in fade-in">
      {/* Main CMS Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* ========================================================= */}
        {/* SUB-TAB 1: HERO HEADLINE & 3 MOBILE FRAMES               */}
        {/* ========================================================= */}
        {activeSubTab === 'hero_frames' && (
          <div className="p-6 space-y-6 animate-in fade-in">
            {/* Headline and High-contrast highlight */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Web Homepage Title (ওয়েব ভার্সনের বাম পাশের শিরোনাম)
                </label>
                <textarea
                  rows={2}
                  value={`${formData.heroHeadline || ''}\n${formData.heroHighlight || ''}`}
                  onChange={(e) => {
                    const [headline = '', ...highlightLines] = e.target.value.split('\n');
                    setFormData({
                      ...formData,
                      heroHeadline: headline,
                      heroHighlight: highlightLines.join(' '),
                    });
                    setIsSaved(false);
                  }}
                  placeholder={'Where Dignified Hearts & Families\nUnite For A Lifetime'}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
                <p className="mt-1 text-[10px] text-slate-500">
                  প্রথম লাইনের পর Enter চাপুন; দ্বিতীয় লাইনটি highlight হিসেবে দেখাবে।
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Main Headline (হোম ব্যানার প্রধান শিরোনাম)
                </label>
                <input
                  type="text"
                  value={formData.heroHeadline || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, heroHeadline: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Where Dignified Hearts & Families"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Colored Highlight Text (রঙিন হাইলাইট টেক্সট)
                </label>
                <input
                  type="text"
                  value={formData.heroHighlight || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, heroHighlight: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Unite For A Lifetime"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none font-semibold text-[#D91B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Candidates Count Metric (প্রার্থী পরিসংখ্যান)
                </label>
                <input
                  type="text"
                  value={formData.statProfilesCount || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, statProfilesCount: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="25,000+ Verified Candidates"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Weddings Count Metric (সফল বিবাহ পরিসংখ্যান)
                </label>
                <input
                  type="text"
                  value={formData.statWeddingsCount || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, statWeddingsCount: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="4,850+ Weddings"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>
            </div>

            {/* 3 Mobile Frames Editor */}
            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#D91B2B]" />
                    <span>3 Mobile Frames on Right Side (ডান পাশের ৩টি মোবাইল ফ্রেম)</span>
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                 {/* 1. Left Frame */}
                <div className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase tracking-wide">
                      1. Left Frame (বাম ফ্রেম)
                    </span>
                     <span className="text-[10px] text-slate-400 font-medium">1:1 Square</span>
                  </div>

                  {/* Visual Preview */}
                   <div className="relative aspect-square w-full max-w-[170px] mx-auto rounded-xl overflow-hidden shadow-lg border-2 border-white/90 bg-slate-200">
                    <img loading="lazy" decoding="async"
                      src={formData.heroLeftPhone?.imageUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80'}
                      alt="Left Phone Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                      <p className="text-xs font-bold leading-tight">{formData.heroLeftPhone?.nameAge || 'Tariqur Rahman, 29'}</p>
                      <p className="text-[10px] text-slate-300 truncate mt-0.5">{formData.heroLeftPhone?.professionCity || 'Sr. Architect • London, UK'}</p>
                    </div>
                  </div>

                  {/* Direct image upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Direct Photo Upload
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer shadow-2xs">
                      <Upload className="w-3 h-3 text-[#D91B2B]" />
                      <span>Upload Photo File</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (url) => {
                            setFormData({
                              ...formData,
                              heroLeftPhone: {
                                ...formData.heroLeftPhone!,
                                imageUrl: url,
                              },
                            });
                            setIsSaved(false);
                           }, 'square')
                        }
                      />
                    </label>
                  </div>

                  {/* Name & Age */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Name & Age Text (নাম ও বয়স)
                    </label>
                    <input
                      type="text"
                      value={formData.heroLeftPhone?.nameAge || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          heroLeftPhone: {
                            ...formData.heroLeftPhone!,
                            nameAge: e.target.value,
                          },
                        });
                        setIsSaved(false);
                      }}
                      placeholder="Tariqur Rahman, 29"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                    />
                  </div>

                  {/* Profession & City */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Profession & City Text (পেশা ও স্থান)
                    </label>
                    <input
                      type="text"
                      value={formData.heroLeftPhone?.professionCity || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          heroLeftPhone: {
                            ...formData.heroLeftPhone!,
                            professionCity: e.target.value,
                          },
                        });
                        setIsSaved(false);
                      }}
                      placeholder="Sr. Architect • London, UK"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                    />
                  </div>
                </div>

                 {/* 2. Center Frame (Prominent) */}
                <div className="bg-rose-50/40 rounded-2xl p-4 border border-rose-200 space-y-3.5 ring-1 ring-rose-300/40">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#D91B2B] text-white text-[10px] font-bold uppercase tracking-wide">
                      2. Center Frame (মাঝের মূল ফ্রেম)
                    </span>
                    <span className="text-[10px] text-rose-600 font-bold">Featured Main</span>
                  </div>

                  {/* Visual Preview */}
                   <div className="relative aspect-square w-full max-w-[170px] mx-auto rounded-xl overflow-hidden shadow-xl border-2 border-rose-300 bg-slate-200">
                    <img loading="lazy" decoding="async"
                      src={formData.heroCenterPhone?.imageUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80'}
                      alt="Center Phone Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                      <p className="text-xs font-bold leading-tight">{formData.heroCenterPhone?.nameAge || 'Dr. Anika Tabassum, 26'}</p>
                      <p className="text-[10px] text-slate-300 truncate mt-0.5">{formData.heroCenterPhone?.professionCity || 'Doctor (MBBS) • Dhaka, Bangladesh'}</p>
                    </div>
                  </div>

                  {/* Direct image upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Direct Photo Upload
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer shadow-2xs">
                      <Upload className="w-3 h-3 text-[#D91B2B]" />
                      <span>Upload Photo File</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (url) => {
                            setFormData({
                              ...formData,
                              heroCenterPhone: {
                                ...formData.heroCenterPhone!,
                                imageUrl: url,
                              },
                            });
                            setIsSaved(false);
                            }, 'square')
                        }
                      />
                    </label>
                  </div>

                  {/* Name & Age */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Name & Age Text (নাম ও বয়স)
                    </label>
                    <input
                      type="text"
                      value={formData.heroCenterPhone?.nameAge || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          heroCenterPhone: {
                            ...formData.heroCenterPhone!,
                            nameAge: e.target.value,
                          },
                        });
                        setIsSaved(false);
                      }}
                      placeholder="Dr. Anika Tabassum, 26"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                    />
                  </div>

                  {/* Profession & City */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Profession & City Text (পেশা ও স্থান)
                    </label>
                    <input
                      type="text"
                      value={formData.heroCenterPhone?.professionCity || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          heroCenterPhone: {
                            ...formData.heroCenterPhone!,
                            professionCity: e.target.value,
                          },
                        });
                        setIsSaved(false);
                      }}
                      placeholder="Doctor (MBBS) • Dhaka, Bangladesh"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                    />
                  </div>
                </div>

                 {/* 3. Right Frame */}
                <div className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase tracking-wide">
                      3. Right Frame (ডান ফ্রেম)
                    </span>
                     <span className="text-[10px] text-slate-400 font-medium">1:1 Square</span>
                  </div>

                  {/* Visual Preview */}
                   <div className="relative aspect-square w-full max-w-[170px] mx-auto rounded-xl overflow-hidden shadow-lg border-2 border-white/90 bg-slate-200">
                    <img loading="lazy" decoding="async"
                      src={formData.heroRightPhone?.imageUrl || 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80'}
                      alt="Right Phone Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                      <p className="text-xs font-bold leading-tight">{formData.heroRightPhone?.nameAge || 'Nusrat Jahan, 24'}</p>
                      <p className="text-[10px] text-slate-300 truncate mt-0.5">{formData.heroRightPhone?.professionCity || 'Lecturer in English • Chittagong'}</p>
                    </div>
                  </div>

                  {/* Direct image upload */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Direct Photo Upload
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer shadow-2xs">
                      <Upload className="w-3 h-3 text-[#D91B2B]" />
                      <span>Upload Photo File</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (url) => {
                            setFormData({
                              ...formData,
                              heroRightPhone: {
                                ...formData.heroRightPhone!,
                                imageUrl: url,
                              },
                            });
                            setIsSaved(false);
                            }, 'square')
                        }
                      />
                    </label>
                  </div>

                  {/* Name & Age */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Name & Age Text (নাম ও বয়স)
                    </label>
                    <input
                      type="text"
                      value={formData.heroRightPhone?.nameAge || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          heroRightPhone: {
                            ...formData.heroRightPhone!,
                            nameAge: e.target.value,
                          },
                        });
                        setIsSaved(false);
                      }}
                      placeholder="Nusrat Jahan, 24"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                    />
                  </div>

                  {/* Profession & City */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Profession & City Text (পেশা ও স্থান)
                    </label>
                    <input
                      type="text"
                      value={formData.heroRightPhone?.professionCity || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          heroRightPhone: {
                            ...formData.heroRightPhone!,
                            professionCity: e.target.value,
                          },
                        });
                        setIsSaved(false);
                      }}
                      placeholder="Lecturer in English • Chittagong"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 2: REAL HOMEPAGE FEATURED PROFILES                */}
        {/* ========================================================= */}
        {activeSubTab === 'featured_profiles' && (
          <div className="p-6 space-y-5 animate-in fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Section Title (ফিচার্ড প্রোফাইল সেকশন শিরোনাম)
                </label>
                <input
                  type="text"
                  value={formData.featuredSectionTitle || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, featuredSectionTitle: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Featured Profiles"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Section Subtitle (সেকশন সাবটাইটেল)
                </label>
                <input
                  type="text"
                  value={formData.featuredSectionSubtitle || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, featuredSectionSubtitle: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Handpicked and verified biodatas ready for meaningful matrimonial connections."
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <p className="mb-2 text-xs font-bold text-slate-800">Homepage card source</p>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {([
                  ['demo', 'Demo preview cards'],
                  ['real', 'Real member profiles'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={!canManageSiteSettings}
                    onClick={() => {
                      setFormData({ ...formData, featuredDisplayMode: mode });
                      setIsSaved(false);
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      (formData.featuredDisplayMode ?? 'demo') === mode
                        ? 'bg-[#1f2687] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Demo mode shows the three editable examples. Real mode shows only the selected member profiles.
              </p>
            </div>

            {(formData.featuredDisplayMode ?? 'demo') === 'real' && (
            <div className="border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#D91B2B]" />
                    Choose real member profiles
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Select up to 3 completed profiles with public photos. Real profiles appear first; demo cards fill remaining homepage slots.
                  </p>
                </div>
                <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-[#D91B2B]">
                  {eligibleFeaturedProfiles.filter(isProfileFeatured).length} / 3 selected
                </span>
              </div>

              <input
                type="search"
                value={featuredSearch}
                onChange={(e) => setFeaturedSearch(e.target.value)}
                placeholder="Search by name, profile ID, profession, or city"
                className="mt-4 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#D91B2B] focus:outline-none focus:ring-2 focus:ring-rose-100"
                aria-label="Search eligible profiles"
              />

              {!canManageSiteSettings ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  Only a superadmin can change homepage featured profiles.
                </p>
              ) : !onUpdateProfile ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  Profile updates are unavailable. Refresh the admin console and try again.
                </p>
              ) : matchingFeaturedProfiles.length === 0 ? (
                <p className="mt-4 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                  No completed profiles with public photos match this search.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                  {matchingFeaturedProfiles.map((profile) => {
                    const selected = isProfileFeatured(profile);
                    const atSelectionLimit = !selected && eligibleFeaturedProfiles.filter(isProfileFeatured).length >= 3;
                    return (
                      <label
                        key={profile.id}
                        className={`flex items-center gap-3 p-3 transition-colors ${
                          selected ? 'bg-rose-50/70' : 'bg-white hover:bg-slate-50'
                        } ${atSelectionLimit ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={!canManageSiteSettings || updatingFeaturedId !== null || atSelectionLimit}
                          onChange={() => void handleToggleFeaturedProfile(profile)}
                          className="h-4 w-4 accent-[#D91B2B]"
                        />
                        <img
                          src={profile.avatar}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 object-cover"
                          loading="lazy"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-900">{profile.name}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {profile.profileId} · {[profile.profession, profile.presentCity, profile.presentCountry].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        {updatingFeaturedId === profile.id && (
                          <span className="text-xs font-medium text-slate-500" role="status">Saving…</span>
                        )}
                        {selected && <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Selected" />}
                      </label>
                    );
                  })}
                </div>
              )}
              {eligibleFeaturedProfiles.length > matchingFeaturedProfiles.length && (
                <p className="mt-2 text-right text-[11px] text-slate-500">
                  Showing {matchingFeaturedProfiles.length} matches. Refine search to find another profile.
                </p>
              )}
            </div>
            )}

            {(formData.featuredDisplayMode ?? 'demo') === 'demo' && (
            <div className="border-t border-slate-200 pt-5">
              <div className="mb-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ImageIcon className="h-4 w-4 text-[#D91B2B]" />
                  Homepage demo preview cards
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  These three editable example cards appear on the homepage when Demo preview cards is selected.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                {featuredProfilesData.map((preview, index) => (
                  <div key={preview.id || index} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#1f2687] px-2.5 py-1 text-[10px] font-bold text-white">
                        Demo slot {index + 1}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">Preview only</span>
                    </div>
                    <div className="relative mx-auto aspect-square w-32 overflow-hidden rounded-xl bg-slate-200">
                      <img src={preview.avatar} alt="" className="h-full w-full object-cover" loading="lazy" />
                    </div>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Demo photo (square)
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={!canManageSiteSettings || uploadingImage}
                        onChange={(event) => handleImageFileUpload(event, (url) => {
                          handleFeaturedPreviewChange(index, 'avatar', url);
                        }, 'square')}
                        className="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                      />
                    </label>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Name
                      <input
                        type="text"
                        value={preview.name}
                        disabled={!canManageSiteSettings}
                        onChange={(event) => handleFeaturedPreviewChange(index, 'name', event.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Age
                        <input
                          type="number"
                          min={18}
                          max={99}
                          value={preview.age}
                          disabled={!canManageSiteSettings}
                          onChange={(event) => handleFeaturedPreviewChange(index, 'age', Number(event.target.value) || 25)}
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                        />
                      </label>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Gender
                        <SearchableSelect
                          value={preview.gender}
                          onChange={(value) => handleFeaturedPreviewChange(index, 'gender', value)}
                          disabled={!canManageSiteSettings}
                          options={[
                            { value: 'Female', label: 'Bride' },
                            { value: 'Male', label: 'Groom' },
                          ]}
                          placeholder="Select gender"
                          searchPlaceholder="Search gender…"
                          aria-label="Featured profile gender"
                          className="mt-1 w-full"
                          inputClassName="!rounded-lg !py-2 !text-xs"
                        />
                      </label>
                    </div>
                    {([
                      ['profession', 'Profession'],
                      ['education', 'Education'],
                      ['city', 'City'],
                      ['country', 'Country'],
                    ] as const).map(([field, label]) => (
                      <label key={field} className="block text-[11px] font-semibold text-slate-700">
                        {label}
                        <input
                          type="text"
                          value={preview[field]}
                          disabled={!canManageSiteSettings}
                          onChange={(event) => handleFeaturedPreviewChange(index, field, event.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                        />
                      </label>
                    ))}
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Short bio
                      <textarea
                        rows={3}
                        value={preview.bio}
                        disabled={!canManageSiteSettings}
                        onChange={(event) => handleFeaturedPreviewChange(index, 'bio', event.target.value)}
                        className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 4: FIND MATCHES BY COUNTRY & EXPAT COMMUNITY      */}
        {/* ========================================================= */}
        {activeSubTab === 'country_cards' && (
          <div className="p-6 space-y-6 animate-in fade-in">
            {/* Section Header */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Section Title (দেশ ও প্রবাসী সেকশন শিরোনাম)
                </label>
                <input
                  type="text"
                  value={formData.countrySectionTitle || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, countrySectionTitle: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Find Matches by Country & Expat Community"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Section Subtitle (সেকশন সাবটাইটেল)
                </label>
                <input
                  type="text"
                  value={formData.countrySectionSubtitle || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, countrySectionSubtitle: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Connect with eligible Bengali candidates residing locally across Bangladesh or settled in key global diaspora hubs worldwide."
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>
            </div>

            {/* 4 Country Cards Editor */}
            <div className="pt-3 border-t border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#D91B2B]" />
                <span>4 Country Cards (৪টি দেশের কার্ড)</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(formData.countryCards || []).map((card, idx) => (
                  <div
                    key={card.id || idx}
                    className="bg-slate-50/70 rounded-2xl p-3.5 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl">{card.flag}</span>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        Card #{idx + 1}
                      </span>
                    </div>

                    {/* Preview */}
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden shadow-md bg-slate-200 border border-slate-300">
                      <img loading="lazy" decoding="async"
                        src={card.image}
                        alt={card.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                      <div className="absolute top-2 inset-x-2 flex items-center justify-between">
                        <span className="px-1.5 py-0.5 rounded-full bg-black/60 text-[9px] text-white font-bold">
                          {card.cityName}
                        </span>
                        <span className="text-sm">{card.flag}</span>
                      </div>
                      <div className="absolute bottom-2 inset-x-2 text-white">
                        <p className="text-[9px] text-amber-300 uppercase font-bold">{card.name}</p>
                        <p className="text-[10px] font-bold leading-tight truncate">{card.highlight}</p>
                      </div>
                    </div>

                    {/* Country Name */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Country Name
                      </label>
                      <input
                        type="text"
                        value={card.name}
                        onChange={(e) => handleCountryCardChange(idx, 'name', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                      />
                    </div>

                    {/* Flag Emoji */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Flag (ইমোজি)
                      </label>
                      <input
                        type="text"
                        value={card.flag}
                        onChange={(e) => handleCountryCardChange(idx, 'flag', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                      />
                    </div>

                    {/* City Name */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        City Name (শহর)
                      </label>
                      <input
                        type="text"
                        value={card.cityName}
                        onChange={(e) => handleCountryCardChange(idx, 'cityName', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                      />
                    </div>

                    {/* Highlight */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Highlight Tag (কমিউনিটি হাইলাইট)
                      </label>
                      <input
                        type="text"
                        value={card.highlight}
                        onChange={(e) => handleCountryCardChange(idx, 'highlight', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                      />
                    </div>

                    {/* Candidate Count */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Active Candidate Count
                      </label>
                      <input
                        type="text"
                        value={card.candidateCount}
                        onChange={(e) => handleCountryCardChange(idx, 'candidateCount', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D91B2B]"
                      />
                    </div>

                    {/* Direct image upload */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Direct City Photo Upload
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-50 text-[10px] font-semibold text-slate-700 cursor-pointer shadow-2xs">
                        <Upload className="w-3 h-3 text-[#D91B2B]" />
                        <span>Upload City Photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleImageFileUpload(e, (url) => {
                              handleCountryCardChange(idx, 'image', url);
                            }, 'square')
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 5: CALL BACK SECTION & HELPLINE DESK              */}
        {/* ========================================================= */}
        {activeSubTab === 'callback_desk' && (
          <div className="p-6 space-y-6 animate-in fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Callback Title */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Call Back Section Title (কল ব্যাক প্রধান শিরোনাম)
                </label>
                <input
                  type="text"
                  value={formData.callbackTitle || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, callbackTitle: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Need Confidential VIP Executive Consultation?"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none font-bold"
                />
              </div>

              {/* Callback Subtitle */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Call Back Subtitle / Description (কল ব্যাক বর্ণনা)
                </label>
                <textarea
                  rows={2}
                  value={formData.callbackSubtitle || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, callbackSubtitle: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="For distinguished business families, physicians, bureaucrats, and overseas expatriates requiring private matrimonial representation."
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none resize-none"
                />
              </div>

              {/* Designated Lead Counselor */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Lead Counselor Name (দায়িত্বপ্রাপ্ত প্রধান কাউন্সেলর)
                </label>
                <input
                  type="text"
                  value={formData.callbackCounselor || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, callbackCounselor: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="Our lead counselor Kabir"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* Callback Hotline */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Callback Direct Hotline (কল ব্যাক সরাসরি ফোন নম্বর)
                </label>
                <input
                  type="text"
                  value={formData.callbackPhone || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, callbackPhone: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="+880 1711-009988"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none font-bold text-[#D91B2B]"
                />
              </div>

              {/* Button Text */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Callback Button Text (বাটনের নাম)
                </label>
                <input
                  type="text"
                  value={formData.callbackButtonText || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, callbackButtonText: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="VIP Callback"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* Service Hours */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Authority Desk Operating Hours (হেল্পলাইন সময়সূচী)
                </label>
                <input
                  type="text"
                  value={formData.authorityDeskHours || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, authorityDeskHours: e.target.value });
                    setIsSaved(false);
                  }}
                  placeholder="সকাল ১০:০০ - রাত ১০:০০"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* Official Helpline 1 */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Official Helpline 1 (মূল হেল্পলাইন নম্বর)
                </label>
                <input
                  type="text"
                  value={formData.helplinePhone1 || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, helplinePhone1: e.target.value });
                    setIsSaved(false);
                  }}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* Official Helpline 2 */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Official Helpline 2 (বিকল্প হেল্পলাইন)
                </label>
                <input
                  type="text"
                  value={formData.helplinePhone2 || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, helplinePhone2: e.target.value });
                    setIsSaved(false);
                  }}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* WhatsApp Support */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Official WhatsApp Number (হোয়াটসঅ্যাপ নম্বর)
                </label>
                <input
                  type="text"
                  value={formData.whatsappNumber || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, whatsappNumber: e.target.value });
                    setIsSaved(false);
                  }}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* Support Email */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Official Support Email (ইমেইল ঠিকানা)
                </label>
                <input
                  type="text"
                  value={formData.supportEmail || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, supportEmail: e.target.value });
                    setIsSaved(false);
                  }}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>

              {/* Office Address */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Head Office Address (হেড অফিস ঠিকানা)
                </label>
                <input
                  type="text"
                  value={formData.officeAddress || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, officeAddress: e.target.value });
                    setIsSaved(false);
                  }}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#D91B2B] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'registration_options' && (
          <RegistrationOptionsManager />
        )}

        {/* Bottom Save Bar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Changes in this panel immediately update the website without redeployment.</span>
          </div>

          {canManageSiteSettings && (
            <button
              onClick={() => void handleSaveAll()}
              disabled={uploadingImage || isSaving}
              className={`px-6 py-2.5 rounded-xl text-white text-xs font-bold shadow-md flex items-center gap-2 transition-all cursor-pointer ${
                uploadingImage
                  ? 'bg-slate-400 cursor-not-allowed'
                  : isSaved
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#D91B2B] hover:bg-[#b91422]'
              }`}
            >
              {uploadingImage ? (
                <>
                  <Upload className="w-4 h-4 animate-pulse" />
                  <span>Uploading Image...</span>
                </>
              ) : isSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Saved & Live!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving…' : 'Save All Site Changes'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
