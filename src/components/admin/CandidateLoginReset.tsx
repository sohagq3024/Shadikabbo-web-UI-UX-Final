import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { resetLocalPassword } from '@workspace/api-client-react';
import { MatrimonialProfile } from '../../types';
import { useToast } from '../common/Toast';

export function CandidateLoginReset({ profile, open: controlledOpen, onClose, hideTrigger }: { profile: MatrimonialProfile; open?: boolean; onClose?: () => void; hideTrigger?: boolean }) {
  const { showToast } = useToast();
  const [innerOpen, setInnerOpen] = useState(false);
  const open = controlledOpen ?? innerOpen;
  const setOpen = (value: boolean) => { setInnerOpen(value); if (!value) onClose?.(); };
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = () => { if (!busy) { setOpen(false); setPassword(''); setCurrentPassword(''); setError(''); } };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (Array.from(password).length < 8) { setError('Use at least 8 characters.'); return; }
    setBusy(true); setError('');
    try {
      const account = await resetLocalPassword(profile.userId, { password, currentPassword });
      setOpen(false); setPassword(''); setCurrentPassword('');
      showToast('Login password reset', `Login email: ${account.email}. Previous sessions are signed out; biodata is unchanged.`, 'success');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not reset this login.');
    } finally { setBusy(false); }
  };
  return <>
    {!hideTrigger && <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Login</button>}
    {open && createPortal(
      <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4">
        <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby={`reset-login-${profile.id}`} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
          <h2 id={`reset-login-${profile.id}`} className="text-lg font-bold text-slate-900">Reset login: {profile.name}</h2>
          <p className="text-sm text-slate-600">This replaces the candidate's login password and signs out their existing sessions. Biodata and membership are not deleted. The original password is never displayed.</p>
          <label className="block text-sm font-semibold text-slate-700">New candidate password
            <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)}
              minLength={8} maxLength={128} required className="mt-1 w-full rounded-xl border border-slate-200 p-3" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Your current Super Admin password
            <input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)}
              maxLength={128} required className="mt-1 w-full rounded-xl border border-slate-200 p-3" />
          </label>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={close} className="rounded-xl border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#D91B2B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Resetting…' : 'Reset login password'}</button>
          </div>
        </form>
      </div>, document.body,
    )}
  </>;
}
