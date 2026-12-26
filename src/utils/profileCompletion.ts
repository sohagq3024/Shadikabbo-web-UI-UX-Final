type Data = Record<string, unknown>;
export interface CompletionField { key: string; label: string; filled: boolean }
export interface ProfileCompletion {
  filled: number;
  total: number;
  percentage: number;
  stars: number;
  fields: CompletionField[];
}

const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';

/** Only biodata inputs actually displayed in registration count.
 * Passwords, workflow status, generated descriptions and staff fields never count.
 * Optional visible biodata still contributes; submission readiness is separate.
 */
export function getProfileCompletion(input: Data, today = new Date()): ProfileCompletion {
  const data = { ...(input.payload as Data | undefined), ...input };
  const fields: CompletionField[] = [];
  const add = (key: string, label: string, valid?: boolean) =>
    fields.push({ key, label, filled: valid ?? Boolean(text(data[key])) });
  add('name', 'Candidate name', Boolean(text(data.name) || text(data.candidateName)));
  const countryCode = text(data.countryCode);
  const phone = text(data.phone) || (text(data.contactNumber)
    ? `${/^\+?\d+$/.test(countryCode) ? countryCode : ''}${text(data.contactNumber)}` : '');
  add('phone', 'Phone number', /^[+\d\s().-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7 && phone.replace(/\D/g, '').length <= 15);
  add('email', 'Email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(data.email)));
  add('createdFor', 'Created for');
  add('gender', 'Gender', ['Male', 'Female'].includes(text(data.gender)));
  const dob = text(data.dateOfBirth);
  const birth = new Date(`${dob}T00:00:00Z`);
  add('dateOfBirth', 'Date of birth', /^\d{4}-\d{2}-\d{2}$/.test(dob) && Number.isFinite(birth.getTime()) &&
    birth.toISOString().slice(0, 10) === dob && dob <= today.toISOString().slice(0, 10));
  add('education', 'Education', Boolean(text(data.education) || text(data.highestDegree)));
  for (const [key, label] of [
    ['profession', 'Profession'], ['jobType', 'Job type'], ['maritalStatus', 'Marital status'],
    ['height', 'Height'], ['presentCountry', 'Present country'], ['presentCity', 'Present city'],
    ['presentAddress', 'Present address'], ['permanentCountry', 'Permanent country'],
    ['permanentDistrict', 'Permanent city / district'], ['permanentAddress', 'Permanent address'],
    ['fatherName', "Father's name"], ['fatherProfession', "Father's profession"],
    ['motherName', "Mother's name"], ['motherProfession', "Mother's profession"],
    ['familyValues', 'Family values'], ['economicStatus', 'Economic status'],
  ]) add(key, label);
  // Additional members are optional, but every explicitly added member must be complete.
  if (Array.isArray(data.familyMembers)) data.familyMembers.forEach((member: unknown, index: number) => {
    const item = member && typeof member === 'object' ? member as Data : {};
    for (const key of ['name', 'relationship', 'profession']) {
      add(`familyMembers.${index}.${key}`, `Family member ${index + 1}: ${key}`, Boolean(text(item[key])));
    }
  });
  add('partnerOtherPreferences', 'Partner expectations', Boolean(text(data.partnerOtherPreferences) || text(data.partnerNotes)));
  const photo = text(data.avatarObjectPath) || text(data.avatar);
  add('avatarObjectPath', 'Candidate photo', Boolean(photo) &&
    !photo.startsWith('data:image/svg+xml') && !/placeholder|ui-avatars\.com/i.test(photo));
  const filled = fields.filter((field) => field.filled).length;
  return {
    filled, total: fields.length, fields,
    // Reserve 100% for genuinely complete biodata, even with many added members.
    percentage: filled === fields.length ? 100 : Math.floor(filled / fields.length * 100),
    stars: filled / fields.length * 6,
  };
}

export const dhakaDate = (value: string | Date): string => {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
    : '';
};

export const TREND_DAYS = 10;

/** Actual daily registrations, not invented historic active/deleted-user totals. */
export function getRegistrationTrend(
  profiles: Array<{ id: string; createdAt?: string; registeredDate?: string }>,
  now = new Date(),
): Array<{ date: string; label: string; count: number }> {
  const end = new Date(`${dhakaDate(now)}T12:00:00+06:00`);
  const unique = Array.from(new Map(profiles.map((p) => [p.id, p])).values());
  return Array.from({ length: TREND_DAYS }, (_, index) => {
    const day = new Date(end.getTime() - (TREND_DAYS - 1 - index) * 86_400_000);
    const date = dhakaDate(day);
    return {
      date,
      label: new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric' }).format(day),
      count: unique.filter((p) => {
        const created = p.createdAt || p.registeredDate;
        // A legacy calendar-only value is already the saved registration date.
        return created && (created.length === 10 ? created : dhakaDate(created)) === date;
      }).length,
    };
  });
}
