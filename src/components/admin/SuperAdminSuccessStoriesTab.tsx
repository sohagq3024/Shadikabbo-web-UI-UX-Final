import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListAdminSuccessStories,
  useCreateSuccessStory,
  useUpdateSuccessStory,
  useDeleteSuccessStory,
  requestUploadUrl,
  getListAdminSuccessStoriesQueryKey,
  getListSuccessStoriesQueryKey,
  getListPublicSuccessStoriesQueryKey,
} from '@workspace/api-client-react';
import { useToast } from '../common/Toast';
import { Heart, Edit3, Trash2, Plus, Image as ImageIcon, X, Upload } from 'lucide-react';

export const SuperAdminSuccessStoriesTab: React.FC = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: storiesData, isLoading, isError, refetch } = useListAdminSuccessStories();
  const createStory = useCreateSuccessStory();
  const updateStory = useUpdateSuccessStory();
  const deleteStory = useDeleteSuccessStory();

  const stories = storiesData || [];
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    coupleNames: '',
    title: '',
    story: '',
    quote: '',
    location: '',
    successDate: '',
    imageUrl: '',
    isActive: true,
    isPublished: true,
    sortOrder: 0,
  });
  const [isUploading, setIsUploading] = useState(false);

  const handleOpenCreate = () => {
    setEditId(null);
    setForm({
      coupleNames: '',
      title: '',
      story: '',
      quote: '',
      location: '',
      successDate: '',
      imageUrl: '',
      isActive: true,
      isPublished: true,
      sortOrder: 0,
    });
    setIsEditing(true);
  };

  const handleOpenEdit = (st: any) => {
    setEditId(st.id);
    setForm({
      coupleNames: st.coupleNames,
      title: st.title || '',
      story: st.story,
      quote: st.quote || '',
      location: st.location || '',
      successDate: st.successDate || '',
      imageUrl: st.imageUrl || '',
      isActive: st.isActive,
      isPublished: st.isPublished,
      sortOrder: st.sortOrder || 0,
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditId(null);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const upload = await requestUploadUrl({
        name: file.name,
        size: file.size,
        contentType: file.type,
        visibility: 'public',
      });
      const response = await fetch(upload.uploadURL, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!response.ok) throw new Error('Upload failed');
      setForm({ ...form, imageUrl: `/api/storage/public-preview-objects${upload.objectPath}` });
      showToast('Uploaded', 'Image uploaded successfully.', 'success');
    } catch (err: any) {
      showToast('Upload Failed', err.message || 'Error uploading image.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListAdminSuccessStoriesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListSuccessStoriesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListPublicSuccessStoriesQueryKey() });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editId) {
        await updateStory.mutateAsync({
          storyId: editId,
          data: form,
        });
        showToast('Success', 'Story updated.', 'success');
      } else {
        await createStory.mutateAsync({
          data: form,
        });
        showToast('Success', 'Story created.', 'success');
      }
      invalidateAll();
      setIsEditing(false);
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to save story.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this success story?')) return;
    try {
      await deleteStory.mutateAsync({ storyId: id });
      showToast('Deleted', 'Story has been deleted.', 'info');
      invalidateAll();
    } catch (err: any) {
      showToast('Error', 'Failed to delete story.', 'error');
    }
  };

  if (isLoading) {
    return <div className="p-6">Loading success stories...</div>;
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-semibold">Success stories could not be loaded.</p>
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

  if (isEditing) {
    return (
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm animate-in fade-in">
        <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900 font-display">{editId ? 'Edit Story' : 'New Success Story'}</h2>
          <button onClick={handleCancel} className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"><X className="w-5 h-5"/></button>
        </div>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Couple Names *</label>
              <input required value={form.coupleNames} onChange={e => setForm({...form, coupleNames: e.target.value})} className="w-full text-sm p-2 border border-slate-200 rounded-lg" placeholder="e.g. Farhan & Sadia" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
              <input type="date" value={form.successDate} onChange={e => setForm({...form, successDate: e.target.value})} className="w-full text-sm p-2 border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Location</label>
              <input value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full text-sm p-2 border border-slate-200 rounded-lg" placeholder="e.g. Dhaka, Bangladesh" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sort Order</label>
              <input type="number" value={form.sortOrder} onChange={e => setForm({...form, sortOrder: Number(e.target.value)})} className="w-full text-sm p-2 border border-slate-200 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Short Quote (Subtitle)</label>
            <input value={form.quote} onChange={e => setForm({...form, quote: e.target.value})} className="w-full text-sm p-2 border border-slate-200 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Story *</label>
            <textarea required rows={4} value={form.story} onChange={e => setForm({...form, story: e.target.value})} className="w-full text-sm p-2 border border-slate-200 rounded-lg resize-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hero Image</label>
            <div className="flex gap-4 items-center">
              {form.imageUrl && <img loading="lazy" decoding="async" src={form.imageUrl} alt="preview" className="w-24 h-24 object-cover rounded-xl shadow-sm border border-slate-200" />}
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl w-32 h-24 bg-slate-50 hover:bg-slate-100 cursor-pointer">
                <Upload className="w-5 h-5 text-slate-400 mb-1" />
                <span className="text-[10px] text-slate-500 font-semibold">{isUploading ? 'Uploading...' : 'Upload Image'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={isUploading} />
              </label>
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="rounded text-[#D91B2B]" />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isPublished} onChange={e => setForm({...form, isPublished: e.target.checked})} className="rounded text-[#D91B2B]" />
              Published
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={handleCancel} className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-100 hover:bg-slate-200">Cancel</button>
            <button data-testid="save-story-btn" type="submit" className="px-4 py-2 text-sm font-bold text-white bg-[#D91B2B] hover:bg-[#b91422] rounded-lg">Save Story</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5 animate-in fade-in">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#D91B2B] flex items-center justify-center">
            <Heart className="w-5 h-5 fill-rose-200" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-display">Success Stories</h2>
            <p className="text-xs text-slate-500">Manage couples who met through Shadikabbo.com.</p>
          </div>
        </div>
        <button data-testid="add-story-btn" onClick={handleOpenCreate} className="px-3 py-1.5 bg-[#D91B2B] hover:bg-[#b91422] text-white text-xs font-bold rounded-lg flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add Story
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {stories.length === 0 && <p className="text-sm text-slate-500 py-4 col-span-full text-center">No success stories found.</p>}
        {stories.map(st => (
          <div key={st.id} className="border border-slate-200 rounded-xl overflow-hidden flex flex-col group">
            <div className="h-32 bg-slate-100 relative">
              {st.imageUrl ? (
                <img loading="lazy" decoding="async" src={st.imageUrl} className="w-full h-full object-cover" alt="" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400"><ImageIcon className="w-6 h-6" /></div>
              )}
              <div className="absolute top-2 right-2 flex gap-1">
                {st.isActive && <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase bg-emerald-500 text-white rounded">Active</span>}
                {st.isPublished && <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase bg-blue-500 text-white rounded">Published</span>}
              </div>
            </div>
            <div className="p-3 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{st.coupleNames}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-1">{st.story}</p>
              </div>
              <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
                <span className="text-[10px] font-mono text-slate-400">{st.successDate || 'No date'}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button data-testid="edit-story-btn" onClick={() => handleOpenEdit(st)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete(st.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
