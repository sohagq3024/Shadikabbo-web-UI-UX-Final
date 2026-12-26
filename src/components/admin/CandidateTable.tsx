import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, MoreVertical, Eye, UserCheck, UserMinus, ArrowRightCircle, Trash2, Loader2, RefreshCw, KeyRound, Crown, X, CheckCircle2, EyeOff } from 'lucide-react';
import type { MatrimonialProfile, UserAccount } from '../../types';
import { getProfileCompletion } from '../../utils/profileCompletion';
import { formatDhaka, inDateRange, sortNewest } from '../../utils/adminProfiles';
import { ThumbAvatar } from '../common/ThumbAvatar';
import { SearchableSelect } from '../common/SearchableSelect';
import { PhoneWithCountryFlag } from '../common/PhoneWithCountryFlag';
import { CandidateLoginReset } from './CandidateLoginReset';
import { ProfileCompletionIndicator } from './ProfileCompletionIndicator';
import { ApprovalBadge, approvalOf, type Approval } from './ApprovalBadge';
import { getListAdminMembershipPlansQueryKey, useListAdminMembershipPlans } from '@workspace/api-client-react';

const PAGE = 25;
export interface CandidateTableProps {
  rows: MatrimonialProfile[];
  mode: 'pending' | 'free';
  /** Every staff account (active or not) so inactive assignees remain filterable. */
  counselors: UserAccount[];
  isRefreshing: boolean;
  transferringId: string | null;
  deletingId: string | null;
  canDelete: boolean;
  onRefresh: () => void;
  onEdit: (p: MatrimonialProfile) => void;
  onAssign: (p: MatrimonialProfile) => void;
  onUnassign: (p: MatrimonialProfile) => void;
  onTransfer?: (p: MatrimonialProfile) => void;
  onDelete: (p: MatrimonialProfile) => void;
  canManageMembership?: boolean;
  membershipPlanByUser?: Record<string, UserAccount['membershipPlan']>;
  onTransferToPaid?: (userId: string, planId: UserAccount['membershipPlan'], canViewAllProfiles: boolean) => Promise<void>;
  /** Super admin: show or hide a completed biodata on the public website. */
  onSetApproval?: (profile: MatrimonialProfile, status: 'active' | 'rejected') => Promise<void>;
  /** Normal-admin mode: unassigned rows can only be claimed; no reassign, unassign, delete or login reset. */
  claim?: { busyId: string | null; currentAdminId: string; onClaim: (p: MatrimonialProfile) => void };
}

const Avatar: React.FC<{ p: MatrimonialProfile }> = ({ p }) => <ThumbAvatar src={p.avatar} name={p.name} size={32} />;

export const CandidateTable: React.FC<CandidateTableProps> = (props) => {
  const { rows, mode, counselors, isRefreshing, transferringId, deletingId, canDelete, claim } = props;
  const [q, setQ] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [counselor, setCounselor] = useState('all');
  const [approval, setApproval] = useState<'all' | Approval>('all');
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<{ id: string; top: number; right: number; trigger: HTMLElement } | null>(null);
  const [resetProfile, setResetProfile] = useState<MatrimonialProfile | null>(null);
  const [membershipTarget, setMembershipTarget] = useState<MatrimonialProfile | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<UserAccount['membershipPlan']>('basic');
  const [canViewAllProfiles, setCanViewAllProfiles] = useState(true);
  const [membershipError, setMembershipError] = useState('');
  const [isAssigningMembership, setIsAssigningMembership] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isPending = mode === 'pending';
  const showApproval = !isPending && Boolean(props.onSetApproval);
  const approvalCounts = useMemo(() => {
    const counts = { approved: 0, waiting: 0, hidden: 0 };
    for (const row of rows) counts[approvalOf(row)]++;
    return counts;
  }, [rows]);
  const membershipPlansQuery = useListAdminMembershipPlans({
    query: {
      queryKey: getListAdminMembershipPlansQueryKey(),
      enabled: Boolean(props.canManageMembership && mode === 'free'),
    },
  });
  const availableMembershipPlans = membershipPlansQuery.data?.filter((plan) => plan.isActive && plan.id !== 'free') ?? [];
  const currentMembershipPlan = membershipTarget
    ? props.membershipPlanByUser?.[membershipTarget.userId] ?? 'free'
    : 'free';

  useEffect(() => {
    if (!membershipTarget) return;
    const preferredPlan = currentMembershipPlan !== 'free'
      ? currentMembershipPlan
      : availableMembershipPlans.find((plan) => plan.id !== 'free')?.id;
    setSelectedPlanId((preferredPlan || availableMembershipPlans[0]?.id || 'basic') as UserAccount['membershipPlan']);
    setMembershipError('');
  }, [membershipTarget, membershipPlansQuery.data, currentMembershipPlan]);

  useEffect(() => {
    if (membershipTarget) setCanViewAllProfiles(true);
  }, [membershipTarget]);

  const filterOptions = useMemo(() => {
    const known = new Map(counselors.map((c) => [c.id, c.name + (c.status === 'active' ? '' : ' (inactive)')]));
    rows.forEach((r) => { if (r.assignedAdminId && !known.has(r.assignedAdminId)) known.set(r.assignedAdminId, `${r.assignedAdminName || 'Former counselor'} (inactive)`); });
    return Array.from(known.entries());
  }, [counselors, rows]);

  const newestRows = useMemo(() => sortNewest(rows), [rows]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return newestRows.filter((p) => {
      if (s && !`${p.name} ${p.profileId} ${p.phone || ''}`.toLowerCase().includes(s)) return false;
      if (!inDateRange(p, start, end)) return false;
      if (showApproval && approval !== 'all' && approvalOf(p) !== approval) return false;
      if (counselor === 'unassigned') return !p.assignedAdminId;
      if (counselor !== 'all') return p.assignedAdminId === counselor;
      return true;
    });
  }, [newestRows, q, start, end, counselor, approval, showApproval]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * PAGE, cur * PAGE);
  useEffect(() => { setPage(1); }, [q, start, end, counselor, approval]);

  const closeMenu = (restore = true) => { const t = menu?.trigger; setMenu(null); if (restore) t?.focus(); };
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || menu.trigger.contains(t)) return;
      setMenu(null);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc); window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [menu]);
  // Flip above the trigger / clamp so bottom rows are never cut off.
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!menu || !el) return;
    const h = el.offsetHeight;
    const r = menu.trigger.getBoundingClientRect();
    const below = r.bottom + 4;
    el.style.top = `${below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 4) : below}px`;
    el.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus();
  }, [menu]);
  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    if (e.key === 'Home') { e.preventDefault(); items[0]?.focus(); }
    if (e.key === 'End') { e.preventDefault(); items[items.length - 1]?.focus(); }
    if (e.key === 'Tab') closeMenu(false);
  };

  const active = menu ? slice.find((p) => p.id === menu.id) : undefined;
  const handleApplyMembership = async () => {
    if (!membershipTarget || !props.onTransferToPaid) return;
    setMembershipError('');
    setIsAssigningMembership(true);
    try {
      await props.onTransferToPaid(membershipTarget.userId, selectedPlanId, canViewAllProfiles);
      setMembershipTarget(null);
    } catch (error) {
      setMembershipError(error instanceof Error ? error.message : 'Could not change this membership. Please try again.');
    } finally {
      setIsAssigningMembership(false);
    }
  };
  const inp = 'rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800';
  const item = 'flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-xs font-semibold hover:bg-slate-50 focus:bg-slate-100 focus:outline-none disabled:opacity-40 md:min-h-0 md:py-2';

  const openMenu = (p: MatrimonialProfile, e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMenu(menu?.id === p.id ? null : { id: p.id, top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right), trigger: e.currentTarget });
  };
  const actionBtn = (p: MatrimonialProfile) => (
    <button type="button" aria-label={`Actions for ${p.name}`} aria-haspopup="menu" aria-expanded={menu?.id === p.id} data-testid={`actions-${p.id}`} onClick={(e) => openMenu(p, e)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"><MoreVertical className="h-4 w-4" /></button>
  );
  const counselorCell = (p: MatrimonialProfile) => {
    const assignedName = counselors.find((person) => person.id === p.assignedAdminId)?.name || p.assignedAdminName || 'Assigned';
    if (claim) {
      if (p.assignedAdminId) return <span className={`rounded-md px-2 py-1 font-medium ${p.assignedAdminId === claim.currentAdminId ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-700'}`}>{p.assignedAdminId === claim.currentAdminId ? 'Assigned to me' : assignedName}</span>;
      return <button type="button" disabled={claim.busyId === p.id} onClick={() => claim.onClaim(p)} className="min-h-11 rounded-md bg-[#1f2687] px-3 py-2 font-bold text-white disabled:opacity-50 md:min-h-0 md:px-2 md:py-1">{claim.busyId === p.id ? 'Assigning...' : 'Assign to me'}</button>;
    }
    return (
      <button type="button" onClick={() => props.onAssign(p)} className={`min-h-11 rounded-md border px-3 py-2 text-xs font-medium md:min-h-0 md:px-2 md:py-1 ${p.assignedAdminId ? 'border-slate-200 bg-slate-50 text-slate-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
        {p.assignedAdminId ? assignedName : 'Unassigned'}
      </button>
    );
  };
  const when = (p: MatrimonialProfile) => {
    const dt = formatDhaka(p);
    return <><div className="font-semibold text-slate-800">{dt.date}{dt.time ? `, ${dt.time}` : ''}</div><div className="text-[10px] text-slate-500">{dt.weekday}</div></>;
  };
  const nameCell = (p: MatrimonialProfile) => (
    <button type="button" onClick={() => props.onEdit(p)} className="flex w-full items-center gap-2 text-left"><Avatar p={p} /><div className="min-w-0"><div className="truncate font-semibold text-slate-900">{p.name || 'Unnamed'}</div><div className="font-mono text-[10px] text-[#D91B2B]">{p.profileId}</div></div></button>
  );
  const comp = (p: MatrimonialProfile) => { const c = getProfileCompletion(p as unknown as Record<string, unknown>); return <ProfileCompletionIndicator stars={c.stars} percentage={c.percentage} />; };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-2.5 sm:p-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-[160px] flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID or phone" className={`${inp} w-full pl-8`} />
        </div>
        <label className="text-[10px] font-semibold text-slate-500">From<input type="date" value={start} max={end || undefined} onChange={(e) => setStart(e.target.value)} className={`${inp} mt-0.5 block`} /></label>
        <label className="text-[10px] font-semibold text-slate-500">To<input type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} className={`${inp} mt-0.5 block`} /></label>
        <SearchableSelect
          value={counselor}
          onChange={setCounselor}
          options={[
            { value: 'all', label: 'All counselors' },
            { value: 'unassigned', label: 'Unassigned' },
            ...filterOptions.map(([id, name]) => ({ value: id, label: name })),
          ]}
          placeholder="All counselors"
          searchPlaceholder="Search counselor…"
          aria-label="Counselor filter"
          className="min-w-[12rem]"
          inputClassName="!rounded-md !py-2"
        />
        <button type="button" onClick={props.onRefresh} disabled={isRefreshing} className="inline-flex items-center gap-1 rounded-lg bg-[#1f2687] px-3 py-2 text-xs font-bold text-white disabled:opacity-60">
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />Refresh
        </button>
      </div>

      {showApproval && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by website approval">
          {([
            ['all', `All (${rows.length})`],
            ['waiting', `Waiting approval (${approvalCounts.waiting})`],
            ['approved', `On website (${approvalCounts.approved})`],
            ['hidden', `Hidden (${approvalCounts.hidden})`],
          ] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={approval === value} data-testid={`approval-filter-${value}`} onClick={() => setApproval(value)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${approval === value ? 'border-[#1f2687] bg-[#1f2687] text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{label}</button>
          ))}
        </div>
      )}

      {/* Mobile: cards */}
      <div className="space-y-2 md:hidden">
        {slice.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No candidates match the current search or filters.</p>}
        {slice.map((p, i) => (
          <div key={p.id} className="rounded-lg border border-slate-200 p-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2"><span className="font-mono text-[10px] text-slate-400">#{(cur - 1) * PAGE + i + 1}</span>{nameCell(p)}</div>
              {actionBtn(p)}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
              <div><span className="block text-[10px] text-slate-400">Date &amp; Time</span>{when(p)}</div>
              <div>
                <span className="block text-[10px] text-slate-400">Gender / Phone</span>
                <span className="inline-flex flex-wrap items-center gap-1">{p.gender || '-'} · <PhoneWithCountryFlag phone={p.phone} countryCode={p.countryCode} emptyLabel="-" /></span>
              </div>
              {isPending && <div><span className="block text-[10px] text-slate-400">Completion</span>{comp(p)}</div>}
              <div><span className="block text-[10px] text-slate-400">Counselor</span>{counselorCell(p)}</div>
              {showApproval && <div><span className="block text-[10px] text-slate-400">Website</span><ApprovalBadge profile={p} /></div>}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: dense table */}
      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 md:block">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#1f2687] text-[11px] font-bold uppercase tracking-wide text-white">
            <tr>
              <th className="w-12 px-3 py-2.5">No</th>
              <th className="px-3 py-2.5">Date &amp; Time</th>
              <th className="px-3 py-2.5">Name</th>
              <th className="px-3 py-2.5">Gender</th>
              <th className="px-3 py-2.5">Phone</th>
              {isPending && <th className="px-3 py-2.5">Completion</th>}
              <th className="px-3 py-2.5">Counselor</th>
              {showApproval && <th className="px-3 py-2.5">Website</th>}
              <th className="w-14 px-3 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {slice.length === 0 ? (
              <tr><td colSpan={isPending || showApproval ? 8 : 7} className="px-3 py-10 text-center text-slate-500">No candidates match the current search or filters.</td></tr>
            ) : slice.map((p, i) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-mono text-slate-500">{(cur - 1) * PAGE + i + 1}</td>
                <td className="whitespace-nowrap px-3 py-2">{when(p)}</td>
                <td className="px-3 py-2">{nameCell(p)}</td>
                <td className="px-3 py-2 text-slate-700">{p.gender || '-'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                  <PhoneWithCountryFlag phone={p.phone} countryCode={p.countryCode} emptyLabel="-" />
                </td>
                {isPending && <td className="whitespace-nowrap px-3 py-2">{comp(p)}</td>}
                <td className="whitespace-nowrap px-3 py-2">{counselorCell(p)}</td>
                {showApproval && <td className="whitespace-nowrap px-3 py-2"><ApprovalBadge profile={p} /></td>}
                <td className="px-3 py-2 text-right">{actionBtn(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>{filtered.length} of {rows.length} shown</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="rounded border border-slate-200 px-2 py-1 font-semibold disabled:opacity-40">Prev</button>
          <span>Page {cur} / {pages}</span>
          <button type="button" disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="rounded border border-slate-200 px-2 py-1 font-semibold disabled:opacity-40">Next</button>
        </div>
      </div>

      {menu && active && createPortal(
        <>
          <div ref={menuRef} role="menu" aria-label="Candidate actions" onKeyDown={onMenuKey} style={{ top: menu.top, right: menu.right }} className="fixed z-50 w-52 max-w-[calc(100vw-1rem)] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            <button role="menuitem" type="button" onClick={() => { closeMenu(false); props.onEdit(active); }} className={`${item} text-slate-700`}><Eye className="h-3.5 w-3.5" />{claim ? 'View profile' : 'View / edit profile'}</button>
            {!claim && <button role="menuitem" type="button" onClick={() => { closeMenu(false); props.onAssign(active); }} className={`${item} text-slate-700`}><UserCheck className="h-3.5 w-3.5" />Change counselor</button>}
            {!claim && active.assignedAdminId && <button role="menuitem" type="button" onClick={() => { closeMenu(false); props.onUnassign(active); }} className={`${item} text-slate-700`}><UserMinus className="h-3.5 w-3.5" />Unassign</button>}
            {!claim && <button role="menuitem" type="button" onClick={() => { closeMenu(false); setResetProfile(active); }} className={`${item} text-slate-700`}><KeyRound className="h-3.5 w-3.5" />Reset login</button>}
            {showApproval && approvalOf(active) !== 'approved' && (
              <button role="menuitem" type="button" data-testid={`approve-${active.id}`} onClick={() => { closeMenu(false); void props.onSetApproval?.(active, 'active'); }} className={`${item} text-emerald-700`}><CheckCircle2 className="h-3.5 w-3.5" />Approve for website</button>
            )}
            {showApproval && approvalOf(active) !== 'hidden' && (
              <button role="menuitem" type="button" data-testid={`hide-${active.id}`} onClick={() => { closeMenu(false); void props.onSetApproval?.(active, 'rejected'); }} className={`${item} text-rose-700`}><EyeOff className="h-3.5 w-3.5" />Hide from website</button>
            )}
            {mode === 'free' && props.canManageMembership && props.onTransferToPaid && (
              <button
                role="menuitem"
                type="button"
                data-testid={`change-membership-${active.userId}`}
                onClick={() => { closeMenu(false); setMembershipTarget(active); }}
                className={`${item} text-[#1f2687]`}
              >
                <Crown className="h-3.5 w-3.5" />
                Transfer to paid user
              </button>
            )}
            {isPending && props.onTransfer && (() => {
              const missing = active.missingRegistrationFields ?? [];
              return (
                <button role="menuitem" type="button" onClick={() => { closeMenu(false); props.onTransfer?.(active); }} disabled={missing.length > 0 || transferringId !== null} title={missing.length ? `Required before transfer: ${missing.join(', ')}` : 'Transfer to Free user'} data-testid={`transfer-candidate-${active.id}`} className={`${item} text-[#D91B2B]`}>
                  {transferringId === active.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRightCircle className="h-3.5 w-3.5" />}Transfer to Free user</button>
              );
            })()}
            {isPending && !claim && (
              <button role="menuitem" type="button" onClick={() => { closeMenu(false); props.onDelete(active); }} disabled={deletingId !== null || !canDelete} data-testid={`delete-pending-candidate-${active.id}`} className={`${item} text-rose-700`}>
                {deletingId === active.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}Delete pending profile</button>
            )}
          </div>
        </>, document.body)}
      {resetProfile && <CandidateLoginReset profile={resetProfile} open hideTrigger onClose={() => setResetProfile(null)} />}
      {membershipTarget && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isAssigningMembership) setMembershipTarget(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-membership-title"
            data-testid={`dialog-membership-${membershipTarget.userId}`}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#D91B2B]">Manual membership</p>
                <h2 id="manual-membership-title" className="mt-1 text-lg font-bold text-slate-900">
                  Transfer to paid user
                </h2>
                <p className="mt-1 text-sm text-slate-600">{membershipTarget.name} · {membershipTarget.profileId}</p>
              </div>
              <button
                type="button"
                aria-label="Close membership dialog"
                data-testid="close-membership-dialog"
                disabled={isAssigningMembership}
                onClick={() => setMembershipTarget(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label htmlFor="manual-membership-plan" className="mt-5 block text-xs font-semibold text-slate-700">Package</label>
            {membershipPlansQuery.isLoading ? (
              <p role="status" className="mt-2 text-sm text-slate-500">Loading active packages…</p>
            ) : membershipPlansQuery.isError ? (
              <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                Could not load packages. Close and reopen this menu to try again.
              </div>
            ) : availableMembershipPlans.length ? (
              <select
                id="manual-membership-plan"
                data-testid="select-manual-membership-plan"
                value={selectedPlanId}
                onChange={(event) => setSelectedPlanId(event.target.value as UserAccount['membershipPlan'])}
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                {availableMembershipPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} · {plan.durationMonths === 0 ? 'No expiry' : `${plan.durationMonths} month${plan.durationMonths === 1 ? '' : 's'}`} · ৳{plan.priceBdt.toLocaleString()}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No active packages are available.</p>
            )}

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
              <input
                type="checkbox"
                data-testid="toggle-all-profile-view-access"
                checked={canViewAllProfiles}
                onChange={(event) => setCanViewAllProfiles(event.target.checked)}
                disabled={isAssigningMembership}
                className="mt-0.5 h-4 w-4 accent-[#1f2687]"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-900">Allow full biodata access to all eligible profiles</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">
                  Contact details and protected photos still follow each profile owner’s privacy settings.
                </span>
              </span>
            </label>
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              Access starts today for the selected package duration. This is a manual grant; it does not create or verify an online payment.
            </p>
            {membershipError && <p role="alert" className="mt-3 text-sm text-rose-700">{membershipError}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                data-testid="cancel-membership-change"
                disabled={isAssigningMembership}
                onClick={() => setMembershipTarget(null)}
                className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="apply-membership-change"
                disabled={!availableMembershipPlans.some((plan) => plan.id === selectedPlanId) || isAssigningMembership}
                onClick={() => void handleApplyMembership()}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#1f2687] px-4 text-sm font-bold text-white disabled:opacity-50"
              >
                {isAssigningMembership && <Loader2 className="h-4 w-4 animate-spin" />}
                Transfer to paid user
              </button>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
};
