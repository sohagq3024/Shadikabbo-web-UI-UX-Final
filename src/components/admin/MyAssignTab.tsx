import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getListMyAssignmentNotesQueryKey, listMyAssignmentNotes, saveMyAssignmentNote, type CounselorNote } from '@workspace/api-client-react';
import { ThumbAvatar } from '../common/ThumbAvatar';
import { SearchableSelect } from '../common/SearchableSelect';
import { PhoneWithCountryFlag } from '../common/PhoneWithCountryFlag';
import { Eye, NotebookPen, Search, X } from 'lucide-react';
import type { MatrimonialProfile } from '../../types';
import type { UserAccount } from '../../types';
import { formatDhaka, inDateRange, sortNewest } from '../../utils/adminProfiles';

type NoteItem = CounselorNote;
const notesKey = (staffId: string) => [...getListMyAssignmentNotesQueryKey(), staffId] as const;
type Status = 'pending' | 'completed';
const PAGE = 20;

const statusOf = (p: MatrimonialProfile): Status =>
  p.registrationStatus === 'draft' ? 'pending'
    : 'completed';
const STATUS_STYLE: Record<Status, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const Avatar: React.FC<{ p: MatrimonialProfile }> = ({ p }) => <ThumbAvatar src={p.avatar} name={p.name} size={36} round={false} />;

const NoteDialog: React.FC<{
  profile: MatrimonialProfile; staffId: string; item?: NoteItem; onClose: () => void;
}> = ({ profile, staffId, item, onClose }) => {
  const qc = useQueryClient();
  const [text, setText] = useState(item?.note ?? '');
  const [base, setBase] = useState<string | null>(item?.updatedAt ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const save = async () => {
    if (busy) return;
    setBusy(true); setError(''); setConflict(false);
    try {
      const saved = await saveMyAssignmentNote(profile.id, { note: text, expectedUpdatedAt: base });
      qc.setQueryData<{ items: NoteItem[] }>(notesKey(staffId), (old) => ({
        items: [saved, ...(old?.items ?? []).filter((n) => n.profileId !== saved.profileId)],
      }));
      setText(saved.note); setBase(saved.updatedAt);
      onClose();
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 409) setConflict(true);
      setError(e instanceof Error ? e.message : 'Note could not be saved.');
    } finally { setBusy(false); }
  };
  const reload = async () => {
    setBusy(true);
    try {
      const fresh = await listMyAssignmentNotes();
      qc.setQueryData(notesKey(staffId), fresh);
      const mine = fresh.items.find((n) => n.profileId === profile.id);
      setText(mine?.note ?? ''); setBase(mine?.updatedAt ?? null); setConflict(false); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not reload.'); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
  <div role="dialog" aria-modal="true" aria-label="Assignment note" className="w-full max-w-md rounded-lg bg-white p-4 shadow-lg">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0"><h3 className="text-sm font-bold text-slate-900">Assignment note</h3><p className="truncate text-xs text-slate-500">{profile.name} - {profile.profileId}</p></div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <textarea data-testid="input-my-note" value={text} maxLength={5000} rows={7} onChange={(e) => setText(e.target.value)} className="w-full rounded-md border border-slate-300 p-2 text-xs" placeholder="Visible to the current assigned admin and superadmins" />
        <p className="text-right text-[10px] text-slate-400">{text.length}/5000</p>
        {error && <p role="alert" className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          {conflict && <button type="button" onClick={() => void reload()} disabled={busy} className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold">Load latest note</button>}
          <button type="button" onClick={onClose} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Cancel</button>
          <button type="button" data-testid="button-save-my-note" onClick={() => void save()} disabled={busy} className="rounded-md bg-[#1f2687] px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{busy ? 'Saving...' : 'Save note'}</button>
        </div>
      </div>
    </div>
  );
};

export const MyAssignTab: React.FC<{
  staffId: string;
  profiles: MatrimonialProfile[];
  onView: (p: MatrimonialProfile) => void;
  scope?: 'mine' | 'all';
  counselors?: UserAccount[];
}> = ({ staffId, profiles, onView, scope = 'mine', counselors = [] }) => {
  const [q, setQ] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [status, setStatus] = useState<'all' | Status>('all');
  const [assignedAdminId, setAssignedAdminId] = useState('all');
  const [page, setPage] = useState(1);
  const [noting, setNoting] = useState<MatrimonialProfile | null>(null);

  const notes = useQuery({
    queryKey: notesKey(staffId),
    queryFn: ({ signal }) => listMyAssignmentNotes({ signal }),
    staleTime: 30_000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const noteMap = useMemo(() => new Map((notes.data?.items ?? []).map((n) => [n.profileId, n])), [notes.data]);

  const mine = useMemo(() => sortNewest(profiles.filter((p) => scope === 'all'
    ? Boolean(p.assignedAdminId)
    : p.assignedAdminId === staffId)), [profiles, scope, staffId]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return mine.filter((p) => {
      if (s && !`${p.name} ${p.profileId} ${p.phone || ''}`.toLowerCase().includes(s)) return false;
      if (status !== 'all' && statusOf(p) !== status) return false;
      if (scope === 'all' && assignedAdminId === 'unassigned' && p.assignedAdminId) return false;
      if (scope === 'all' && assignedAdminId !== 'all' && assignedAdminId !== 'unassigned' && p.assignedAdminId !== assignedAdminId) return false;
      return inDateRange(p, start, end);
    });
  }, [mine, q, status, start, end, scope, assignedAdminId]);
  useEffect(() => { setPage(1); }, [q, status, start, end, assignedAdminId]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const slice = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const inp = 'rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs';

  const actions = (p: MatrimonialProfile) => (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={() => onView(p)} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 md:min-h-0 md:px-2 md:py-1.5"><Eye className="h-3.5 w-3.5" />View</button>
      <button type="button" data-testid={`button-note-${p.id}`} onClick={() => setNoting(p)} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-[11px] font-semibold text-[#1f2687] hover:bg-slate-50 md:min-h-0 md:px-2 md:py-1.5"><NotebookPen className="h-3.5 w-3.5" />{noteMap.get(p.id)?.note ? 'Edit note' : 'Add note'}</button>
    </div>
  );
  const badge = (p: MatrimonialProfile) => { const st = statusOf(p); return <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${STATUS_STYLE[st]}`}>{st}</span>; };

  return (
    <div className="space-y-3" data-testid="page-my-assign">
      <div className={`grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3 ${scope === 'all' ? 'lg:grid-cols-[1fr_auto_auto_auto_14rem]' : 'lg:grid-cols-[1fr_auto_auto_auto]'}`}>
        <div className="relative col-span-2 lg:col-span-1">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID, phone" className={`${inp} w-full pl-8`} aria-label="Search assigned profiles" />
        </div>
        <SearchableSelect
          value={status}
          onChange={(value) => setStatus(value as 'all' | Status)}
          options={[
            { value: 'all', label: 'All status' },
            { value: 'pending', label: 'Pending' },
            { value: 'completed', label: 'Completed' },
          ]}
          placeholder="All status"
          searchPlaceholder="Search status…"
          aria-label="Status filter"
          className="min-w-[9rem]"
          inputClassName="!rounded-md !py-2"
        />
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inp} aria-label="Start date" />
        <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={inp} aria-label="End date" />
        {scope === 'all' && (
          <SearchableSelect
            value={assignedAdminId}
            onChange={setAssignedAdminId}
            options={[
              { value: 'all', label: 'All admins' },
              { value: 'unassigned', label: 'Unassigned' },
              ...counselors.map((counselor) => ({ value: counselor.id, label: counselor.name || counselor.email })),
            ]}
            placeholder="All admins"
            searchPlaceholder="Search admin…"
            aria-label="Filter by assigned admin"
            className="col-span-2 min-w-[12rem] lg:col-span-1"
            inputClassName="!rounded-md !py-2"
          />
        )}
      </div>
      {notes.isError && <p role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Notes could not be loaded. <button type="button" className="font-bold underline" onClick={() => void notes.refetch()}>Retry</button></p>}
      {rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{mine.length === 0 ? 'No profiles are assigned to you yet.' : 'No assigned profiles match these filters.'}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-600"><tr><th className="px-3 py-2.5">Profile</th><th className="px-3 py-2.5">ID</th>{scope === 'all' && <th className="px-3 py-2.5">Assigned admin</th>}<th className="px-3 py-2.5">Phone</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Note</th><th className="px-3 py-2.5">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {slice.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2"><div className="flex items-center gap-2"><Avatar p={p} /><span className="font-semibold text-slate-900">{p.name}</span></div></td>
                    <td className="px-3 py-2 font-mono">{p.profileId}</td>
                    {scope === 'all' && <td className="px-3 py-2">{counselors.find((c) => c.id === p.assignedAdminId)?.name || p.assignedAdminName || 'Unknown admin'}</td>}
                    <td className="px-3 py-2"><PhoneWithCountryFlag phone={p.phone} countryCode={p.countryCode} /></td>
                    <td className="whitespace-nowrap px-3 py-2">{formatDhaka(p).date}</td>
                    <td className="px-3 py-2">{badge(p)}</td>
                    <td className="max-w-[14rem] truncate px-3 py-2 text-slate-500">{noteMap.get(p.id)?.note || '-'}</td>
                    <td className="px-3 py-2">{actions(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2 md:hidden">
            {slice.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-2"><Avatar p={p} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{p.name}</p><p className="font-mono text-[11px] text-slate-500">{p.profileId}</p></div>{badge(p)}</div>
                  {scope === 'all' && <p className="mt-1 text-[11px] text-slate-600">Assigned admin: {counselors.find((c) => c.id === p.assignedAdminId)?.name || p.assignedAdminName || 'Unknown admin'}</p>}
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-600">
                  <PhoneWithCountryFlag phone={p.phone} countryCode={p.countryCode} emptyLabel="No phone" />
                  <span>- {formatDhaka(p).date}</span>
                </p>
                {noteMap.get(p.id)?.note && <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{noteMap.get(p.id)?.note}</p>}
                <div className="mt-2">{actions(p)}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>{rows.length} profiles</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40">Prev</button>
              <span>{cur}/{pages}</span>
              <button type="button" disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40">Next</button>
            </div>
          </div>
        </>
      )}
      {noting && <NoteDialog key={noting.id} profile={noting} staffId={staffId} item={noteMap.get(noting.id)} onClose={() => setNoting(null)} />}
    </div>
  );
};
