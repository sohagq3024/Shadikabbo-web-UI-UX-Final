import React, { useState, useRef, useEffect } from 'react';
import { calendarDate, adultAgeFromBirthDate } from '../../utils/calendarDate';
import { useLocalAuth, useUser } from '../../auth/LocalAuthContext';
import { saveRegistrationDraft, completeRegistration, getMyProfile, updateProfile, getGetMeQueryKey, getGetMyProfileQueryKey, type Profile } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { BrandLogo } from '../common/BrandLogo';
import { MatrimonialProfile, UserAccount, FamilyMember } from '../../types';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Upload,
  UploadCloud,
  User,
  Briefcase,
  Users,
  Plus,
  Trash2,
  Heart,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Camera,
  X,
  MapPin,
  Home,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { useToast } from '../common/Toast';
import {
  FEATURED_COUNTRIES,
  ALL_WORLD_COUNTRIES,
  getCitiesForCountry,
} from '../../data/locationData';
import { PROFESSION_GROUPS } from '../../data/professionData';
import { ProfileCompletionIndicator } from '../admin/ProfileCompletionIndicator';
import { getProfileCompletion } from '../../utils/profileCompletion';
import { toMatrimonialProfile } from '../../apiAdapter';
import { formatImageSize, optimizeProfilePhoto, uploadPreparedProfilePhoto } from '../../utils/profilePhotoUpload';

import {
  findCallingCountry,
  EducationOptionGroup,
  EDUCATION_QUALIFICATION_GROUPS,
  RegistrationOptionCategories,
} from '../../data/registrationOptions';
import { resolveCategories } from '../../utils/registrationCategories';
import { BANGLADESH_DIVISIONS } from '../../utils/paymentBilling';
import { SearchableSelect, SearchableSelectOption } from '../common/SearchableSelect';
import {
  getRegistrationErrors,
  MIN_PASSWORD_LENGTH,
  REGISTRATION_STEP_FIELDS,
  type RegistrationField,
  type RegistrationStep,
} from './registrationValidation';

interface RegistrationFlowProps {
  onCancel: () => void;
  onComplete: (newUser: UserAccount, newProfile: MatrimonialProfile) => void;
  onAlreadyCompleted: (profile: MatrimonialProfile) => void;
  optionCategories?: Partial<RegistrationOptionCategories>;
}

const CREATED_FOR_OPTIONS = ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Friend', 'Relative'];
const JOB_TYPE_OPTIONS = [
  'Private',
  'Multinational',
  'Government',
  'Doctor',
  'Engineer',
  'Business',
  'Freelance',
  'Other',
];
const MARITAL_STATUS_OPTIONS = ['Never Married', 'Divorced', 'Widowed', 'Separated'];
const HEIGHT_OPTIONS = Array.from({ length: 20 }, (_, index) => {
  const totalInches = 58 + index;
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  const centimeters = Math.round(totalInches * 2.54);
  return `${feet}' ${inches}" (${centimeters} cm)`;
});
const FAMILY_VALUE_OPTIONS = ['Traditional', 'Moderate', 'Liberal', 'Religious'];
const ECONOMIC_STATUS_OPTIONS = ['Middle Class', 'Upper Middle Class', 'Affluent', 'High Net Worth'];
const TOTAL_REGISTRATION_STEPS = 5;

const STEP_VISUALS: Record<
  number,
  {
    image: string;
    imageAlt: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    panelHeading: string;
    panelSub: string;
  }
> = {
  1: {
    image: '/assets/aistudio/Gemini_Generated_Image_7602232a2f99caa8__1__168a6d52.jpeg',
    imageAlt: 'Bangladeshi couple smiling together in traditional and formal attire',
    eyebrow: 'CREATE ACCOUNT',
    title: 'Join ShadiKabbo',
    subtitle: 'Begin your private matchmaking journey in under a minute.',
    panelHeading: 'Trusted Beginnings,\nBuilt for Families.',
    panelSub: 'Private, verified matchmaking for Bangladeshi families worldwide.',
  },
  2: {
    image: '/assets/aistudio/Gemini_Generated_Image_7602232a2f99caa8__1__168a6d52.jpeg',
    imageAlt: 'Bangladeshi couple smiling together in traditional and formal attire',
    eyebrow: 'STEP 2 OF 5 · PROFILE',
    title: 'Candidate Details',
    subtitle: 'Tell us who this biodata is for and add the candidate’s core identity.',
    panelHeading: 'Every Profile,\nThoughtfully Curated.',
    panelSub: 'Reviewed by our matchmaking team for genuine, family-first connections.',
  },
  3: {
    image: '/assets/aistudio/Gemini_Generated_Image_7602232a2f99caa8__1__168a6d52.jpeg',
    imageAlt: 'Bangladeshi couple smiling together in traditional and formal attire',
    eyebrow: 'STEP 3 OF 5 · CAREER',
    title: 'Career & Residence',
    subtitle: 'Share education, occupation, height, and current living details.',
    panelHeading: 'Education, Career &\nA Shared Future.',
    panelSub: 'Connecting accomplished professionals at home and across the globe.',
  },
  4: {
    image: '/assets/aistudio/Gemini_Generated_Image_7602232a2f99caa8__1__168a6d52.jpeg',
    imageAlt: 'Bangladeshi couple smiling together in traditional and formal attire',
    eyebrow: 'STEP 4 OF 5 · FAMILY',
    title: 'Family Heritage',
    subtitle: 'Parent details, siblings, and values that matter to your household.',
    panelHeading: 'Families Built on\nShared Values.',
    panelSub: 'Bringing two respected families together with dignity and care.',
  },
  5: {
    image: '/assets/aistudio/Gemini_Generated_Image_7602232a2f99caa8__1__168a6d52.jpeg',
    imageAlt: 'Bangladeshi couple smiling together in traditional and formal attire',
    eyebrow: 'STEP 5 OF 5 · PREFERENCES',
    title: 'Photo & Preferences',
    subtitle: 'Upload a photograph, choose privacy, and describe your ideal match.',
    panelHeading: 'Your Privacy,\nAlways Protected.',
    panelSub: 'Contact details and photos stay private until you choose to share.',
  },
};

const flattenGroups = (groups: EducationOptionGroup[]): SearchableSelectOption[] =>
  groups.flatMap((group) =>
    group.options.map((option) => ({ value: option, label: option, group: group.group })),
  );
const stringOptions = (values: string[]): SearchableSelectOption[] =>
  values.map((value) => ({ value, label: value }));

const friendlyAuthError = (error: unknown, fallback: string): string => {
  return error instanceof Error && error.message.length < 250 ? error.message : fallback;
};

export const RegistrationFlow: React.FC<RegistrationFlowProps> = ({
  onCancel,
  onComplete,
  onAlreadyCompleted,
  optionCategories: providedOptionCategories,
}) => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const savedDraftRef = useRef<Profile | null>(null);
  const uploadedPhotoRef = useRef<File | null>(null);
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  const [draftLoadError, setDraftLoadError] = useState('');
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isCustomEducation, setIsCustomEducation] = useState(false);
  const [isCustomProfession, setIsCustomProfession] = useState(false);
  const [isCustomPresentCity, setIsCustomPresentCity] = useState(false);
  const [isCustomPermanentCity, setIsCustomPermanentCity] = useState(false);
  const [sameAsPresentAddress, setSameAsPresentAddress] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);
  const photoPreparationRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isLoaded: isUserLoaded, user } = useUser();
  const { register } = useLocalAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const categories = resolveCategories(providedOptionCategories);
  const countryOptions = categories.countries.map((country) => ({
    value: country,
    label: country,
    group: FEATURED_COUNTRIES.includes(country) ? 'Popular Countries' : 'All Countries A–Z',
  }));

  // Form states matching user specs - No default pre-selected values so user must choose
  const [formData, setFormData] = useState({
    // Step 1: Account access
    candidateName: '',
    countryCode: '+880',
    contactNumber: '',
    password: '',

    // Step 2: Candidate details
    createdFor: '' as MatrimonialProfile['createdFor'],
    gender: '' as 'Male' | 'Female' | '',
    dateOfBirth: '',
    email: '',

    // Step 3: Personal & Career
    education: '',
    highestDegree: '',
    institution: '',
    profession: '',
    jobTitle: '',
    jobType: '' as MatrimonialProfile['jobType'],
    monthlyIncome: '',
    maritalStatus: '' as MatrimonialProfile['maritalStatus'],
    height: '',
    presentCountry: '',
    presentCity: '',
    presentAddress: '',
    billingState: '',
    billingPostcode: '',
    permanentCountry: '',
    permanentDistrict: '',
    permanentAddress: '',

    // Step 4: Family
    fatherName: '',
    fatherProfession: '',
    motherName: '',
    motherProfession: '',
    familyMembers: [] as FamilyMember[],
    brotherCount: 0,
    brotherDetails: '',
    sisterCount: 0,
    sisterDetails: '',
    familyValues: '' as MatrimonialProfile['familyValues'],
    economicStatus: '' as MatrimonialProfile['economicStatus'],
    familyNotes: '',

    // Step 5: Preferences & Media
    partnerNotes: '',
    avatar: '',
    photoPrivacy: 'Public' as MatrimonialProfile['photoPrivacy'],
  });
  const selectedCallingCountry = findCallingCountry(categories.countryCallingCodes, formData.countryCode);

  const completion = getProfileCompletion({ ...formData, sameAsPresentAddress } as Record<string, unknown>);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [attemptedSteps, setAttemptedSteps] = useState<Record<number, boolean>>({});
  const [photoWarning, setPhotoWarning] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const validationErrors = getRegistrationErrors(formData, sameAsPresentAddress, new Date(), !user);
  const markTouched = (field: string) => {
    setTouchedFields((previous) => ({ ...previous, [field === 'avatar' ? 'photoUpload' : field]: true }));
  };
  const visibleError = (field: RegistrationField) =>
    touchedFields[field] || attemptedSteps[currentStep] ? validationErrors[field] : undefined;
  const fieldWarning = (field: RegistrationField) => {
    const message = field === 'photoUpload' ? photoWarning || visibleError(field) : visibleError(field);
    return message ? (
      <p id={`registration-error-${field}`} role="alert" className="mt-1.5 text-[11px] font-medium leading-relaxed text-red-600">
        {message}
      </p>
    ) : null;
  };
  const fieldAccessibility = (field: RegistrationField) => ({
    'aria-invalid': Boolean(visibleError(field)),
    'aria-describedby': visibleError(field) ? `registration-error-${field}` : undefined,
  });

  const updateField = (field: string, value: any) => {
    if (field === 'avatar' && !value) {
      setPhotoFile(null);
      uploadedPhotoRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    markTouched(field);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const processPhotoFile = async (file: File) => {
    if (photoPreparationRef.current) return;
    markTouched('photoUpload');
    if (!file.type.startsWith('image/')) {
      setPhotoWarning('Please upload an image file (JPG, PNG, WEBP).');
      showToast('Invalid File Type', 'Please upload an image file (JPG, PNG, WEBP).', 'error');
      return;
    }
    photoPreparationRef.current = true;
    setIsPreparingPhoto(true);
    setPhotoWarning('');
    try {
      const optimizedFile = await optimizeProfilePhoto(file);
      const preview = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string'
          ? resolve(reader.result)
          : reject(new Error('Could not prepare the photo preview.'));
        reader.onerror = () => reject(new Error('Could not prepare the photo preview.'));
        reader.readAsDataURL(optimizedFile);
      });
      setPhotoFile(optimizedFile);
      updateField('avatar', preview);
      const sizeSummary = optimizedFile.size < file.size
        ? `Reduced from ${formatImageSize(file.size)} to ${formatImageSize(optimizedFile.size)}.`
        : `Prepared as ${formatImageSize(optimizedFile.size)}.`;
      showToast(
        'Photo ready',
        `${sizeSummary} It will upload when you save or submit.`,
        'success',
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'This image could not be optimized.';
      setPhotoWarning(message);
      showToast('Photo could not be prepared', message, 'error');
    } finally {
      photoPreparationRef.current = false;
      setIsPreparingPhoto(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processPhotoFile(file);
    }
  };

  const handleDropPhoto = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processPhotoFile(file);
    }
  };

  const handleDragOverPhoto = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(true);
  };

  const handleDragLeavePhoto = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(false);
  };

  const addFamilyMember = () => {
    setFormData((prev) => ({
      ...prev,
      familyMembers: [
        ...(prev.familyMembers || []),
        {
          id: 'fm-' + Math.random().toString(36).substring(2, 9),
          name: '',
          relationship: '',
          profession: '',
        },
      ],
    }));
  };

  const updateFamilyMember = (index: number, field: keyof FamilyMember, value: string) => {
    setFormData((prev) => {
      const current = prev.familyMembers || [];
      const updated = [...current];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, familyMembers: updated };
    });
  };

  const removeFamilyMember = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      familyMembers: (prev.familyMembers || []).filter((_, i) => i !== index),
    }));
  };

  const handleToggleSameAddress = (checked: boolean) => {
    setSameAsPresentAddress(checked);
    if (checked) {
      setFormData((prev) => ({
        ...prev,
        permanentCountry: prev.presentCountry,
        permanentDistrict: prev.presentCity,
        permanentAddress: prev.presentAddress,
      }));
    }
  };

  const handlePresentCountryChange = (country: string) => {
    setIsCustomPresentCity(false);
    setFormData((prev) => ({
      ...prev,
      presentCountry: country,
      presentCity: '',
      ...(sameAsPresentAddress
        ? { permanentCountry: country, permanentDistrict: '' }
        : {}),
    }));
  };

  const handlePermanentCountryChange = (country: string) => {
    setIsCustomPermanentCity(false);
    setFormData((prev) => ({
      ...prev,
      permanentCountry: country,
      permanentDistrict: '',
    }));
  };

  const handleProfessionChange = (val: string) => {
    if (val === 'Other Profession (Specify below)') {
      setIsCustomProfession(true);
      updateField('profession', '');
    } else {
      setIsCustomProfession(false);
      updateField('profession', val);
      if (
        val.includes('BCS') ||
        val.includes('Government Officer') ||
        val.includes('Armed Forces') ||
        val.includes('Judicial')
      ) {
        updateField('jobType', 'Government');
      } else if (
        val.includes('Doctor') ||
        val.includes('Surgeon') ||
        val.includes('Physician')
      ) {
        updateField('jobType', 'Doctor');
      } else if (val.includes('Engineer') || val.includes('Architect')) {
        updateField('jobType', 'Engineer');
      } else if (
        val.includes('Business') ||
        val.includes('Entrepreneur') ||
        val.includes('Industrialist')
      ) {
        updateField('jobType', 'Business');
      } else if (val.includes('Freelancer') || val.includes('Remote')) {
        updateField('jobType', 'Freelance');
      } else if (val.includes('Corporate Executive') || val.includes('MNC')) {
        updateField('jobType', 'Multinational');
      } else if (val.includes('Bank')) {
        updateField('jobType', 'Private');
      }
    }
  };

  const showValidationError = (title: string, message: string, field: string) => {
    showToast(title, message, 'error');
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(
        `[data-registration-field="${field}"]`,
      );
      const focusTarget = target?.matches('input,button,[role="combobox"]')
        ? target
        : target?.querySelector<HTMLElement>('input,button,[role="combobox"]');
      focusTarget?.focus();
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
  };

  const validateStep = (step: number): boolean => {
    setAttemptedSteps((previous) => ({ ...previous, [step]: true }));
    const invalidField = REGISTRATION_STEP_FIELDS[step as RegistrationStep].find((field) => validationErrors[field]);
    if (invalidField) {
      showValidationError('Please check your details', validationErrors[invalidField]!, invalidField);
      return false;
    }
    return true;
  };

  const advanceStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, TOTAL_REGISTRATION_STEPS));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = async () => {
    if (!validateStep(currentStep) || isSubmitting || isLoadingDraft || draftLoadError) return;
    setIsSubmitting(true);
    try {
      if (!user) {
        if (!isUserLoaded) throw new Error('Sign-in is still loading. Please try again.');
        const country = findCallingCountry(categories.countryCallingCodes, formData.countryCode);
        if (!country) throw new Error('Please select a phone country.');
        const result = await register({
          name: formData.candidateName.trim(), email: formData.email.trim().toLowerCase(), password: formData.password,
          phone: `${country.dialCode} ${formData.contactNumber}`.trim(),
          countryCode: country.id, contactNumber: formData.contactNumber,
        });
        savedDraftRef.current = result.profile || await getMyProfile();
      }
      await saveDraft();
      setFormData((previous) => ({ ...previous, password: '' }));
      advanceStep();
    } catch (error) {
      showToast('Could not save your progress', friendlyAuthError(error, 'Please try again.'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveDraft = async () => {
    if (photoPreparationRef.current) throw new Error('Please wait while the photo is optimized.');
    const selectedCountry = findCallingCountry(categories.countryCallingCodes, formData.countryCode);
    if (!selectedCountry) throw new Error('Please select a valid phone country calling code.');
    const storedPayload = savedDraftRef.current?.payload || {};
    const avatar = formData.avatar && typeof storedPayload.avatar === 'string' ? storedPayload.avatar : '';
    const objectPath = formData.avatar && typeof storedPayload.avatarObjectPath === 'string' ? storedPayload.avatarObjectPath : '';

    const profilePayload = {
      createdFor: formData.createdFor,
      education: formData.education,
      countryCode: formData.countryCode,
      contactNumber: formData.contactNumber,
      sameAsPresentAddress,
      height: formData.height,
      highestDegree: formData.highestDegree,
      institution: formData.institution,
      jobTitle: formData.jobTitle,
      jobType: formData.jobType,
      monthlyIncome: formData.monthlyIncome,
      presentAddress: formData.presentAddress,
      billingState: formData.billingState,
      billingPostcode: formData.billingPostcode,
      permanentCountry: sameAsPresentAddress ? formData.presentCountry : formData.permanentCountry,
      permanentDistrict: sameAsPresentAddress ? formData.presentCity : formData.permanentDistrict,
      permanentAddress: formData.permanentAddress,
      fatherName: formData.fatherName,
      fatherProfession: formData.fatherProfession,
      motherName: formData.motherName,
      motherProfession: formData.motherProfession,
      familyMembers: formData.familyMembers || [],
      familyValues: formData.familyValues,
      economicStatus: formData.economicStatus,
      familyNotes: formData.familyNotes,
        partnerOtherPreferences: formData.partnerNotes,
        partnerNotes: formData.partnerNotes,
      avatar,
      avatarObjectPath: objectPath,
      galleryImages: [],
      phone: `${selectedCountry.dialCode} ${formData.contactNumber}`.trim(),
      email: formData.email,
    };
    const baseProfileInput = {
      name: formData.candidateName,
      gender: formData.gender,
      dateOfBirth: formData.dateOfBirth || null,
      age: adultAgeFromBirthDate(formData.dateOfBirth),
      presentCountry: formData.presentCountry,
      presentCity: formData.presentCity,
      profession: formData.profession,
      maritalStatus: formData.maritalStatus,
      photoPrivacy: formData.photoPrivacy,
      payload: profilePayload,
    };
    let saved = await saveRegistrationDraft({
      ...baseProfileInput,
      expectedUpdatedAt: savedDraftRef.current?.updatedAt,
    });
    savedDraftRef.current = saved;
    if (photoFile && uploadedPhotoRef.current !== photoFile) {
      const upload = await uploadPreparedProfilePhoto(photoFile, { profileId: saved.id });
      saved = await updateProfile(saved.id, {
        expectedUpdatedAt: saved.updatedAt,
        payload: { ...saved.payload, avatar: `/api/storage${upload.objectPath}`, avatarObjectPath: upload.objectPath },
      });
      savedDraftRef.current = saved;
      uploadedPhotoRef.current = photoFile;
    }
    void queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    return saved;
  };

  const finishRegistration = async (authenticatedUserId: string) => {
    let savedProfile = await saveDraft();
    const avatar = String(savedProfile.payload.avatar || '');
    savedProfile = await completeRegistration(savedProfile.id);
    savedDraftRef.current = savedProfile;

    const newProfile = toMatrimonialProfile(savedProfile);
    const newUser: UserAccount = {
      id: newProfile.userId || authenticatedUserId,
      name: formData.candidateName,
      email: formData.email,
      role: 'user',
      phone: String(savedProfile.payload.phone || ''),
      avatar,
      membershipPlan: 'free',
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'active',
    };
    setIsSuccess(true);
    showToast('Registration Successful!', 'Your matrimonial biodata has been created.', 'success');
    onComplete(newUser, newProfile);
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (let step = 1; step <= TOTAL_REGISTRATION_STEPS; step++) {
      if (!validateStep(step)) {
        setCurrentStep(step);
        return;
      }
    }
    setIsSubmitting(true);
    try {
      if (isUserLoaded && user) {
        await finishRegistration(user.id);
        return;
      }
      setCurrentStep(1);
      throw new Error('Please sign in on the first step before completing registration.');
    } catch (error) {
      showToast(
        'Registration failed',
        friendlyAuthError(error, 'Please review your details and try again.'),
        'error',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!user || isSubmitting || savedDraftRef.current) return;
    let cancelled = false;
    setIsLoadingDraft(true);
    setFormData((previous) => ({ ...previous, email: user.primaryEmailAddress?.emailAddress || previous.email, password: '' }));
    getMyProfile().then((profile) => {
      if (cancelled) return;
      if (profile.registrationStatus !== 'draft') {
        onAlreadyCompleted(toMatrimonialProfile(profile));
        return;
      }
      savedDraftRef.current = profile;
      const payload = profile.payload || {};
      const phone = String(payload.phone || '');
      const storedCountry = findCallingCountry(categories.countryCallingCodes, String(payload.countryCode || ''));
      const callingCode = storedCountry && phone.startsWith(storedCountry.dialCode)
        ? storedCountry
        : [...categories.countryCallingCodes].sort((a, b) => b.dialCode.length - a.dialCode.length)
          .find((option) => phone.startsWith(option.dialCode));
      setFormData((previous) => {
        const restored = { ...previous };
        for (const key of Object.keys(previous)) {
          if (key === 'password' || key === 'avatar' || key === 'partnerNotes') continue;
          if (typeof payload[key] === typeof (previous as Record<string, unknown>)[key]) {
            (restored as Record<string, unknown>)[key] = payload[key];
          }
        }
        return {
          ...restored, candidateName: profile.name, gender: (profile.gender || '') as 'Male' | 'Female' | '',
          dateOfBirth: calendarDate(profile.dateOfBirth), presentCountry: profile.presentCountry || '',
          presentCity: profile.presentCity || '', profession: profile.profession || '',
          maritalStatus: (profile.maritalStatus || '') as typeof previous.maritalStatus,
          photoPrivacy: (profile.photoPrivacy || 'Protected') as typeof previous.photoPrivacy,
          email: String(payload.email || user.primaryEmailAddress?.emailAddress || ''),
          contactNumber: callingCode ? phone.slice(callingCode.dialCode.length).trim() : phone,
          countryCode: callingCode?.id || previous.countryCode,
          partnerNotes: String(payload.partnerOtherPreferences ?? payload.partnerNotes ?? ''),
          password: '', avatar: typeof payload.avatar === 'string' ? payload.avatar : '',
        };
      });
      setSameAsPresentAddress(Boolean(payload.sameAsPresentAddress));
      setCurrentStep(2);
    }).catch((error: { status?: number; message?: string }) => {
      if (!cancelled && error.status !== 404) setDraftLoadError(error.message || 'Could not load your saved registration. Reload before continuing.');
    }).finally(() => { if (!cancelled) setIsLoadingDraft(false); });
    return () => { cancelled = true; };
  }, [user?.id, isSubmitting, onAlreadyCompleted]);

  const handleCancel = async () => {
    if (isSubmitting || isLoadingDraft) return;
    if (user && savedDraftRef.current) {
      setIsSubmitting(true);
      try {
        await saveDraft();
        onCancel();
      } catch (error) {
        showToast('Progress could not be saved', friendlyAuthError(error, 'Please try again before leaving.'), 'error');
      } finally { setIsSubmitting(false); }
    } else onCancel();
  };

  const steps = [
    { num: 1, label: 'Account', icon: <ShieldCheck className="w-4 h-4" /> },
    { num: 2, label: 'Profile', icon: <User className="w-4 h-4" /> },
    { num: 3, label: 'Career', icon: <Briefcase className="w-4 h-4" /> },
    { num: 4, label: 'Family', icon: <Users className="w-4 h-4" /> },
    { num: 5, label: 'Preferences', icon: <Heart className="w-4 h-4" /> },
  ];

  if (isSuccess) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-2xl border border-emerald-100 animate-in zoom-in-95">
          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 shadow-inner animate-bounce">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 font-display">
            Welcome to Shadikabbo.com!
          </h2>
          <p className="text-sm text-slate-600 mt-2 mb-6 leading-relaxed">
            Your matrimonial biodata for <span className="font-bold text-[#1f2687]">{formData.candidateName}</span> has been successfully created.
          </p>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-left mb-6 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Candidate ID:</span>
              <span className="font-bold font-mono text-[#D91B2B]">{savedDraftRef.current?.profileCode || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Membership Tier:</span>
              <span className="font-bold text-slate-800">Free Starter Plan</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Assigned Matchmaker:</span>
              <span className="font-bold text-emerald-700">{String(savedDraftRef.current?.payload.assignedAdminName || 'Awaiting assignment')}</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-4 animate-pulse">
            Transferring you directly to your personalized user dashboard...
          </p>
          <button
            onClick={() => setIsSuccess(false)}
            className="w-full py-3 bg-[#D91B2B] text-white text-xs font-bold rounded-xl shadow-md hover:bg-[#b91422] transition-colors"
          >
            Go to User Dashboard Now
          </button>
        </div>
      </div>
    );
  }


  const activeVisual = STEP_VISUALS[currentStep] ?? STEP_VISUALS[1];

  return (
    <div
      className="w-full min-h-[calc(100vh-4rem)] bg-[#FAF9F6] px-0 pt-0 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-8 lg:px-8 lg:py-10 sm:pb-12 flex flex-col justify-start lg:justify-center items-center"
    >
      <div className="w-full max-w-xl sm:max-w-3xl lg:max-w-[1140px] mx-auto">
        {/* Split-Card Editorial Registration Shell */}
        <div
          className="overflow-hidden rounded-none border-b border-[#E6E3DC] bg-white sm:rounded-[22px] sm:border sm:shadow-[0_24px_64px_-32px_rgba(17,22,90,0.22)] grid grid-cols-1 lg:grid-cols-[minmax(360px,46%)_1fr]"
          onBlurCapture={(event) => {
            const field = (event.target as HTMLElement).closest('[data-registration-field]')?.getAttribute('data-registration-field');
            if (field) markTouched(field);
          }}
        >
          {/* Left Editorial Visual Panel */}
          <aside className="relative bg-[#0B123B] text-white h-[330px] sm:h-[380px] lg:h-auto lg:min-h-[640px] overflow-hidden">
            <div className="absolute inset-0 lg:sticky lg:top-0 lg:h-[680px] lg:max-h-[calc(100vh-5rem)] lg:w-full">
              <img
                key={activeVisual.image}
                src={activeVisual.image}
                alt={activeVisual.imageAlt}
                className="h-full w-full object-cover object-[50%_12%] sm:object-[50%_16%] lg:object-[50%_18%]"
                decoding="async"
                fetchPriority="high"
              />
              {/* Smooth dark-navy editorial scrim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, rgba(6, 12, 38, 0.92) 0%, rgba(8, 14, 44, 0.48) 28%, rgba(8, 14, 44, 0.06) 58%, rgba(8, 14, 44, 0.16) 100%)',
                }}
              />
              {/* Top-left EST. badge */}
              <div className="absolute left-4 top-4 sm:left-7 sm:top-7">
                <span className="inline-flex items-center rounded-full border border-white/25 bg-[#0B123B]/50 px-2.5 py-1 text-[9.5px] sm:text-[10px] font-semibold tracking-[0.14em] text-white/95 backdrop-blur-xs">
                  EST. 2015
                </span>
              </div>

              {/* Bottom editorial caption & trust row */}
              <div className="absolute inset-x-0 bottom-0 px-4 pb-4 pt-6 sm:p-7 lg:p-9">
                <span className="mb-2 sm:mb-3 block h-[2px] w-8 sm:w-9 rounded-full bg-[#D8B97E]" aria-hidden="true" />
                <h2 className="whitespace-pre-line font-display text-[21px] sm:text-[30px] lg:text-[34px] font-bold leading-[1.16] tracking-[-0.01em] text-white">
                  {activeVisual.panelHeading}
                </h2>
                <p className="mt-1.5 sm:mt-2.5 max-w-sm text-[12px] sm:text-[13.5px] leading-snug sm:leading-relaxed text-white/85">
                  {activeVisual.panelSub}
                </p>

                {/* Desktop/tablet trust row inside image; moved under CTA on small phones so faces stay unobstructed */}
                <div className="hidden sm:flex mt-5 flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/15 pt-4 text-[11px] sm:text-[11.5px] font-medium text-white/85">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D8B97E]" />
                    Verified Profiles
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5 text-[#D8B97E]" />
                    Photo Privacy
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Headphones className="h-3.5 w-3.5 text-[#D8B97E]" />
                    Dedicated Support
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Form Surface */}
          <div className="flex flex-col justify-between bg-white px-4 py-5 sm:px-9 sm:py-8 lg:px-11 lg:py-10">
            <div>
              {/* Top Eyebrow + Cancel/Logo Utility */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#C6A25E]">
                    {activeVisual.eyebrow}
                  </p>
                  <h1 className="mt-1 font-display text-[25px] sm:text-[32px] font-bold tracking-[-0.015em] text-[#11165A] leading-[1.15]">
                    {activeVisual.title}
                  </h1>
                  <p className="mt-1 text-[12.5px] sm:text-[13px] text-[#5B647F] leading-relaxed">
                    {activeVisual.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#ECEEF4] sm:border-transparent bg-[#FAFBFD] sm:bg-transparent px-2.5 py-2 sm:py-1.5 text-[11.5px] font-semibold text-[#5B647F] hover:bg-[#F5F7FC] hover:text-[#D91B2B] transition-colors cursor-pointer min-h-[36px]"
                  title="Cancel registration and return to Home"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{user ? 'Exit' : 'Home'}</span>
                </button>
              </div>

              {/* Subtle 5-Step Progress Rail & Completion Indicator */}
              <div className="mt-5 mb-6" data-testid="registration-progress">
                <div className="flex items-center gap-1.5" aria-label={`Step ${currentStep} of ${TOTAL_REGISTRATION_STEPS}`}>
                  {steps.map((s) => (
                    <span
                      key={s.num}
                      className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                        s.num < currentStep
                          ? 'bg-[#11165A]'
                          : s.num === currentStep
                            ? 'bg-[#D91B2B]'
                            : 'bg-[#E9ECF4]'
                      }`}
                    />
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#6B7390]">
                  <span className="font-semibold">
                    Step {currentStep} of {TOTAL_REGISTRATION_STEPS}:{' '}
                    <span className="text-[#11165A]">{steps[currentStep - 1].label}</span>
                  </span>
                  <span className="font-semibold text-[#11165A]">
                    <ProfileCompletionIndicator stars={completion.stars} percentage={completion.percentage} size="md" />
                  </span>
                </div>
              </div>

              {/* Draft Status / Signed-In Bar */}
              {(isLoadingDraft || draftLoadError) && (
                <p role={draftLoadError ? 'alert' : 'status'} className="mb-4 rounded-xl border border-amber-200/80 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                  {draftLoadError || 'Loading your saved registration…'}
                </p>
              )}
              {user && !draftLoadError && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#E3E7F2] bg-[#F8FAFE] px-3.5 py-2.5 text-xs text-[#555E7A]">
                  <span>Your progress is saved when you continue or choose Save & Exit.</span>
                  <button type="button" onClick={handleCancel} disabled={isSubmitting || isLoadingDraft || isPreparingPhoto} className="shrink-0 font-bold text-[#11165A] hover:text-[#D91B2B] cursor-pointer">
                    Save & Exit
                  </button>
                </div>
              )}

              {/* STEP 1: Account details */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#232A45] mb-1.5">
                      Candidate Full Name *
                    </label>
                    <input
                      type="text"
                      value={formData.candidateName}
                      onChange={(e) => updateField('candidateName', e.target.value)}
                      placeholder="Enter candidate’s full name"
                      autoComplete="name"
                      enterKeyHint="next"
                      required
                      data-registration-field="candidateName"
                      {...fieldAccessibility('candidateName')}
                      className="h-12 sm:h-11 w-full rounded-lg border border-[#DCE1EC] bg-white px-3.5 text-[16px] sm:text-[13px] text-[#11165A] placeholder:text-[#98A1B8] focus:border-[#11165A] focus:outline-none focus:ring-2 focus:ring-[#11165A]/12"
                    />
                    {fieldWarning('candidateName')}
                  </div>

                  <div>
                    <label htmlFor="registration-email" className="block text-[12px] font-semibold text-[#232A45] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="registration-email"
                      type="email"
                      inputMode="email"
                      enterKeyHint="next"
                      value={formData.email}
                      onChange={(event) => updateField('email', event.target.value)}
                      data-registration-field="email"
                      {...fieldAccessibility('email')}
                      placeholder="name@example.com"
                      autoComplete="email"
                      required
                      readOnly={Boolean(user)}
                      className="h-12 sm:h-11 w-full rounded-lg border border-[#DCE1EC] bg-white px-3.5 text-[16px] sm:text-[13px] text-[#11165A] placeholder:text-[#98A1B8] focus:border-[#11165A] focus:outline-none focus:ring-2 focus:ring-[#11165A]/12"
                    />
                    {fieldWarning('email')}
                    <p className="mt-1 text-[11px] leading-snug text-[#7A83A1]">
                      Use this email to log in. No email verification code is required.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#232A45] mb-1.5">
                      Mobile / WhatsApp Number *
                    </label>
                    <div className="flex items-stretch gap-2">
                      <SearchableSelect
                        value={formData.countryCode}
                        onChange={(value) => updateField('countryCode', value)}
                        options={categories.countryCallingCodes.map((country) => ({
                          value: country.id,
                          label: country.name,
                          flagCode: country.code,
                          trailingLabel: country.dialCode,
                        }))}
                        selectedLabel={selectedCallingCountry?.dialCode || 'Select code'}
                        placeholder="Code"
                        searchPlaceholder="Search country or code"
                        className="w-[116px] sm:w-44 shrink-0 [&_button]:h-12 sm:[&_button]:h-11"
                        aria-label="Phone country calling code"
                      />

                      <input
                        type="tel"
                        inputMode="tel"
                        enterKeyHint="next"
                        value={formData.contactNumber}
                        onChange={(e) => updateField('contactNumber', e.target.value)}
                        data-registration-field="contactNumber"
                        {...fieldAccessibility('contactNumber')}
                        placeholder={
                          formData.countryCode === '+880'
                            ? '01XXX-XXXXXX'
                            : formData.countryCode.startsWith('+1')
                            ? '555-123-4567'
                            : formData.countryCode === '+61'
                            ? '4XX XXX XXX'
                            : 'Mobile number'
                        }
                        autoComplete="tel-national"
                        required
                        className="h-12 sm:h-11 min-w-0 flex-1 rounded-lg border border-[#DCE1EC] bg-white px-3.5 text-[16px] sm:text-[13px] text-[#11165A] placeholder:text-[#98A1B8] focus:border-[#11165A] focus:outline-none focus:ring-2 focus:ring-[#11165A]/12"
                      />
                    </div>
                    {fieldWarning('contactNumber')}
                  </div>

                  <div>
                    <label htmlFor="registration-password" className="block text-[12px] font-semibold text-[#232A45] mb-1.5">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        id="registration-password"
                        type={showPassword ? 'text' : 'password'}
                        enterKeyHint="done"
                        value={formData.password}
                        onChange={(e) => updateField('password', e.target.value)}
                        data-registration-field="password"
                        {...fieldAccessibility('password')}
                        aria-describedby={`registration-password-help${visibleError('password') ? ' registration-error-password' : ''}`}
                        placeholder={`Min ${MIN_PASSWORD_LENGTH} characters`}
                        minLength={MIN_PASSWORD_LENGTH}
                        autoComplete="new-password"
                        required={!user}
                        disabled={Boolean(user)}
                        className="h-12 sm:h-11 w-full rounded-lg border border-[#DCE1EC] bg-white pl-3.5 pr-12 text-[16px] sm:text-[13px] text-[#11165A] placeholder:text-[#98A1B8] focus:border-[#11165A] focus:outline-none focus:ring-2 focus:ring-[#11165A]/12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((previous) => !previous)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#7A83A1] hover:bg-[#F5F7FC] hover:text-[#11165A] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-[18px] w-[18px] sm:h-4 sm:w-4" /> : <Eye className="h-[18px] w-[18px] sm:h-4 sm:w-4" />}
                      </button>
                    </div>
                    <p id="registration-password-help" className="mt-1 text-[11px] leading-snug text-[#7A83A1]">
                      {user
                        ? 'You are signed in. You do not need to enter your password again.'
                        : 'At least 8 characters. No special character or uppercase requirement.'}
                    </p>
                    {fieldWarning('password')}
                  </div>
                </div>
              )}

          {/* STEP 2: Remaining first-step profile details */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-start gap-3 rounded-2xl border border-rose-100 bg-gradient-to-r from-rose-50 to-white p-3.5 sm:p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D91B2B] text-white shadow-sm">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 sm:text-sm">Complete the candidate’s profile details</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                    Tell us who the biodata is for, then add the candidate’s identity and email.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Profile Created For *
                </label>
                <SearchableSelect
                  value={formData.createdFor}
                  onChange={(value) => updateField('createdFor', value)}
                  options={stringOptions(categories.createdFor)}
                  placeholder="Choose who this profile is for"
                  aria-label="Profile created for"
                  data-registration-field="createdFor"
                  {...fieldAccessibility('createdFor')}
                />
                {fieldWarning('createdFor')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Gender *</label>
                  <div className="grid grid-cols-2 gap-2" data-registration-field="gender">
                    <button
                      type="button"
                      aria-pressed={formData.gender === 'Male'}
                      onClick={() => updateField('gender', 'Male')}
                      className={`min-h-10 rounded-xl border py-2 text-xs font-bold transition-all ${
                        formData.gender === 'Male'
                          ? 'border-[#1f2687] bg-[#1f2687] text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Male
                    </button>
                    <button
                      type="button"
                      aria-pressed={formData.gender === 'Female'}
                      onClick={() => updateField('gender', 'Female')}
                      className={`min-h-10 rounded-xl border py-2 text-xs font-bold transition-all ${
                        formData.gender === 'Female'
                          ? 'border-[#D91B2B] bg-[#D91B2B] text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Female
                    </button>
                  </div>
                  {fieldWarning('gender')}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(event) => updateField('dateOfBirth', event.target.value)}
                    data-registration-field="dateOfBirth"
                    {...fieldAccessibility('dateOfBirth')}
                    className="h-12 sm:h-11 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-[16px] sm:text-xs focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/20"
                  />
                  {fieldWarning('dateOfBirth')}
                </div>
              </div>

            </div>
          )}

          {/* STEP 3: Personal & Professional */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in">
              {/* Educational Qualification */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Educational Qualification *
                </label>
                <SearchableSelect
                  value={
                    isCustomEducation
                      ? 'Other Qualification (Specify below)'
                      : formData.education
                  }
                  onChange={(val) => {
                    if (val === 'Other Qualification (Specify below)') {
                      setIsCustomEducation(true);
                      updateField('education', '');
                      updateField('highestDegree', 'Other Degree');
                    } else {
                      setIsCustomEducation(false);
                      updateField('education', val);
                      if (val.includes('Ph.D.') || val.includes('Doctorate') || val.includes('Post-Doctoral')) {
                        updateField('highestDegree', 'Doctorate / Ph.D.');
                      } else if (val.includes('MBBS') || val.includes('BDS') || val.includes('FCPS') || val.includes('MD')) {
                        updateField('highestDegree', 'Medical Degree (MBBS / Specialist)');
                      } else if (val.includes('M.Sc.') || val.includes('MBA') || val.includes('M.Com') || val.includes('LL.M') || val.includes('M.A.') || val.includes('Kamil') || val.includes('Foreign Master')) {
                        updateField('highestDegree', 'Masters / Post Graduation');
                      } else if (val.includes('B.Sc.') || val.includes('BBA') || val.includes('B.Com') || val.includes('LL.B') || val.includes('B.A.') || val.includes('Fazil') || val.includes('Foreign Bachelor')) {
                        updateField('highestDegree', 'Graduation / Honours');
                      } else if (val.includes('Bar-at-Law')) {
                        updateField('highestDegree', 'Barrister-at-Law');
                      } else if (val.includes('CA') || val.includes('ACCA') || val.includes('CMA') || val.includes('CFA')) {
                        updateField('highestDegree', 'Chartered Professional Certification');
                      } else if (val.includes('HSC') || val.includes('A Levels') || val.includes('Alim')) {
                        updateField('highestDegree', 'Higher Secondary');
                      } else if (val.includes('Diploma')) {
                        updateField('highestDegree', 'Diploma');
                      }
                    }
                  }}
                  options={[
                    ...flattenGroups(categories.educationGroups),
                    {
                      value: 'Other Qualification (Specify below)',
                      label: '+ Other Qualification (Specify below)',
                      group: 'Custom',
                    },
                  ]}
                  placeholder="Search qualification"
                  aria-label="Educational qualification"
                  data-registration-field="education"
                  {...fieldAccessibility('education')}
                />
                {fieldWarning('education')}

                {isCustomEducation && (
                  <div className="mt-2 animate-in fade-in">
                    <input
                      type="text"
                      value={formData.education}
                      onChange={(e) => updateField('education', e.target.value)}
                      placeholder="Type your degree or qualification (e.g. B.Tech, M.Ed)"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-rose-300 focus:ring-2 focus:ring-[#D91B2B]/20 focus:border-[#D91B2B] bg-white"
                      autoFocus
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Specify exact degree or diploma title
                    </span>
                  </div>
                )}
              </div>

              {/* Profession & Career */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Profession *
                  </label>
                  <SearchableSelect
                    value={
                      isCustomProfession
                        ? 'Other Profession (Specify below)'
                        : formData.profession
                    }
                    onChange={handleProfessionChange}
                    options={[
                      ...flattenGroups(categories.professionGroups),
                      {
                        value: 'Other Profession (Specify below)',
                        label: '+ Other Profession (Specify below)',
                        group: 'Custom',
                      },
                    ]}
                    placeholder="Search profession"
                    aria-label="Profession"
                    data-registration-field="profession"
                    {...fieldAccessibility('profession')}
                  />
                  {fieldWarning('profession')}

                  {isCustomProfession && (
                    <div className="mt-2 animate-in fade-in">
                      <input
                        type="text"
                        value={formData.profession}
                        onChange={(e) => updateField('profession', e.target.value)}
                        placeholder="Type your profession (e.g. Software Architect)"
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-rose-300 focus:ring-2 focus:ring-[#D91B2B]/20 focus:border-[#D91B2B] bg-white"
                        autoFocus
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Sector / Type *
                  </label>
                  <SearchableSelect
                    value={formData.jobType}
                    onChange={(value) => updateField('jobType', value)}
                    options={stringOptions(categories.jobTypes)}
                    placeholder="Search job sector / type"
                    aria-label="Job sector or type"
                    data-registration-field="jobType"
                    {...fieldAccessibility('jobType')}
                  />
                  {fieldWarning('jobType')}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Marital Status *
                  </label>
                  <SearchableSelect
                    value={formData.maritalStatus}
                    onChange={(value) => updateField('maritalStatus', value)}
                    options={stringOptions(categories.maritalStatuses)}
                    placeholder="Search marital status"
                    aria-label="Marital status"
                    data-registration-field="maritalStatus"
                    {...fieldAccessibility('maritalStatus')}
                  />
                  {fieldWarning('maritalStatus')}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Candidate Height *
                  </label>
                  <SearchableSelect
                    value={formData.height}
                    onChange={(value) => updateField('height', value)}
                    options={stringOptions(categories.heights)}
                    placeholder="Search height"
                    aria-label="Candidate height"
                    data-registration-field="height"
                    {...fieldAccessibility('height')}
                  />
                  {fieldWarning('height')}
                </div>
              </div>

              {/* PRESENT ADDRESS SECTION */}
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-rose-50 text-[#D91B2B] flex items-center justify-center">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">
                      Present Address *
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Where the candidate currently lives or works
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Present Country */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Country *
                    </label>
                    <SearchableSelect
                      value={formData.presentCountry}
                      onChange={handlePresentCountryChange}
                      options={countryOptions}
                      placeholder="Search present country"
                      aria-label="Present country"
                      data-registration-field="presentCountry"
                      {...fieldAccessibility('presentCountry')}
                    />
                    {fieldWarning('presentCountry')}
                  </div>

                  {/* Present City */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      City / District *
                    </label>
                    <SearchableSelect
                      value={isCustomPresentCity ? 'Other City (Specify below)' : formData.presentCity}
                      onChange={(val) => {
                        if (val === 'Other City (Specify below)') {
                          setIsCustomPresentCity(true);
                          updateField('presentCity', '');
                        } else {
                          setIsCustomPresentCity(false);
                          updateField('presentCity', val);
                          if (sameAsPresentAddress) {
                            updateField('permanentDistrict', val);
                          }
                        }
                      }}
                      options={[
                        ...(categories.citiesByCountry?.[formData.presentCountry] || getCitiesForCountry(formData.presentCountry)).map((city) => ({
                          value: city,
                          label: city,
                          group: formData.presentCountry || 'Suggested locations',
                        })),
                        {
                          value: 'Other City (Specify below)',
                          label: '+ Other City (Specify below)',
                          group: 'Custom',
                        },
                      ]}
                      placeholder={
                        formData.presentCountry ? 'Search city / district' : 'Select country first'
                      }
                      disabled={!formData.presentCountry}
                      aria-label="Present city or district"
                      data-registration-field="presentCity"
                      {...fieldAccessibility('presentCity')}
                    />
                    {fieldWarning('presentCity')}

                    {isCustomPresentCity && (
                      <div className="mt-2 animate-in fade-in">
                        <input
                          type="text"
                          value={formData.presentCity}
                          onChange={(e) => {
                            updateField('presentCity', e.target.value);
                            if (sameAsPresentAddress) {
                              updateField('permanentDistrict', e.target.value);
                            }
                          }}
                          placeholder="Type city or town name"
                          className="w-full px-3 py-1.5 text-xs rounded-xl border border-rose-300 focus:ring-2 focus:ring-[#D91B2B]/20 focus:border-[#D91B2B] bg-white"
                          autoFocus
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional manual text option */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Street Address / Area (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.presentAddress}
                    onChange={(e) => {
                      updateField('presentAddress', e.target.value);
                      if (sameAsPresentAddress) {
                        updateField('permanentAddress', e.target.value);
                      }
                    }}
                    placeholder="e.g. House #14, Road #5, Dhanmondi, Dhaka"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Short street or area details for communication.
                  </span>
                </div>
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 space-y-2">
                  <p className="text-[10px] font-semibold text-slate-600">
                    Membership checkout দ্রুত করতে (ঐচ্ছিক)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1" htmlFor="registration-billing-state">
                        বিভাগ
                      </label>
                      <select
                        id="registration-billing-state"
                        value={formData.billingState}
                        onChange={(event) => updateField('billingState', event.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687]"
                      >
                        <option value="">বিভাগ বাছুন</option>
                        {BANGLADESH_DIVISIONS.map((division) => <option key={division} value={division}>{division}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1" htmlFor="registration-billing-postcode">
                        পোস্টকোড
                      </label>
                      <input
                        id="registration-billing-postcode"
                        type="text"
                        autoComplete="postal-code"
                        maxLength={30}
                        value={formData.billingPostcode}
                        onChange={(event) => updateField('billingPostcode', event.target.value)}
                        placeholder="যেমন 1207"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* PERMANENT ADDRESS SECTION */}
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1f2687] flex items-center justify-center">
                      <Home className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        Permanent Address *
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Hometown or ancestral family origin
                      </p>
                    </div>
                  </div>

                  {/* Same as present address checkbox */}
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none bg-white px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 shadow-xs transition-colors">
                    <input
                      type="checkbox"
                      checked={sameAsPresentAddress}
                      onChange={(e) => handleToggleSameAddress(e.target.checked)}
                      className="rounded text-[#1f2687] focus:ring-[#1f2687] w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="text-[11px] font-medium">Same as Present Address</span>
                  </label>
                </div>

                {!sameAsPresentAddress ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {/* Permanent Country */}
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Country *
                        </label>
                        <SearchableSelect
                          value={formData.permanentCountry}
                          onChange={handlePermanentCountryChange}
                          options={countryOptions}
                          placeholder="Search permanent country"
                          aria-label="Permanent country"
                          data-registration-field="permanentCountry"
                          {...fieldAccessibility('permanentCountry')}
                        />
                        {fieldWarning('permanentCountry')}
                      </div>

                      {/* Permanent City / District */}
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          City / District *
                        </label>
                        <SearchableSelect
                          value={isCustomPermanentCity ? 'Other City (Specify below)' : formData.permanentDistrict}
                          onChange={(val) => {
                            if (val === 'Other City (Specify below)') {
                              setIsCustomPermanentCity(true);
                              updateField('permanentDistrict', '');
                            } else {
                              setIsCustomPermanentCity(false);
                              updateField('permanentDistrict', val);
                            }
                          }}
                          options={[
                            ...(categories.citiesByCountry?.[formData.permanentCountry] || getCitiesForCountry(formData.permanentCountry)).map((city) => ({
                              value: city,
                              label: city,
                              group: formData.permanentCountry || 'Suggested locations',
                            })),
                            {
                              value: 'Other City (Specify below)',
                              label: '+ Other City (Specify below)',
                              group: 'Custom',
                            },
                          ]}
                          placeholder={
                            formData.permanentCountry
                              ? 'Search city / district'
                              : 'Select country first'
                          }
                          disabled={!formData.permanentCountry}
                          aria-label="Permanent city or district"
                          data-registration-field="permanentDistrict"
                          {...fieldAccessibility('permanentDistrict')}
                        />
                        {fieldWarning('permanentDistrict')}

                        {isCustomPermanentCity && (
                          <div className="mt-2 animate-in fade-in">
                            <input
                              type="text"
                              value={formData.permanentDistrict}
                              onChange={(e) => updateField('permanentDistrict', e.target.value)}
                              placeholder="Type permanent city/district name"
                              className="w-full px-3 py-1.5 text-xs rounded-xl border border-rose-300 focus:ring-2 focus:ring-[#D91B2B]/20 focus:border-[#D91B2B] bg-white"
                              autoFocus
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Additional manual text option for permanent */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Detailed Permanent Address / Village (Optional)
                      </label>
                      <input
                        type="text"
                        value={formData.permanentAddress}
                        onChange={(e) => updateField('permanentAddress', e.target.value)}
                        placeholder="e.g. Village, Post Office, Upazila / District"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white"
                      />
                    </div>
                  </>
                ) : (
                  <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200/80 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Permanent address is saved same as present address ({formData.presentCity}, {formData.presentCountry}).
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Family Background */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in">
              {/* Father's Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Father's Name *
                  </label>
                  <input
                    type="text"
                    value={formData.fatherName}
                    onChange={(e) => updateField('fatherName', e.target.value)}
                    placeholder="e.g. Engr. M. A. Rahman"
                    required
                    data-registration-field="fatherName"
                    {...fieldAccessibility('fatherName')}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687]"
                  />
                  {fieldWarning('fatherName')}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Father's Profession *
                  </label>
                  <input
                    type="text"
                    value={formData.fatherProfession}
                    onChange={(e) => updateField('fatherProfession', e.target.value)}
                    placeholder="e.g. Retired Govt Director / Businessman / Professor"
                    required
                    data-registration-field="fatherProfession"
                    {...fieldAccessibility('fatherProfession')}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687]"
                  />
                  {fieldWarning('fatherProfession')}
                </div>
              </div>

              {/* Mother's Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mother's Name *
                  </label>
                  <input
                    type="text"
                    value={formData.motherName}
                    onChange={(e) => updateField('motherName', e.target.value)}
                    placeholder="e.g. Begum Rokeya Rahman"
                    required
                    data-registration-field="motherName"
                    {...fieldAccessibility('motherName')}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687]"
                  />
                  {fieldWarning('motherName')}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mother's Profession *
                  </label>
                  <input
                    type="text"
                    value={formData.motherProfession}
                    onChange={(e) => updateField('motherProfession', e.target.value)}
                    placeholder="e.g. Homemaker / School Principal / Teacher"
                    required
                    data-registration-field="motherProfession"
                    {...fieldAccessibility('motherProfession')}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687]"
                  />
                  {fieldWarning('motherProfession')}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Family Values
                  </label>
                  <SearchableSelect
                    value={formData.familyValues || ''}
                    onChange={(value) => updateField('familyValues', value)}
                    options={stringOptions(categories.familyValues)}
                    placeholder="Search family values"
                    aria-label="Family values"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Family Economic Status
                  </label>
                  <SearchableSelect
                    value={formData.economicStatus || ''}
                    onChange={(value) => updateField('economicStatus', value)}
                    options={stringOptions(categories.economicStatuses)}
                    placeholder="Search economic status"
                    aria-label="Family economic status"
                  />
                </div>
              </div>

              {/* Add Family Member Section */}
              <div className="pt-3 border-t border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        Family Members & Siblings
                        <span className="text-[10px] font-normal text-slate-400">
                          (Optional)
                        </span>
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Add brothers, sisters, or other relatives with their profession
                      </p>
                    </div>
                  </div>
                  {formData.familyMembers && formData.familyMembers.length > 0 && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {formData.familyMembers.length} {formData.familyMembers.length === 1 ? 'member' : 'members'}
                    </span>
                  )}
                </div>

                {/* Family Members Dynamic List */}
                {formData.familyMembers && formData.familyMembers.length > 0 ? (
                  <div className="space-y-3">
                    {formData.familyMembers.map((member, idx) => (
                      <div
                        key={member.id || idx}
                        className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/90 relative group hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-[#1f2687] text-white flex items-center justify-center text-[10px] font-bold">
                              {idx + 1}
                            </span>
                            Family Member #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFamilyMember(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer flex items-center gap-1 text-[11px]"
                            title="Remove this member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="text-[10px]">Remove</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {/* 1. Name */}
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Name
                            </label>
                            <input
                              type="text"
                              value={member.name}
                              onChange={(e) => updateFamilyMember(idx, 'name', e.target.value)}
                              placeholder="e.g. Tanvir Rahman"
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white"
                            />
                          </div>

                          {/* 2. Relationship */}
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Relationship
                            </label>
                            <input
                              type="text"
                              list="family-relationship-options"
                              value={member.relationship}
                              onChange={(e) => updateFamilyMember(idx, 'relationship', e.target.value)}
                              placeholder="e.g. Elder Brother, Sister, Uncle"
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white"
                            />
                          </div>

                          {/* 3. Profession */}
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Profession
                            </label>
                            <input
                              type="text"
                              value={member.profession}
                              onChange={(e) => updateFamilyMember(idx, 'profession', e.target.value)}
                              placeholder="e.g. Software Engineer, Doctor, Student"
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center">
                    <p className="text-[11px] text-slate-500">
                      No additional family members added yet. You can add brothers, sisters, or relatives below if needed.
                    </p>
                  </div>
                )}

                {/* Suggestions Datalist */}
                <datalist id="family-relationship-options">
                  <option value="Elder Brother" />
                  <option value="Younger Brother" />
                  <option value="Brother" />
                  <option value="Elder Sister" />
                  <option value="Younger Sister" />
                  <option value="Sister" />
                  <option value="Paternal Uncle" />
                  <option value="Maternal Uncle" />
                  <option value="Paternal Aunt" />
                  <option value="Maternal Aunt" />
                  <option value="Grandfather" />
                  <option value="Grandmother" />
                  <option value="Cousin" />
                </datalist>

                {/* Add Member Button */}
                <button
                  type="button"
                  onClick={addFamilyMember}
                  className="w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-[#1f2687]/30 hover:border-[#1f2687] hover:bg-[#1f2687]/5 text-[#1f2687] font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.99]"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Family Member</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Partner Preference & Photos */}
          {currentStep === 5 && (
            <div className="space-y-5 animate-in fade-in">
              {/* Hidden manual file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* Photo Upload & Preview - Manually uploaded only, no demo photo buttons */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Candidate Photograph *
                </label>

                {formData.avatar ? (
                  <div className="bg-slate-50/90 p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
                    <div className="relative shrink-0">
                      <img loading="lazy" decoding="async"
                        src={formData.avatar}
                        alt="Uploaded Candidate Photo"
                        className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover border-2 border-white shadow-md ring-2 ring-emerald-500/20"
                      />
                      <div className="absolute -bottom-2 -right-2 bg-emerald-600 text-white rounded-full p-1 shadow-sm">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-2">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Photograph Uploaded</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                        Candidate Profile Photograph
                      </h4>
                      <p className="text-[11px] text-slate-500 max-w-md">
                        Your photograph has been uploaded successfully. You can change or replace it anytime before submission.
                      </p>
                      <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isPreparingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-60"
                        >
                          <Camera className="w-3.5 h-3.5 text-slate-500" />
                          <span>{isPreparingPhoto ? 'Optimizing…' : 'Change Photo'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isPreparingPhoto}
                          onClick={() => updateField('avatar', '')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[#D91B2B] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOverPhoto}
                    onDragLeave={handleDragLeavePhoto}
                    onDrop={handleDropPhoto}
                    data-registration-field="photoUpload"
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-6 sm:p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-center gap-3 ${
                      isDraggingPhoto
                        ? 'border-[#1f2687] bg-indigo-50/70 scale-[0.99]'
                        : 'border-slate-300 bg-slate-50/80 hover:bg-slate-100/80 hover:border-[#1f2687]/50'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-[#1f2687]">
                      <UploadCloud className="w-7 h-7 stroke-[1.75]" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                        Upload Candidate Photograph *
                      </h4>
                      <p className="text-[11px] sm:text-xs text-slate-500">
                        {isPreparingPhoto
                          ? 'Optimizing photo for faster loading…'
                          : 'Drag and drop an image file here, or click to browse from your device'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Large images are resized to 1440px and compressed before upload
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1f2687] text-white text-xs font-semibold hover:bg-[#0f1744] shadow-xs transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Browse Photo from Device</span>
                    </button>
                  </div>
                )}
                {fieldWarning('photoUpload')}
              </div>

              {/* Partner Preference Manual Text Area */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Partner Expectations & Preferences
                  </label>
                  <span className="text-[11px] text-slate-400">Manual text description</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Describe what kind of partner you or candidate are looking for (education, family values, profession, religious outlook, lifestyle).
                </p>
                <textarea
                  value={formData.partnerNotes}
                  onChange={(e) => updateField('partnerNotes', e.target.value)}
                  rows={5}
                  placeholder="Describe your partner expectations here (e.g., preferred education, profession, family background, religious outlook, location, lifestyle)..."
                  className="w-full px-3.5 py-3 text-[16px] sm:text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] bg-white text-slate-800 resize-y leading-relaxed shadow-xs"
                />
              </div>

              {/* Review Check */}
              <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200/80 text-xs text-emerald-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Free Starter Membership Included
                </div>
                <p className="text-[11px] text-emerald-700">
                  By clicking Submit Registration, your biodata is generated and assigned to our relationship desk. You can review matches, send proposals, or upgrade anytime.
                </p>
              </div>
            </div>
          )}


            </div>

            {/* Bottom Nav Controls + Editorial Privacy Footer */}
            <div className="mt-6 sm:mt-7 pt-4 sm:pt-5 border-t border-[#EEF0F6]">
              <div className={`flex items-center gap-2.5 sm:gap-3 ${currentStep > 1 ? 'justify-between' : 'justify-center'}`}>
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#DCE1EC] bg-white px-3.5 sm:px-5 h-12 sm:h-11 text-[13.5px] sm:text-[13px] font-semibold text-[#333B5C] hover:bg-[#F5F7FC] active:scale-[0.985] transition-all cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </button>
                )}

                {currentStep < TOTAL_REGISTRATION_STEPS ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={isSubmitting || isLoadingDraft || Boolean(draftLoadError) || isPreparingPhoto}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#11165A] hover:bg-[#1F2687] active:scale-[0.985] text-white text-[14.5px] sm:text-[13.5px] font-semibold h-12 sm:h-11 px-5 sm:px-6 shadow-[0_10px_24px_-12px_rgba(17,22,90,0.45)] transition-all cursor-pointer disabled:opacity-60 ${
                      currentStep === 1 ? 'w-full' : 'flex-1 sm:flex-none sm:min-w-[160px]'
                    }`}
                  >
                    <span>{currentStep === 1 ? (isSubmitting ? 'Creating Account…' : 'Create Free Account') : (isSubmitting ? 'Saving…' : 'Next Step')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSubmitting || isLoadingDraft || Boolean(draftLoadError) || isPreparingPhoto}
                    className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg bg-[#D91B2B] hover:bg-[#b91422] active:scale-[0.985] text-white text-[14.5px] sm:text-[13.5px] font-semibold h-12 sm:h-11 px-5 sm:px-7 shadow-[0_12px_26px_-12px_rgba(217,27,43,0.48)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isPreparingPhoto ? 'Optimizing photo…' : isSubmitting ? 'Saving…' : 'Submit Registration'}
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-col items-center gap-3 text-center">
                <p className="inline-flex items-center gap-1.5 text-[11px] leading-snug text-[#7A83A1]">
                  <Lock className="h-3 w-3 shrink-0" />
                  Your contact details &amp; photos stay private until you approve.
                </p>

                {/* Mobile-only trust highlights moved cleanly beneath the CTA so portrait faces stay unobstructed */}
                <div className="flex sm:hidden w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#F0F2F7] pt-3.5 text-[11px] font-medium text-[#5B647F]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#C6A25E]" />
                    Verified Profiles
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Camera className="h-3.5 w-3.5 text-[#C6A25E]" />
                    Photo Privacy
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Headphones className="h-3.5 w-3.5 text-[#C6A25E]" />
                    Support
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
