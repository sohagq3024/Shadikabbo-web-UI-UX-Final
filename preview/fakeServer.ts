// Answers every /api request inside the browser with sample data. It never
// contacts the real website, database or payment gateway.
import type { AdminDashboardSummary, Me, Membership, Profile, ProfileFilterOptions, Proposal, PublicProfile, RegistrationOption, ReviewPost } from '@workspace/api-client-react';
import { installImages, setProfilePhotoLookup, storeUpload } from './images';
import { ACCOUNT_IDS, createDatabase, type Database } from './sampleData';
import { readRole, writeRole } from './session';

type Body = Record<string, any>;
class Problem extends Error { constructor(readonly status: number, message: string) { super(message); } }
const now = () => new Date().toISOString();
const newId = () => '00000000-0000-4000-9000-' + Math.random().toString(16).slice(2, 14).padEnd(12, '0');

let db: Database;
let revision = 1;

const currentUser = (): Me | null => {
  const role = readRole();
  if (role === 'visitor') return null;
  return db.users.find((user) => user.id === (ACCOUNT_IDS as Record<string, string>)[role] || user.id === role) ?? null;
};
const signedIn = () => { const user = currentUser(); if (!user) throw new Problem(401, 'Please sign in first.'); return user; };
const staff = () => { const user = signedIn(); if (user.role === 'user') throw new Problem(403, 'Staff only.'); return user; };
const found = <T,>(value: T | undefined, name: string): T => { if (value === undefined) throw new Problem(404, `${name} not found.`); return value; };
const profileOf = (userId: string) => db.profiles.find((profile) => profile.userId === userId);
const membershipOf = (userId: string): Membership => {
  let membership = db.memberships.find((item) => item.userId === userId);
  if (!membership) { membership = { id: newId(), userId, planId: 'free', status: 'active', canViewAllProfiles: false, startsAt: now(), endsAt: null, createdAt: now() }; db.memberships.push(membership); }
  return membership;
};
const session = () => { const user = currentUser(); return { user, csrfToken: user ? 'preview' : null, profile: user ? profileOf(user.id) ?? null : null }; };
const page = <T,>(items: T[], query: URLSearchParams) => {
  const number = Number(query.get('page')) || 1; const size = Number(query.get('pageSize')) || 20;
  return { items: items.slice((number - 1) * size, number * size), page: number, pageSize: size, total: items.length };
};
const update = <T extends object>(target: T, changes: object) => { Object.assign(target, changes, { updatedAt: now() }); revision++; return target; };

const PUBLIC_ANSWERS = ['height', 'education', 'highestDegree', 'jobType', 'permanentCountry', 'familyValues', 'bio', 'bioBangla', 'partnerOtherPreferences', 'partnerNotes'];
function publicCard(profile: Profile): PublicProfile {
  const { userId: _userId, dateOfBirth: _birth, missingRegistrationFields: _missing, ...card } = profile;
  const keys = profile.photoPrivacy === 'Public' ? [...PUBLIC_ANSWERS, 'avatar'] : PUBLIC_ANSWERS;
  return { ...card, registrationStatus: profile.registrationStatus ?? 'completed', payload: Object.fromEntries(keys.filter((key) => key in profile.payload).map((key) => [key, profile.payload[key]])) };
}
const publicProfiles = () => db.profiles.filter((profile) => profile.status === 'active' && profile.registrationStatus === 'completed');

function search(items: Profile[], query: URLSearchParams) {
  const same = (key: string, read: (profile: Profile) => unknown) => {
    const wanted = query.get(key)?.toLowerCase();
    if (wanted) items = items.filter((profile) => String(read(profile) ?? '').toLowerCase().includes(wanted));
  };
  const q = query.get('q')?.toLowerCase();
  if (q) items = items.filter((p) => [p.name, p.profileCode, p.profession, p.presentCity, p.presentCountry, p.payload.phone].join(' ').toLowerCase().includes(q));
  const gender = query.get('gender'); if (gender) items = items.filter((p) => p.gender === gender);
  same('country', (p) => p.presentCountry); same('city', (p) => p.presentCity); same('profession', (p) => p.profession);
  same('religion', (p) => p.religion); same('maritalStatus', (p) => p.maritalStatus); same('height', (p) => p.payload.height);
  same('jobType', (p) => p.payload.jobType); same('qualification', (p) => p.payload.highestDegree);
  same('permanentCountry', (p) => p.payload.permanentCountry); same('permanentCity', (p) => p.payload.permanentDistrict);
  const min = Number(query.get('minAge')); if (min) items = items.filter((p) => (p.age ?? 0) >= min);
  const max = Number(query.get('maxAge')); if (max) items = items.filter((p) => (p.age ?? 0) <= max);
  const scope = query.get('assignedScope');
  if (scope === 'assigned') items = items.filter((p) => p.payload.assignedAdminId);
  if (scope === 'unassigned') items = items.filter((p) => !p.payload.assignedAdminId);
  if (scope === 'mine') items = items.filter((p) => p.payload.assignedAdminId === currentUser()?.id);
  if (query.get('completedOnly') === 'true') items = items.filter((p) => p.registrationStatus === 'completed');
  return items;
}
function filterOptions(items: Profile[]): ProfileFilterOptions {
  const list = (read: (profile: Profile) => unknown) => [...new Set(items.map(read).filter(Boolean).map(String))].sort();
  return {
    ages: [...new Set(items.map((p) => p.age ?? 0).filter(Boolean))].sort((a, b) => a - b), genders: list((p) => p.gender), heights: list((p) => p.payload.height), jobTypes: list((p) => p.payload.jobType),
    professions: list((p) => p.profession), qualifications: list((p) => p.payload.highestDegree), religions: list((p) => p.religion), presentCountries: list((p) => p.presentCountry), presentCities: list((p) => p.presentCity),
    permanentCountries: list((p) => p.payload.permanentCountry), permanentCities: list((p) => p.payload.permanentDistrict), maritalStatuses: list((p) => p.maritalStatus),
  };
}
const isPaid = (profile: Profile) => membershipOf(profile.userId).planId !== 'free';
function summary(): AdminDashboardSummary {
  const done = db.profiles.filter((p) => p.registrationStatus === 'completed'); const me = currentUser();
  const day = (value: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(value);
  return {
    totalProfiles: db.profiles.length, completedProfiles: done.length, freeProfiles: done.filter((p) => !isPaid(p)).length, paidUsers: db.profiles.filter(isPaid).length,
    pendingProfiles: db.profiles.length - done.length, assignedProfiles: db.profiles.filter((p) => p.payload.assignedAdminId).length, unassignedProfiles: db.profiles.filter((p) => !p.payload.assignedAdminId).length,
    verifiedProfiles: db.profiles.filter((p) => p.isVerified).length, staffAccounts: db.users.filter((u) => u.role !== 'user').length, currentStaffAssignedProfiles: db.profiles.filter((p) => p.payload.assignedAdminId === me?.id).length,
    registrationTrend: Array.from({ length: 10 }, (_, index) => {
      const date = new Date(Date.now() - (9 - index) * 86_400_000);
      return { date: day(date), label: new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric' }).format(date), count: db.profiles.filter((p) => day(new Date(p.createdAt)) === day(date)).length };
    }),
  };
}
function saveProfile(profile: Profile, body: Body) {
  const { payload, expectedUpdatedAt: _expected, ...fields } = body;
  return update(profile, { ...fields, payload: { ...profile.payload, ...payload } });
}
const withCards = (proposal: Proposal) => {
  const card = (profileId: string) => { const profile = db.profiles.find((item) => item.id === profileId); return profile ? publicCard(profile) : null; };
  return { ...proposal, fromProfile: card(proposal.fromProfileId), toProfile: card(proposal.toProfileId) };
};
function quota() {
  const user = signedIn(); const membership = membershipOf(user.id); const plan = db.plans.find((item) => item.id === membership.planId); const active = membership.planId !== 'free';
  const sent = db.proposals.filter((item) => item.fromUserId === user.id); const today = sent.filter((item) => item.createdAt.slice(0, 10) === now().slice(0, 10)).length;
  const limit = active ? plan?.proposalLimit ?? null : 0; const daily = active ? plan?.dailyProposalLimit ?? 0 : 0;
  return { active, planId: membership.planId, periodLimit: limit, periodUsed: sent.length, periodRemaining: limit === null ? null : Math.max(0, limit - sent.length), dailyLimit: daily, dailyUsed: today, dailyRemaining: Math.max(0, daily - today), dailyResetsAt: new Date(Date.now() + 43_200_000).toISOString(), periodEndsAt: membership.endsAt ?? null };
}
const optionList = (query: URLSearchParams) => {
  const category = query.get('category'); const items = db.options.filter((item) => !category || item.categoryKey === category);
  const grouped: Record<string, RegistrationOption[]> = {}; for (const item of items) (grouped[item.categoryKey] ??= []).push(item);
  return { items, grouped };
};
function setPlan(userId: string, planId: string, canViewAllProfiles = planId !== 'free') {
  const months = db.plans.find((plan) => plan.id === planId)?.durationMonths ?? 0;
  revision++;
  return Object.assign(membershipOf(userId), { planId, canViewAllProfiles, startsAt: now(), endsAt: months ? new Date(Date.now() + months * 30 * 86_400_000).toISOString() : null });
}

type Handler = (context: { id: string; query: URLSearchParams; body: Body }) => unknown;
const user = (userId: string) => found(db.users.find((item) => item.id === userId), 'User');
const review = (reviewId: string) => found(db.reviews.find((item) => item.id === reviewId), 'Review');
const like = (liked: boolean): Handler => ({ id }) => { signedIn(); const post = review(id); if (post.viewerLiked !== liked) { post.viewerLiked = liked; post.likesCount += liked ? 1 : -1; } return post; };

// ":id" in a path matches one segment.
const routes: Record<string, Handler> = {
  'GET /auth/session': session,
  'POST /auth/login': ({ body }) => {
    const email = String(body.email || '').toLowerCase();
    const match = db.users.find((item) => item.email === email);
    // Any other address signs in as the sample free member, so the form can be tried.
    const known = Object.entries(ACCOUNT_IDS).find(([, value]) => value === match?.id)?.[0];
    writeRole(known ?? match?.id ?? 'free'); return session();
  },
  'POST /auth/register': ({ body }) => {
    const created: Me = { id: newId(), clerkId: '', email: body.email, name: body.name, phone: body.phone, imageUrl: null, role: 'user', status: 'active', createdAt: now() };
    db.users.push(created); revision++; writeRole(created.id); return session();
  },
  'POST /auth/logout': () => { writeRole('visitor'); return null; },
  'GET /me': signedIn,
  'GET /me/profile': () => found(profileOf(signedIn().id), 'Profile'),
  'GET /me/profile-views': () => ({ total: 128, last7Days: 17 }),
  'GET /me/proposal-quota': quota,
  'PUT /me/registration-draft': ({ body }) => {
    const me = signedIn(); let profile = profileOf(me.id);
    if (!profile) {
      profile = { id: newId(), userId: me.id, profileCode: `SK-S${1001 + db.profiles.length}`, name: body.name, isVerified: false, isFeatured: false, photoPrivacy: 'Public', status: 'pending', registrationStatus: 'draft', missingRegistrationFields: [], payload: {}, createdAt: now(), updatedAt: now() };
      db.profiles.unshift(profile);
    }
    return saveProfile(profile, body);
  },
  'POST /profiles/:id/complete-registration': ({ id }) => update(found(db.profiles.find((item) => item.id === id), 'Profile'), { registrationStatus: 'completed', missingRegistrationFields: [] }),
  'PATCH /profiles/:id': ({ id, body }) => { signedIn(); return saveProfile(found(db.profiles.find((item) => item.id === id), 'Profile'), body); },
  'GET /profiles/:id/member-view': ({ id }) => { signedIn(); const profile = found(db.profiles.find((item) => item.id === id), 'Profile'); const { phone: _phone, email: _email, ...payload } = profile.payload; return { ...publicCard(profile), manualMatchmakingOnly: false, payload }; },
  'GET /public/profiles': ({ query }) => { const result = page(search(publicProfiles(), query), query); return { ...result, items: result.items.map(publicCard) }; },
  'GET /member/profiles': ({ query }) => { signedIn(); const result = page(search(publicProfiles(), query), query); return { ...result, items: result.items.map(publicCard) }; },
  'GET /public/profile-filter-options': () => filterOptions(publicProfiles()),
  'GET /member/profile-filter-options': () => filterOptions(publicProfiles()),
  'GET /admin/profile-filter-options': () => filterOptions(db.profiles),
  'GET /site-settings': () => db.settings,
  'PATCH /site-settings': ({ body }) => { staff(); return Object.assign(db.settings, body); },
  'GET /membership/plans': () => db.plans.filter((plan) => plan.isActive),
  'GET /membership/current': () => membershipOf(signedIn().id),
  'GET /payments/eps/status': () => ({ enabled: true, environment: 'live' }),
  'POST /payments/eps/create': ({ body }) => { setPlan(signedIn().id, body.planId); return { checkoutUrl: '/account?payment=success&invoice=SAMPLE' }; },
  'GET /proposals': ({ query }) => { const me = signedIn(); const result = page(db.proposals.filter((item) => item.fromUserId === me.id || item.toUserId === me.id), query); return { ...result, items: result.items.map(withCards) }; },
  'POST /proposals': ({ body }) => {
    const me = signedIn(); const mine = found(profileOf(me.id), 'Your profile'); const other = found(db.profiles.find((item) => item.id === body.toProfileId), 'Profile');
    if (!quota().active) throw new Problem(403, 'A paid membership is needed to send proposals.');
    const created: Proposal = { id: newId(), fromUserId: me.id, fromProfileId: mine.id, toUserId: other.userId, toProfileId: other.id, status: 'pending', message: body.message, createdAt: now(), updatedAt: now() };
    db.proposals.unshift(created); return withCards(created);
  },
  'PATCH /proposals/:id/status': ({ id, body }) => withCards(update(found(db.proposals.find((item) => item.id === id), 'Proposal'), { status: body.status })),
  'GET /public/success-stories': () => db.stories.filter((item) => item.isPublished && item.isActive),
  'GET /admin/success-stories': () => db.stories,
  'POST /admin/success-stories': ({ body }) => { const created = { id: newId(), coupleNames: '', story: '', isActive: true, isPublished: false, sortOrder: 0, ...body, createdAt: now(), updatedAt: now() }; db.stories.unshift(created); return created; },
  'PATCH /admin/success-stories/:id': ({ id, body }) => update(found(db.stories.find((item) => item.id === id), 'Story'), body),
  'DELETE /admin/success-stories/:id': ({ id }) => { db.stories = db.stories.filter((item) => item.id !== id); return null; },
  'GET /reviews': ({ query }) => page(db.reviews.filter((item) => item.isPublished), query),
  'POST /reviews/:id/comments': ({ id, body }) => { const me = signedIn(); const post = review(id); const created = { id: newId(), reviewId: id, userId: me.id, userName: me.name, userAvatar: null, userRole: me.role, comment: body.comment, createdAt: now(), updatedAt: now() }; post.comments.push(created); post.commentsCount++; return created; },
  'POST /reviews/:id/like': like(true),
  'DELETE /reviews/:id/like': like(false),
  'POST /admin/reviews': ({ body }) => { const me = staff(); const created: ReviewPost = { id: newId(), authorId: me.id, authorName: me.name, authorAvatar: null, authorRole: me.role, caption: '', category: 'Client Review', mediaType: 'none', metadata: {}, isActive: true, isPublished: true, likesCount: 0, commentsCount: 0, viewerLiked: false, comments: [], ...body, publishedAt: now(), createdAt: now(), updatedAt: now() }; db.reviews.unshift(created); return created; },
  'PATCH /admin/reviews/:id': ({ id, body }) => update(review(id), body),
  'DELETE /admin/reviews/:id': ({ id }) => { db.reviews = db.reviews.filter((item) => item.id !== id); return null; },
  'GET /registration-options': ({ query }) => optionList(query),
  'GET /admin/registration-options': ({ query }) => optionList(query),
  'POST /admin/registration-options': ({ body }) => { const created = { id: newId(), categoryKey: '', value: '', label: '', sortOrder: 0, isActive: true, ...body, createdAt: now(), updatedAt: now() }; db.options.push(created); return created; },
  'PATCH /admin/registration-options/:id': ({ id, body }) => update(found(db.options.find((item) => item.id === id), 'Option'), body),
  'DELETE /admin/registration-options/:id': ({ id }) => { db.options = db.options.filter((item) => item.id !== id); return null; },
  'GET /notifications/push/config': () => ({ enabled: false, publicKey: null }),
  'GET /notifications/push/status': () => ({ enabled: false, subscribed: false }),
  'POST /notifications/push/subscriptions': () => ({ enabled: false, subscribed: false }),
  'POST /notifications/push/unsubscribe': () => ({ enabled: false, subscribed: false }),
  'POST /storage/uploads/request-url': ({ body }) => { const file = crypto.randomUUID?.() ?? newId(); return { uploadURL: `/api/preview-upload/${file}`, objectPath: `/objects/uploads/${file}`, metadata: { name: body.name, size: body.size, contentType: body.contentType } }; },
  // Staff
  'GET /admin/revision': () => { staff(); return { users: `${revision}`, profiles: `${revision}`, payments: `${revision}` }; },
  'GET /admin/dashboard-summary': () => { staff(); return summary(); },
  'GET /admin/snapshot/users': () => { staff(); return { items: db.users.map((item) => ({ ...item, membershipPlan: membershipOf(item.id).planId })) }; },
  'GET /admin/snapshot/profiles': () => { staff(); return { items: db.profiles }; },
  'GET /admin/users': ({ query }) => { staff(); return page(db.users.map((item) => ({ ...item, membershipPlan: membershipOf(item.id).planId })), query); },
  'GET /admin/profiles': ({ query }) => { staff(); return page(search(db.profiles, query), query); },
  'DELETE /admin/profiles/:id': ({ id }) => { staff(); db.profiles = db.profiles.filter((item) => item.id !== id); revision++; return null; },
  'GET /admin/paid-users': ({ query }) => {
    staff(); const q = query.get('q')?.toLowerCase() || '';
    return page(db.profiles.filter(isPaid).map((profile) => { const account = user(profile.userId); const membership = membershipOf(account.id); return { id: account.id, name: account.name, email: account.email, phone: account.phone, profileCode: profile.profileCode, createdAt: account.createdAt, membershipId: membership.id, planId: membership.planId, startsAt: membership.startsAt, endsAt: membership.endsAt, canViewAllProfiles: membership.canViewAllProfiles, grantType: db.payments.some((item) => item.userId === account.id && item.status === 'completed') ? 'payment' : 'manual' }; }).filter((item) => JSON.stringify(item).toLowerCase().includes(q)), query);
  },
  'GET /admin/payments': ({ query }) => { staff(); const q = query.get('q')?.toLowerCase() || ''; const status = query.get('status'); return db.payments.filter((item) => (!status || item.status === status) && JSON.stringify(item).toLowerCase().includes(q)); },
  'POST /admin/payments/:id/recheck': ({ id }) => { staff(); return { outcome: found(db.payments.find((item) => item.id === id), 'Payment').status === 'completed' ? 'already_completed' : 'pending', transactionStatus: null }; },
  'GET /admin/membership/plans': () => db.plans,
  'PATCH /admin/membership/plans/:id': ({ id, body }) => Object.assign(found(db.plans.find((item) => item.id === id), 'Plan'), body),
  'GET /admin/my-assignments/notes': () => ({ items: db.notes }),
  'PUT /admin/profiles/:id/my-note': ({ id, body }) => { db.notes = db.notes.filter((item) => item.profileId !== id); const note = { profileId: id, note: body.note, updatedAt: now() }; db.notes.push(note); return note; },
  'POST /admin/accounts': ({ body }) => { staff(); const { password: _password, ...fields } = body; const created = { id: newId(), clerkId: '', status: 'active', ...fields, createdAt: now() } as Me; db.users.push(created); revision++; return created; },
  'PATCH /admin/accounts/:id': ({ id, body }) => { staff(); const { password: _password, ...fields } = body; revision++; return Object.assign(user(id), fields); },
  'POST /admin/users/:id/password': ({ id }) => { staff(); return user(id); },
  'PATCH /admin/users/:id/role': ({ id, body }) => { staff(); revision++; return Object.assign(user(id), { role: body.role }); },
  'PATCH /admin/users/:id/status': ({ id, body }) => { staff(); revision++; return Object.assign(user(id), { status: body.status }); },
  'PATCH /admin/users/:id/membership': ({ id, body }) => { staff(); return setPlan(id, body.planId); },
  'POST /admin/users/:id/transfer-to-paid': ({ id, body }) => { staff(); return setPlan(id, body.planId, body.canViewAllProfiles); },
  'PATCH /admin/users/:id/profile/status': ({ id, body }) => { staff(); return update(found(profileOf(id), 'Profile'), { status: body.status }); },
  'POST /admin/users/:id/assign-to-me': ({ id }) => { const me = staff(); const profile = found(profileOf(id), 'Profile'); return update(profile, { payload: { ...profile.payload, assignedAdminId: me.id, assignedAdminName: me.name } }); },
};
const table = Object.entries(routes).map(([key, handler]) => {
  const [method, path] = key.split(' ');
  return { method, pattern: new RegExp(`^${path.replace(':id', '([^/]+)')}$`), handler };
});

async function answer(request: Request): Promise<Response> {
  const url = new URL(request.url); const path = url.pathname.replace(/^\/api/, '');
  const upload = /^\/preview-upload\/([\w-]+)$/.exec(path);
  if (upload) { storeUpload(upload[1], await request.blob()); return new Response(null, { status: 200 }); }
  const reply = (status: number, value: unknown) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
  for (const route of table) {
    const match = route.method === request.method ? route.pattern.exec(path) : null;
    if (!match) continue;
    try {
      const text = request.method === 'GET' ? '' : await request.text();
      const value = route.handler({ id: decodeURIComponent(match[1] || ''), query: url.searchParams, body: text ? JSON.parse(text) : {} });
      return value === null ? new Response(null, { status: 204 }) : reply(200, value);
    } catch (error) {
      if (error instanceof Problem) return reply(error.status, { error: error.message });
      throw error;
    }
  }
  console.warn(`[preview] No sample answer for ${request.method} ${path}`);
  return reply(404, { error: 'This action is not available in the preview.' });
}

export function installFakeServer() {
  db = createDatabase();
  installImages();
  setProfilePhotoLookup((profileId, imageKey) => {
    const payload = db.profiles.find((profile) => profile.id === profileId)?.payload;
    const value = imageKey === 'avatar' ? payload?.avatarObjectPath || payload?.avatar : (payload?.galleryImages as string[] | undefined)?.[Number(imageKey.split('-')[1])];
    return typeof value === 'string' && value.startsWith('/objects/') ? `/api/storage${value}` : value;
  });
  const realFetch = window.fetch.bind(window);
  const previewFetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
    return answer(input instanceof Request ? new Request(input, init) : new Request(url, init));
  };
  // Some hosts expose fetch as a getter-only property, so define it instead of assigning.
  Object.defineProperty(window, 'fetch', { configurable: true, writable: true, value: previewFetch });
  // A service worker would keep old previews alive.
  if ('serviceWorker' in navigator) {
    try { Object.defineProperty(navigator.serviceWorker, 'register', { configurable: true, value: () => new Promise(() => undefined) }); } catch { /* not allowed here */ }
  }
}
