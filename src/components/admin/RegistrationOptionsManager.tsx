import React, { useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListAdminRegistrationOptions,
  useCreateRegistrationOption,
  useUpdateRegistrationOption,
  useDeleteRegistrationOption,
  getListAdminRegistrationOptionsQueryKey,
  getListRegistrationOptionsQueryKey,
  RegistrationOption,
  RegistrationOptionInput
} from '@workspace/api-client-react';
import { useToast } from '../common/Toast';
import { SearchableSelect } from '../common/SearchableSelect';
import { Plus, Search, Edit3, Trash2, X, AlertCircle, Loader2 } from 'lucide-react';

const KNOWN_CATEGORIES = [
  { id: 'created_for', label: 'Profile Created For' },
  { id: 'phone_country_code', label: 'Calling Codes' },
  { id: 'education', label: 'Education' },
  { id: 'profession', label: 'Profession' },
  { id: 'job_type', label: 'Job Types' },
  { id: 'marital_status', label: 'Marital Status' },
  { id: 'height', label: 'Heights' },
  { id: 'country', label: 'Countries' },
  { id: 'city', label: 'Cities' },
  { id: 'district', label: 'Districts' },
  { id: 'division', label: 'Divisions' },
  { id: 'family_values', label: 'Family Values' },
  { id: 'economic_status', label: 'Economic Statuses' },
  { id: 'partner_age', label: 'Partner Ages' },
  { id: 'partner_location', label: 'Partner Locations' },
  { id: 'partner_education', label: 'Partner Education' },
  { id: 'partner_profession', label: 'Partner Profession' },
  { id: 'partner_marital_status', label: 'Partner Marital Status' },
  { id: 'partner_height', label: 'Partner Height' },
  { id: 'partner_religion', label: 'Partner Religion' },
  { id: 'partner_complexion', label: 'Partner Complexion' },
  { id: 'partner_diet', label: 'Partner Diet' },
  { id: 'partner_smoking', label: 'Partner Smoking' },
  { id: 'partner_drinking', label: 'Partner Drinking' },
];

export const RegistrationOptionsManager = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOption, setEditingOption] = useState<RegistrationOption | null>(null);
  
  const { data, isLoading, error } = useListAdminRegistrationOptions();
  
  const createMutation = useCreateRegistrationOption();
  const updateMutation = useUpdateRegistrationOption();
  const deleteMutation = useDeleteRegistrationOption();

  const filteredOptions = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryKey !== selectedCategory) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          item.label.toLowerCase().includes(q) ||
          item.value.toLowerCase().includes(q) ||
          item.categoryKey.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => a.categoryKey.localeCompare(b.categoryKey) || a.sortOrder - b.sortOrder);
  }, [data, selectedCategory, searchQuery]);

  const handleOpenCreate = () => {
    setEditingOption(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (option: RegistrationOption) => {
    setEditingOption(option);
    setIsModalOpen(true);
  };

  const handleToggleStatus = (option: RegistrationOption) => {
    updateMutation.mutate(
      { registrationOptionId: option.id, data: { isActive: !option.isActive } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAdminRegistrationOptionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListRegistrationOptionsQueryKey({ grouped: true }) });
          showToast('Status Updated', `${option.label} is now ${!option.isActive ? 'Active' : 'Disabled'}.`, 'success');
        },
        onError: (err: any) => {
          showToast('Update Failed', err.message || 'Could not update status.', 'error');
        }
      }
    );
  };

  const handleDelete = (option: RegistrationOption) => {
    if (!window.confirm(`Disable/remove option "${option.label}"?`)) return;
    deleteMutation.mutate(
      { registrationOptionId: option.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAdminRegistrationOptionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListRegistrationOptionsQueryKey({ grouped: true }) });
          showToast('Removed', `Option "${option.label}" was disabled/removed.`, 'success');
        },
        onError: (err: any) => {
          showToast('Remove Failed', err.message || 'Could not disable/remove option.', 'error');
        }
      }
    );
  };

  const handleSaveModal = (formData: RegistrationOptionInput) => {
    if (editingOption) {
      updateMutation.mutate(
        { registrationOptionId: editingOption.id, data: formData },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListAdminRegistrationOptionsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getListRegistrationOptionsQueryKey({ grouped: true }) });
            showToast('Saved', 'Option updated successfully.', 'success');
            setIsModalOpen(false);
          },
          onError: (err: any) => {
            if (err?.error?.includes('Conflict')) {
                showToast('Duplicate Found', 'An option with this value already exists in this category.', 'error');
            } else {
                showToast('Update Failed', err.message || 'Could not save option.', 'error');
            }
          }
        }
      );
    } else {
      createMutation.mutate(
        { data: formData },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListAdminRegistrationOptionsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getListRegistrationOptionsQueryKey({ grouped: true }) });
            showToast('Created', 'New registration option added.', 'success');
            setIsModalOpen(false);
          },
          onError: (err: any) => {
            if (err?.error?.includes('Conflict')) {
                showToast('Duplicate Found', 'An option with this value already exists in this category.', 'error');
            } else {
                showToast('Creation Failed', err.message || 'Could not create option.', 'error');
            }
          }
        }
      );
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Registration Flow Options</h2>
          <p className="text-xs text-slate-500 mt-1">Manage dropdown choices for the public registration form.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1f2687] text-white text-xs font-bold rounded-xl hover:bg-[#0c1236] transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add New Option
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search options..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687]"
          />
        </div>
        <SearchableSelect
          value={selectedCategory}
          onChange={setSelectedCategory}
          options={[
            { value: 'all', label: 'All Categories' },
            ...KNOWN_CATEGORIES.map((category) => ({ value: category.id, label: category.label })),
          ]}
          placeholder="All Categories"
          searchPlaceholder="Search categories…"
          aria-label="Registration option category"
          className="min-w-[14rem]"
          inputClassName="!rounded-xl !font-medium"
        />
      </div>

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mb-3 text-[#1f2687]" />
          <p className="text-xs font-medium">Loading options...</p>
        </div>
      ) : error ? (
        <div className="py-8 px-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-rose-900">Failed to load</h3>
            <p className="text-xs text-rose-700 mt-1">{(error as any).message || 'An error occurred while fetching registration options.'}</p>
          </div>
        </div>
      ) : filteredOptions.length === 0 ? (
        <div className="py-12 text-center bg-slate-50 border border-slate-200 border-dashed rounded-2xl">
          <p className="text-sm font-medium text-slate-600">No options found</p>
          <p className="text-xs text-slate-400 mt-1">Try changing your search or add a new option.</p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Label</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3 text-center">Order</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOptions.map((opt) => (
                  <tr key={opt.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                      {opt.categoryKey}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {opt.label}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {opt.value}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {opt.groupKey ? (
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px]">{opt.groupKey}</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-[10px] text-slate-500">
                      {opt.sortOrder}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleStatus(opt)}
                        className={`inline-flex px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                          opt.isActive ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                        title="Toggle Status"
                      >
                        {opt.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => handleOpenEdit(opt)}
                        className="p-1.5 text-slate-400 hover:text-[#1f2687] hover:bg-slate-100 rounded-lg transition-colors"
                        title="Edit Option"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(opt)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Remove Option"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isModalOpen && (
        <OptionFormModal
          option={editingOption}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveModal}
          isSaving={createMutation.isPending || updateMutation.isPending}
        />
      )}
    </div>
  );
};

const OptionFormModal = ({
  option,
  onClose,
  onSave,
  isSaving
}: {
  option: RegistrationOption | null;
  onClose: () => void;
  onSave: (data: RegistrationOptionInput) => void;
  isSaving: boolean;
}) => {
  const [formData, setFormData] = useState<RegistrationOptionInput>({
    categoryKey: option?.categoryKey || 'created_for',
    label: option?.label || '',
    value: option?.value || '',
    groupKey: option?.groupKey || '',
    sortOrder: option?.sortOrder || 0,
    isActive: option ? option.isActive : true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {option ? 'Edit Option' : 'Add New Option'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto max-h-[70vh]">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Category Key</label>
            <input
              type="text"
              required
              list="category-suggestions"
              value={formData.categoryKey}
              onChange={(e) => setFormData({ ...formData, categoryKey: e.target.value })}
              placeholder="e.g. created_for"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687] font-mono"
            />
            <datalist id="category-suggestions">
              {KNOWN_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Label (Display Name)</label>
            <input
              type="text"
              required
              value={formData.label}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
              placeholder="e.g. Brother"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Value (System Value)</label>
            <input
              type="text"
              required
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: e.target.value })}
              placeholder="e.g. Brother"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Group Key (Optional)</label>
            <input
              type="text"
              value={formData.groupKey || ''}
              onChange={(e) => setFormData({ ...formData, groupKey: e.target.value })}
              placeholder="e.g. Bachelor Degrees"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687]"
            />
            <p className="text-[10px] text-slate-500 mt-1">Used to group options in dropdowns (e.g. Education).</p>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Sort Order</label>
              <input
                type="number"
                required
                min={0}
                value={formData.sortOrder}
                onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687]"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Status</label>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 text-[#1f2687] border-slate-300 rounded focus:ring-[#1f2687]"
                />
                <label htmlFor="isActive" className="text-xs text-slate-600 font-medium cursor-pointer">Active</label>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 text-xs font-bold text-white bg-[#1f2687] rounded-xl hover:bg-[#0c1236] transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              {isSaving && <Loader2 className="w-3 h-3 animate-spin" />}
              {option ? 'Save Changes' : 'Create Option'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
