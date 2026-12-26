import React from 'react';
import type { MatrimonialProfile } from '../../types';

export type Approval = 'approved' | 'waiting' | 'hidden';

/** Only 'active' biodata is public; 'pending' waits for staff, anything else is hidden. */
export const approvalOf = (profile: MatrimonialProfile): Approval =>
  profile.status === 'active' ? 'approved' : !profile.status || profile.status === 'pending' ? 'waiting' : 'hidden';

const LABELS: Record<Approval, [string, string]> = {
  approved: ['On website', 'border-emerald-200 bg-emerald-50 text-emerald-800'],
  waiting: ['Waiting approval', 'border-amber-200 bg-amber-50 text-amber-800'],
  hidden: ['Hidden', 'border-slate-200 bg-slate-100 text-slate-700'],
};

export const ApprovalBadge: React.FC<{ profile: MatrimonialProfile }> = ({ profile }) => {
  const [label, style] = LABELS[approvalOf(profile)];
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${style}`}>{label}</span>;
};
