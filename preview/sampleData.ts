// Invented people only. Nothing in this file comes from the real database.
import type { AdminPayment, CounselorNote, Me, Membership, MembershipPlan, Profile, Proposal, RegistrationOption, ReviewPost, SuccessStory } from '@workspace/api-client-react';
import plansJson from './plans.json';
import optionRows from './registration-options.json';
import settingsJson from './site-settings.json';
import { samplePhoto } from './images';

export interface Database {
  users: Me[];
  profiles: Profile[];
  memberships: Membership[];
  plans: MembershipPlan[];
  proposals: Proposal[];
  payments: AdminPayment[];
  stories: SuccessStory[];
  reviews: ReviewPost[];
  options: RegistrationOption[];
  notes: CounselorNote[];
  settings: Record<string, unknown>;
}

const DAY = 86_400_000;
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY).toISOString();
const id = (kind: number, n: number) => `00000000-0000-4000-8${String(kind).padStart(3, '0')}-${String(n).padStart(12, '0')}`;

export const ACCOUNT_IDS = { superadmin: id(1, 1), admin: id(1, 2), free: id(1, 11), paid: id(1, 12) } as const;

const FEMALE = ['Ayesha Rahman', 'Nabila Karim', 'Sadia Islam', 'Tahmina Akter', 'Farzana Haque', 'Maliha Chowdhury', 'Samira Hossain', 'Raisa Ahmed', 'Jannatul Ferdous', 'Mehjabin Sultana', 'Sumaiya Kabir', 'Tasnia Alam', 'Nafisa Anjum', 'Lamia Siddique', 'Rumana Parvin', 'Israt Jahan', 'Anika Tabassum', 'Sharmila Das', 'Priya Saha', 'Zarin Tasnim'];
const MALE = ['Rafiul Hasan', 'Tanvir Ahmed', 'Imran Hossain', 'Shahriar Kabir', 'Mahmudul Islam', 'Arif Chowdhury', 'Sabbir Rahman', 'Nayeem Uddin', 'Fahim Shahid', 'Zahid Karim', 'Rezaul Haque', 'Asif Iqbal', 'Mehedi Hasan', 'Tareq Aziz', 'Sajid Mahmud', 'Rakib Alam', 'Omar Faruk', 'Niloy Das', 'Anik Saha', 'Kamrul Bashar'];
const JOBS = [['Doctor', 'MBBS / BDS'], ['Software Engineer', 'B.Sc. Engineering'], ['Teacher', "Master's Degree"], ['Banker', 'BBA / MBA'], ['Government Officer', "Master's Degree"], ['Architect', 'B.Arch'], ['Business Owner', "Bachelor's Degree"], ['Pharmacist', 'B.Pharm']];
const PLACES = [['Bangladesh', 'Dhaka'], ['Bangladesh', 'Chattogram'], ['Bangladesh', 'Sylhet'], ['United Kingdom', 'London'], ['Canada', 'Toronto'], ['United States', 'New York'], ['Bangladesh', 'Rajshahi'], ['Australia', 'Sydney']];
const DISTRICTS = ['Dhaka', 'Cumilla', 'Sylhet', 'Bogura', 'Khulna', 'Noakhali', 'Barishal'];
const HEIGHTS_F = [`5'1" (155 cm)`, `5'2" (157 cm)`, `5'3" (160 cm)`, `5'5" (165 cm)`];
const HEIGHTS_M = [`5'6" (168 cm)`, `5'8" (173 cm)`, `5'10" (178 cm)`, `6'0" (183 cm)`];
const pick = <T,>(list: T[], n: number) => list[n % list.length];

export function createDatabase(): Database {
  const users: Me[] = [
    { id: ACCOUNT_IDS.superadmin, clerkId: '', email: 'superadmin@example.test', name: 'Sample Super Admin', phone: '+8801700000001', imageUrl: samplePhoto('Male', 1), role: 'superadmin', status: 'active', createdAt: at(700) },
    { id: ACCOUNT_IDS.admin, clerkId: '', email: 'admin@example.test', name: 'Sample Counselor', phone: '+8801700000002', imageUrl: samplePhoto('Female', 1), role: 'admin', status: 'active', createdAt: at(400) },
    { id: id(1, 3), clerkId: '', email: 'counselor2@example.test', name: 'Second Counselor', phone: '+8801700000003', imageUrl: samplePhoto('Female', 4), role: 'admin', status: 'active', createdAt: at(200) },
    { id: id(1, 4), clerkId: '', email: 'counselor3@example.test', name: 'Former Counselor', phone: '+8801700000004', imageUrl: samplePhoto('Male', 4), role: 'admin', status: 'suspended', createdAt: at(300) },
  ];
  const profiles: Profile[] = [];
  const memberships: Membership[] = [];

  for (let n = 0; n < 40; n++) {
    const female = n % 2 === 1;
    const gender = female ? 'Female' : 'Male';
    const name = pick(female ? FEMALE : MALE, Math.floor(n / 2));
    const [profession, education] = pick(JOBS, n * 3 + 1);
    const [country, city] = pick(PLACES, n);
    const userId = id(1, 11 + n);
    // Sample members: 1st = free, 2nd = paid. Every 6th registration is unfinished.
    const draft = n > 3 && n % 6 === 5;
    const status = n < 2 ? 'active' : draft || n % 7 === 4 ? 'pending' : n === 17 ? 'rejected' : 'active';
    const age = 23 + ((n * 5) % 15);
    const createdAt = at(n < 2 ? 60 + n : (n - 2) * 0.55);
    const assigned = n % 4 === 1 ? users[1] : n % 9 === 2 ? users[2] : null;
    const photo = samplePhoto(gender, Math.floor(n / 2));
    const phone = `+88017000001${String(n).padStart(2, '0')}`;
    const email = `member${n + 1}@example.test`;
    users.push({ id: userId, clerkId: '', email, name, phone, imageUrl: null, role: 'user', status: 'active', createdAt });
    profiles.push({
      id: id(2, n + 1), userId, profileCode: `SK-S${String(1001 + n)}`, name, gender,
      dateOfBirth: `${new Date().getFullYear() - age}-01-01`, age,
      presentCountry: country, presentCity: city, religion: name.endsWith('Das') || name.endsWith('Saha') ? 'Hinduism' : 'Islam',
      profession, maritalStatus: n % 8 === 6 ? 'Divorced' : 'Never married',
      isVerified: n % 3 !== 2, isFeatured: n >= 2 && n <= 6, photoPrivacy: n % 10 === 8 ? 'Protected' : 'Public', status,
      registrationStatus: draft ? 'draft' : 'completed',
      missingRegistrationFields: draft ? ['Permanent city', "Father's name", 'Uploaded candidate photo'] : [],
      payload: {
        email, phone, countryCode: '+880', createdFor: pick(['Self', 'Son', 'Brother'], n), gender, age,
        height: pick(female ? HEIGHTS_F : HEIGHTS_M, n), education, highestDegree: education, jobType: pick(['Private sector', 'Government', 'Self-employed'], n),
        presentAddress: 'Sample address, for preview only', permanentCountry: 'Bangladesh',
        familyValues: pick(['Moderate', 'Religious', 'Traditional'], n), economicStatus: pick(['Middle income', 'Upper middle income', 'High income'], n),
        ...(draft ? {} : {
          permanentDistrict: pick(DISTRICTS, n), permanentAddress: 'Sample permanent address', fatherName: 'Sample Father', fatherProfession: 'Retired Teacher',
          motherName: 'Sample Mother', motherProfession: 'Homemaker', familyMembers: [{ id: `member-${n}`, name: 'Sample Sibling', relationship: 'Brother', profession: 'Engineer' }],
          avatar: photo, avatarObjectPath: photo,
        }),
        partnerOtherPreferences: 'Looking for an educated, kind and family-oriented partner.', partnerNotes: 'Looking for an educated, kind and family-oriented partner.',
        bio: `${profession} living in ${city}. Values family, honesty and mutual respect.`,
        ...(assigned ? { assignedAdminId: assigned.id, assignedAdminName: assigned.name } : {}),
      },
      createdAt, updatedAt: createdAt,
    });
    const planId = n === 1 ? 'standard' : n > 2 && n % 5 === 3 && !draft ? pick(['basic', 'standard', 'special'], n) : 'free';
    memberships.push({ id: id(3, n + 1), userId, planId, status: 'active', canViewAllProfiles: planId !== 'free', startsAt: at(Math.min(20, n)), endsAt: planId === 'free' ? null : at(-160), createdAt: at(Math.min(20, n)) });
  }

  const proposal = (n: number, from: number, to: number, status: Proposal['status'], days: number): Proposal => ({
    id: id(4, n), fromUserId: profiles[from].userId, fromProfileId: profiles[from].id, toUserId: profiles[to].userId, toProfileId: profiles[to].id, status,
    message: 'Assalamu Alaikum. Our family liked this biodata and would like to talk further.', createdAt: at(days), updatedAt: at(days),
  });
  const payment = (n: number, member: number, planId: string, status: string, days: number, failureReason: string | null = null): AdminPayment => {
    const plan = (plansJson as MembershipPlan[]).find((item) => item.id === planId)!;
    const user = users.find((item) => item.id === profiles[member].userId)!;
    return {
      id: id(5, n), userId: user.id, userName: user.name ?? null, userEmail: user.email ?? null, userPhone: user.phone ?? null, planId, planName: plan.name, amountBdt: plan.priceBdt, provider: 'eps', status,
      invoice: `SAMPLE-${1000 + n}`, epsTransactionId: status === 'completed' ? `SAMPLETRX${n}` : null, financialEntity: status === 'completed' ? 'bKash' : null, payerAccount: null,
      failureReason, createdAt: at(days), completedAt: status === 'completed' ? at(days) : null,
    };
  };
  const site = (name: string) => `${import.meta.env.BASE_URL}home-v2/${name}`;
  const story = (n: number, coupleNames: string, location: string, image: string): SuccessStory => ({
    id: id(6, n), imageUrl: site(image), title: 'A new beginning', coupleNames, location, successDate: at(n * 40).slice(0, 10),
    story: 'Sample story: both families met through a counselor, talked with patience and decided together.', quote: 'We found respect, and then we found each other.',
    isActive: true, isPublished: true, sortOrder: n, publishedAt: at(n * 40), createdAt: at(n * 40), updatedAt: at(n * 40),
  });
  const review = (n: number, category: string, caption: string, mediaUrl: string | null): ReviewPost => ({
    id: id(7, n), authorId: ACCOUNT_IDS.superadmin, authorName: 'Shadikabbo.com', authorAvatar: null, authorRole: 'superadmin', title: null, caption, quote: null, category,
    mediaType: mediaUrl ? 'image' : 'none', mediaUrl, metadata: {}, isActive: true, isPublished: true, publishedAt: at(n * 3), likesCount: 20 + n * 7, commentsCount: 1, viewerLiked: false,
    comments: [{ id: id(8, n), reviewId: id(7, n), userId: profiles[n].userId, userName: profiles[n].name, userAvatar: null, userRole: 'user', comment: 'মাশাআল্লাহ, অনেক শুভকামনা।', createdAt: at(n), updatedAt: at(n) }],
    createdAt: at(n * 3), updatedAt: at(n * 3),
  });

  return {
    users, profiles, memberships,
    plans: structuredClone(plansJson) as MembershipPlan[],
    proposals: [proposal(1, 2, 1, 'pending', 1), proposal(2, 1, 4, 'pending', 2), proposal(3, 6, 1, 'accepted', 6), proposal(4, 1, 8, 'rejected', 9), proposal(5, 3, 0, 'pending', 1)],
    payments: [payment(1, 1, 'standard', 'completed', 5), payment(2, 3, 'basic', 'pending', 0.1), payment(3, 6, 'special', 'failed', 2, 'Sample: the customer closed the payment page'), payment(4, 7, 'basic', 'cancelled', 3)],
    stories: [story(1, 'Rafi & Nabila', 'Dhaka, Bangladesh', 'couple-bd.webp'), story(2, 'Tanvir & Sadia', 'Toronto, Canada', 'couple-ca.webp'), story(3, 'Imran & Maliha', 'London, United Kingdom', 'couple-uk.webp')],
    reviews: [
      review(1, 'Wedding Success', 'আলহামদুলিল্লাহ! দুই পরিবারের সম্মতিতে আরও একটি সুন্দর সম্পর্কের শুরু হলো। (নমুনা পোস্ট)', site('couple-bd.webp')),
      review(2, 'Client Review', 'The counselor listened to our family carefully and kept everything private. (Sample post)', null),
      review(3, 'Wedding Success', 'Two families, two countries, one beautiful evening. (Sample post)', site('couple-us.webp')),
    ],
    options: (optionRows as unknown as [string, string, string, string, string | null, string | null, Record<string, unknown> | null, number][]).map(
      ([optionId, categoryKey, value, label, groupKey, parentId, metadata, sortOrder]) => ({ id: optionId, categoryKey, value, label, groupKey, parentId, metadata, sortOrder, isActive: true, createdAt: at(90), updatedAt: at(90) })),
    notes: [],
    settings: structuredClone(settingsJson) as Record<string, unknown>,
  };
}
