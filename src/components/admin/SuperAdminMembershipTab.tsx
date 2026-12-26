import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListAdminMembershipPlans,
  useUpdateMembershipPlan,
  getListAdminMembershipPlansQueryKey,
  getListMembershipPlansQueryKey,
} from '@workspace/api-client-react';
import { useToast } from '../common/Toast';
import { Crown, Check, Edit3, Save } from 'lucide-react';

export const SuperAdminMembershipTab: React.FC = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: plansData, isLoading, isError, refetch } = useListAdminMembershipPlans();
  const updatePlan = useUpdateMembershipPlan();

  const plans = plansData || [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    nameBangla: '',
    priceBdt: 0,
    durationMonths: 0,
    description: '',
    features: '',
    isActive: false,
  });

  const handleEdit = (plan: any) => {
    setEditingId(plan.id);
    setEditForm({
      name: plan.name,
      nameBangla: plan.nameBangla || '',
      priceBdt: plan.priceBdt,
      durationMonths: plan.durationMonths,
      description: plan.description || '',
      features: plan.features.join('\n'),
      isActive: plan.isActive,
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({
      name: '',
      nameBangla: '',
      priceBdt: 0,
      durationMonths: 0,
      description: '',
      features: '',
      isActive: false,
    });
  };

  const handleSave = async (id: string) => {
    try {
      await updatePlan.mutateAsync({
        planId: id,
        data: {
          name: editForm.name,
          nameBangla: editForm.nameBangla,
          priceBdt: Number(editForm.priceBdt),
          durationMonths: Number(editForm.durationMonths),
          description: editForm.description,
          features: editForm.features.split('\n').filter((f: string) => f.trim()),
          isActive: editForm.isActive,
        }
      });
      showToast('Plan Updated', 'Membership plan updated successfully.', 'success');
      queryClient.invalidateQueries({ queryKey: getListAdminMembershipPlansQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListMembershipPlansQueryKey() });
      setEditingId(null);
    } catch (error: any) {
      showToast('Update Failed', error.message || 'Could not update plan.', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm animate-pulse space-y-4">
         <div className="h-6 bg-slate-200 rounded w-1/4" />
         <div className="h-20 bg-slate-200 rounded w-full" />
         <div className="h-20 bg-slate-200 rounded w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-semibold">Membership plans could not be loaded.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold hover:bg-amber-100"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5 animate-in fade-in">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <Crown className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 font-display">Membership Plans</h2>
          <p className="text-xs text-slate-500">Manage plan names, pricing, and features.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {plans.map((plan) => {
          const isEditing = editingId === plan.id;
          return (
            <div key={plan.id} className="border border-slate-200 rounded-xl p-4">
              {isEditing ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Plan Name (English)</label>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Plan Name (Bangla)</label>
                      <input
                        type="text"
                        value={editForm.nameBangla}
                        onChange={(e) => setEditForm({...editForm, nameBangla: e.target.value})}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Price (BDT)</label>
                      <input
                        type="number"
                        value={editForm.priceBdt}
                        onChange={(e) => setEditForm({...editForm, priceBdt: Number(e.target.value)})}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Duration</label>
                      {plan.id === 'free' ? (
                        <div className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-700">
                          Free plan
                        </div>
                      ) : (
                        <input
                          type="number"
                          min={1}
                          max={120}
                          step={1}
                          required
                          value={editForm.durationMonths}
                          onChange={(e) => setEditForm({ ...editForm, durationMonths: Number(e.target.value) })}
                          aria-label="Duration in months"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                        />
                      )}
                      {plan.id !== 'free' && <p className="mt-1 text-[11px] text-slate-500">Enter months (1–120).</p>}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Plan Description</label>
                    <textarea
                      rows={3}
                      value={editForm.description}
                      onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Features (One per line)</label>
                    <textarea
                      rows={4}
                      value={editForm.features}
                      onChange={(e) => setEditForm({...editForm, features: e.target.value})}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={`active-${plan.id}`}
                      checked={editForm.isActive}
                      onChange={(e) => setEditForm({...editForm, isActive: e.target.checked})}
                      className="w-4 h-4 text-[#D91B2B] rounded border-slate-300"
                    />
                    <label htmlFor={`active-${plan.id}`} className="text-sm font-semibold text-slate-700">
                      Active (Visible to users)
                    </label>
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button onClick={handleCancel} className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                    <button
                      data-testid="save-plan-btn"
                      onClick={() => handleSave(plan.id)}
                      disabled={updatePlan.isPending || (plan.id !== 'free' && (!Number.isInteger(editForm.durationMonths) || editForm.durationMonths < 1 || editForm.durationMonths > 120))}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{plan.name} <span className="text-sm text-slate-500 font-normal">({plan.nameBangla})</span></h3>
                      <p className="text-sm font-semibold text-[#D91B2B]">৳{plan.priceBdt} / {formatDuration(plan.durationMonths)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${plan.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {plan.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <button data-testid="edit-plan-btn" onClick={() => handleEdit(plan)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50">
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <ul className="text-xs text-slate-600 space-y-1 mt-3">
                    {plan.features.map((feat: string, i: number) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

function formatDuration(months: number): string {
  if (months === 0) return 'Free';
  if (months % 12 === 0) {
    const years = months / 12;
    return `${years} ${years === 1 ? 'year' : 'years'}`;
  }
  return `${months} ${months === 1 ? 'month' : 'months'}`;
}
