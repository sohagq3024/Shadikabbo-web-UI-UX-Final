// Match the current authentication-provider policy so users are stopped on
// Account, rather than discovering a short password after completing five pages.
export const MIN_PASSWORD_LENGTH = 8;

export const REGISTRATION_STEP_FIELDS = {
  1: ['candidateName', 'contactNumber', 'email', 'password'],
  2: ['createdFor', 'gender', 'dateOfBirth'],
  3: ['education', 'profession', 'jobType', 'maritalStatus', 'height', 'presentCountry', 'presentCity', 'permanentCountry', 'permanentDistrict'],
  4: ['fatherName', 'fatherProfession', 'motherName', 'motherProfession'],
  5: ['photoUpload'],
} as const;

export type RegistrationStep = keyof typeof REGISTRATION_STEP_FIELDS;
export type RegistrationField = (typeof REGISTRATION_STEP_FIELDS)[RegistrationStep][number];
type ValidationData = Record<Exclude<RegistrationField, 'photoUpload'>, string> & { avatar: string };
export type RegistrationErrors = Partial<Record<RegistrationField, string>>;

const requiredMessages: Record<RegistrationField, string> = {
  candidateName: 'Please provide the candidate full name.',
  contactNumber: 'Please provide your mobile or WhatsApp contact number.',
  password: `Password must contain at least ${MIN_PASSWORD_LENGTH} characters.`,
  createdFor: 'Please select who this profile is being created for.',
  gender: 'Please select candidate gender.',
  dateOfBirth: 'Please select candidate date of birth.',
  email: 'Please provide a valid email address.',
  education: 'Please select or enter your educational qualification.',
  profession: 'Please select or enter your profession.',
  jobType: 'Please select job sector / type.',
  maritalStatus: 'Please select marital status.',
  height: 'Please select candidate height.',
  presentCountry: 'Please select present country.',
  presentCity: 'Please select or enter present city / district.',
  permanentCountry: 'Please select permanent country.',
  permanentDistrict: 'Please select or enter permanent city / district.',
  fatherName: "Please enter the candidate's father's name.",
  fatherProfession: "Please enter father's profession or designation.",
  motherName: "Please enter the candidate's mother's name.",
  motherProfession: "Please enter mother's profession (or Homemaker).",
  photoUpload: 'Please upload a candidate photo before completing registration.',
};

export function getRegistrationErrors(
  data: ValidationData,
  sameAsPresentAddress: boolean,
  today = new Date(),
  requiresPassword = true,
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  for (const field of Object.values(REGISTRATION_STEP_FIELDS).flat()) {
    if (field === 'password' && !requiresPassword) continue;
    if (sameAsPresentAddress && (field === 'permanentCountry' || field === 'permanentDistrict')) continue;
    const value = field === 'photoUpload' ? data.avatar : data[field];
    if (!value.trim()) errors[field] = requiredMessages[field];
  }

  if (requiresPassword && Array.from(data.password).length < MIN_PASSWORD_LENGTH) {
    errors.password = requiredMessages.password;
  }
  if (data.contactNumber.trim()) {
    const digits = data.contactNumber.replace(/\D/g, '');
    if (!/^\+?[\d\s().-]+$/.test(data.contactNumber.trim()) || digits.length < 7 || digits.length > 15) {
      errors.contactNumber = 'Enter a valid phone number with 7–15 digits; letters are not allowed.';
    }
  }
  if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = 'Enter a valid email address, for example name@example.com.';
  }
  if (data.dateOfBirth) {
    const parts = data.dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const [year, month, day] = parts ? parts.slice(1).map(Number) : [0, 0, 0];
    const birth = new Date(year, month - 1, day);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!parts || birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) {
      errors.dateOfBirth = 'Please enter a valid date of birth.';
    } else if (birth > todayStart) {
      errors.dateOfBirth = 'Date of birth cannot be in the future.';
    }
  }
  return errors;
}