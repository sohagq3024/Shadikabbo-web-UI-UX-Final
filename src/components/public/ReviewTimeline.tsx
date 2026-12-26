import React, { useState } from 'react';
import {
  requestUploadUrl,
  useListReviews,
  useCreateReview,
  useUpdateReview,
  useDeleteReview,
  useLikeReview,
  useUnlikeReview,
  useCreateReviewComment,
  getListReviewsQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { UserAccount, UserRole } from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import {
  ThumbsUp,
  MessageCircle,
  Share2,
  Image as ImageIcon,
  Video as VideoIcon,
  Globe,
  MoreHorizontal,
  Send,
  Sparkles,
  Maximize2,
  X,
  Upload,
  Check,
  Heart,
} from 'lucide-react';

interface ReviewTimelineProps {
  currentRole: UserRole;
  currentUser: UserAccount | null;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export const ReviewTimeline: React.FC<ReviewTimelineProps> = ({
  currentRole,
  currentUser,
  onOpenLogin,
  onOpenRegister,
}) => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin =
    currentRole === 'admin' ||
    currentRole === 'superadmin' ||
    currentRole === 'super_admin';
  const isSuperAdmin = currentRole === 'superadmin' || currentRole === 'super_admin';

  // API Hooks
  const { data: reviewsData, isLoading, isError, refetch } = useListReviews(
    { pageSize: 100 },
    { query: {
      queryKey: getListReviewsQueryKey({ pageSize: 100 }),
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
      retry: 1,
    } },
  );
  const posts = reviewsData?.items || [];

  const createReview = useCreateReview();
  const updateReview = useUpdateReview();
  const deleteReview = useDeleteReview();
  const likeReview = useLikeReview();
  const unlikeReview = useUnlikeReview();
  const createComment = useCreateReviewComment();

  // Active filter tab (All, Videos, Photos, Success)
  const [activeFilter] = useState<'all' | 'video' | 'image' | 'success'>('all');

  // Admin New Post Composer State
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [newMediaType, setNewMediaType] = useState<'image' | 'video'>('image');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Wedding Success');
  const [newGroomName, setNewGroomName] = useState('');
  const [newBrideName, setNewBrideName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMediaUploading, setIsMediaUploading] = useState(false);

  // Active open comments for posts (record of postId -> boolean)
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Fullscreen image viewer modal
  const [activeModalImage, setActiveModalImage] = useState<string | null>(null);

  const invalidatePosts = () => queryClient.invalidateQueries({ queryKey: getListReviewsQueryKey() });

  const handleToggleLike = async (postId: string, currentlyLiked: boolean) => {
    if (!currentUser) {
      onOpenLogin();
      return;
    }
    try {
      if (currentlyLiked) {
        await unlikeReview.mutateAsync({ reviewId: postId });
      } else {
        await likeReview.mutateAsync({ reviewId: postId });
      }
      invalidatePosts();
    } catch (error) {
      showToast('Action Failed', 'Could not update like status.', 'error');
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!currentUser) {
      onOpenLogin();
      return;
    }
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    try {
      await createComment.mutateAsync({ reviewId: postId, data: { comment: text } });
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      showToast('Comment Added', 'Your comment has been posted to the review timeline.', 'success');
      invalidatePosts();
    } catch (error) {
      showToast('Comment Failed', 'Could not post comment.', 'error');
    }
  };

  const handleSharePost = (postId: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
    showToast('Post Link Copied!', 'Timeline review link copied to your clipboard.', 'success');
  };

  const handleEditPost = async (postId: string, currentCaption: string) => {
    if (!isSuperAdmin) return;
    const caption = window.prompt('Edit review caption', currentCaption);
    if (caption === null || !caption.trim()) return;
    try {
      await updateReview.mutateAsync({ reviewId: postId, data: { caption: caption.trim() } });
      showToast('Review Updated', 'The review post has been updated.', 'success');
      invalidatePosts();
    } catch (error) {
      showToast('Update Failed', 'Could not update review.', 'error');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!isSuperAdmin || !window.confirm('Delete this review post permanently?')) return;
    try {
      await deleteReview.mutateAsync({ reviewId: postId });
      showToast('Review Deleted', 'The review post has been removed.', 'info');
      invalidatePosts();
    } catch (error) {
      showToast('Delete Failed', 'Could not delete review.', 'error');
    }
  };

  // Handle File Upload for Admin
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    const maxBytes = isVideo ? 200 * 1024 * 1024 : 5 * 1024 * 1024;
    if ((!isVideo && !isImage) || file.size > maxBytes) {
      showToast(
        'Invalid Media',
        isVideo ? 'Please select a supported video up to 200MB.' : 'Please select an image up to 5MB.',
        'error'
      );
      return;
    }

    setIsMediaUploading(true);
    void (async () => {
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
        if (!response.ok) throw new Error(`Upload failed with status ${response.status}.`);

        setNewMediaType(isVideo ? 'video' : 'image');
        setNewMediaUrl(`/api/storage/public-preview-objects${upload.objectPath}`);
        showToast('Media Uploaded', `${file.name} is ready to publish.`, 'success');
      } catch (error) {
        showToast(
          'Media Upload Failed',
          error instanceof Error ? error.message : 'Please try again.',
          'error'
        );
      } finally {
        setIsMediaUploading(false);
      }
    })();
  };

  // Handle Admin Publish
  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaption.trim()) {
      showToast('Caption Required', 'Please enter a 2-3 line caption for the review.', 'error');
      return;
    }
    if (!newMediaUrl.trim()) {
      showToast('Media Required', 'Please attach an image or video for the post.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await createReview.mutateAsync({
        data: {
          category: newCategory,
          caption: newCaption.trim(),
          mediaType: newMediaType as any,
          mediaUrl: newMediaUrl.trim(),
          metadata: newGroomName || newBrideName ? {
            groomName: newGroomName,
            brideName: newBrideName,
            weddingLocation: newLocation || 'Dhaka, Bangladesh',
          } : {},
          isActive: true,
          isPublished: true,
        }
      });
      setIsComposerOpen(false);
      setNewCaption('');
      setNewMediaUrl('');
      setNewGroomName('');
      setNewBrideName('');
      setNewLocation('');
      showToast('Review Published!', 'Your post is now live on the public Facebook-style timeline.', 'success');
      invalidatePosts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
       showToast('Publish Failed', error instanceof Error ? error.message : 'Could not publish review.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter posts
  const filteredPosts = posts.filter((p) => {
    if (activeFilter === 'video') return p.mediaType === 'video';
    if (activeFilter === 'image') return p.mediaType === 'image';
    if (activeFilter === 'success') return p.category === 'Wedding Success';
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f4f6fb] pb-24 sm:pb-16 pt-2 sm:pt-4">
      <div className="max-w-xl sm:max-w-2xl mx-auto px-0 sm:px-3">
        <header className="mx-3 mb-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:mx-0">
          <h1 className="text-lg font-bold text-[#1f2687]">Shadikabbo Reviews and Wedding Stories</h1>
          <p className="mt-1 text-sm text-slate-600">Reviews, platform updates, and matrimonial success stories shared with the community.</p>
        </header>
        {isAdmin && (
          <div className="bg-white rounded-none sm:rounded-2xl p-3.5 sm:p-4 mb-3 sm:mb-4 shadow-sm border-y sm:border border-slate-200/90">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center p-1 overflow-hidden shadow-2xs">
                  <BrandLogo size="xs" variant="icon-only" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(true)}
                className="flex-1 bg-slate-100 hover:bg-slate-200/90 text-left px-4 py-2.5 rounded-full text-xs sm:text-sm text-slate-500 transition-colors cursor-pointer truncate"
              >
                সাদিকাব্যের নতুন কোনো কাপল রিভিউ বা ভিডিও পোস্ট করুন...
              </button>
              <button
                type="button"
                onClick={() => setIsComposerOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-2 bg-[#D91B2B] hover:bg-[#b81423] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Review</span>
              </button>
            </div>

            <div className="flex items-center justify-around border-t border-slate-100 mt-3 pt-2 text-xs font-semibold text-slate-600">
              <button
                onClick={() => {
                  setNewMediaType('image');
                  setIsComposerOpen(true);
                }}
                className="flex items-center gap-2 py-1.5 px-3 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>Photo / Review</span>
              </button>
              <button
                onClick={() => {
                  setNewMediaType('video');
                  setIsComposerOpen(true);
                }}
                className="flex items-center gap-2 py-1.5 px-3 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <VideoIcon className="w-4 h-4 text-rose-600" />
                <span>Video Reel / Clip</span>
              </button>
            </div>
          </div>
        )}

        {isComposerOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center p-1">
                    <BrandLogo size="xs" variant="icon-only" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Create Timeline Review</h3>
                    <p className="text-[10px] text-slate-400">Admin Publisher • Shadikabbo.com</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handlePublishPost} className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto">
                <div className="flex items-center justify-between">
                  <SearchableSelect
                    value={newCategory}
                    onChange={setNewCategory}
                    options={[
                      { value: 'Wedding Success', label: 'Wedding Success' },
                      { value: 'Client Review', label: '⭐ Client Review' },
                      { value: 'Verified Match', label: 'Verified Match' },
                      { value: 'Community Story', label: 'Community Story' },
                    ]}
                    placeholder="Select review category"
                    searchPlaceholder="Search category…"
                    aria-label="Review category"
                    className="min-w-[12rem]"
                    inputClassName="!rounded-xl !bg-slate-50 !py-1.5 !font-semibold"
                  />

                  <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                    <Globe className="w-3 h-3" />
                    Public Post
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Post Caption / Review Story *
                  </label>
                  <textarea
                    rows={3}
                    value={newCaption}
                    onChange={(e) => setNewCaption(e.target.value)}
                    placeholder="Write 2-3 lines of couple review, wedding success message, or matrimonial journey..."
                    required
                    className="w-full text-xs sm:text-sm p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1f2687]/20 focus:border-[#1f2687] resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Groom Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={newGroomName}
                      onChange={(e) => setNewGroomName(e.target.value)}
                      placeholder="e.g. Engr. Tanvir Ahmed"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Bride Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={newBrideName}
                      onChange={(e) => setNewBrideName(e.target.value)}
                      placeholder="e.g. Dr. Faria Khan"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Media Attachment (Image or Video) *
                  </label>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setNewMediaType('image')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                        newMediaType === 'image'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Attach Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewMediaType('video')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                        newMediaType === 'video'
                          ? 'bg-rose-50 border-rose-500 text-rose-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <VideoIcon className="w-4 h-4" />
                      <span>Attach Video</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 border border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-slate-500" />
                        <span>{isMediaUploading ? 'Uploading...' : 'Upload from Computer / Mobile'}</span>
                        <input
                          type="file"
                          accept={
                            newMediaType === 'image'
                              ? 'image/jpeg,image/png,image/webp'
                              : 'video/mp4,video/webm,video/quicktime'
                          }
                          onChange={handleFileUpload}
                          disabled={isMediaUploading}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {newMediaUrl && (
                      <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 bg-black max-h-48 flex items-center justify-center relative">
                        {newMediaType === 'image' ? (
                          <img loading="lazy" decoding="async"
                            src={newMediaUrl}
                            alt="Preview"
                            className="max-h-48 w-full object-cover"
                          />
                        ) : (
                          <video
                            src={newMediaUrl}
                            controls
                            className="max-h-48 w-full object-contain"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setNewMediaUrl('')}
                          className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white hover:bg-black transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsComposerOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    data-testid="publish-review-btn"
                    disabled={isSubmitting || isMediaUploading || !newCaption.trim() || (!newMediaUrl.trim())}
                    className="px-5 py-2 text-xs font-bold text-white bg-[#D91B2B] hover:bg-[#b81423] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {isSubmitting ? (
                      <span>Publishing...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Post to Timeline</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="space-y-3 sm:space-y-4">
          {isError && (
            <div role="alert" className="bg-white rounded-2xl border border-slate-200 p-6 text-center mx-3 sm:mx-0">
              <p className="font-bold text-[#1f2687]">Reviews could not be loaded.</p>
              <button type="button" onClick={() => void refetch()} className="mt-3 px-4 py-2 rounded-xl bg-[#D91B2B] text-white text-sm font-semibold cursor-pointer">
                Try again
              </button>
            </div>
          )}
          {!isLoading && !isError && filteredPosts.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center mx-3 sm:mx-0">
              <div className="flex justify-center mb-4"><BrandLogo size="md" /></div>
              <h2 className="text-lg font-bold text-[#1f2687]">Shadikabbo.com</h2>
              <p className="mt-2 font-semibold text-slate-700">{posts.length === 0 ? 'No reviews published yet.' : 'No reviews match this filter.'}</p>
              <p className="mt-1 text-sm text-slate-500">Published reviews and wedding stories will appear here.</p>
            </div>
          )}
          {isLoading && (
            <div className="bg-white rounded-none sm:rounded-2xl border-y sm:border border-slate-200/90 shadow-sm p-4 animate-pulse">
               <div className="flex gap-3 mb-4">
                 <div className="w-10 h-10 bg-slate-200 rounded-full" />
                 <div className="space-y-2 flex-1">
                   <div className="h-4 bg-slate-200 rounded w-1/3" />
                   <div className="h-3 bg-slate-200 rounded w-1/4" />
                 </div>
               </div>
               <div className="w-full aspect-square bg-slate-200 rounded-xl mb-4" />
            </div>
          )}
          {filteredPosts.map((post) => {
            const isCommentsOpen = !!openComments[post.id];
            const coupleDetails = post.metadata as any;
            return (
              <article
                key={post.id}
                className="bg-white rounded-none sm:rounded-2xl border-y sm:border border-slate-200/90 shadow-sm overflow-hidden transition-all duration-200"
              >
                <div className="p-3 sm:p-4 pb-2.5 sm:pb-3 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center p-1 shadow-2xs">
                        <BrandLogo size="xs" variant="icon-only" />
                      </div>
                      <span
                        className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full shadow-2xs"
                        title="Active Official Profile"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm sm:text-[15px] text-slate-900 hover:text-[#1f2687] cursor-pointer">
                          Shadikabbo.com
                        </span>
                        <span
                          className="inline-flex items-center justify-center w-4 h-4 bg-sky-500 text-white rounded-full text-[9px] shadow-2xs"
                          title="Verified Matrimonial Organization"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                        {post.category && (
                          <span className="text-[10px] font-bold text-[#D91B2B] bg-rose-50 border border-rose-100/90 px-2 py-0.5 rounded-full">
                            {post.category}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                        <span className="font-medium text-slate-500">
                           {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : 'Recently'}
                        </span>
                        <span>•</span>
                        <span title="Public Facebook-style Review">
                          <Globe className="w-3.5 h-3.5 inline text-slate-400" />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {isSuperAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEditPost(post.id, post.caption)}
                          className="rounded-lg px-2 py-1 text-[10px] font-bold text-blue-700 hover:bg-blue-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="rounded-lg px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSharePost(post.id)}
                      className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Share"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="px-3 sm:px-4 pb-3">
                  <p className="text-xs sm:text-[13.5px] text-slate-800 leading-relaxed whitespace-pre-line font-normal">
                    {post.caption}
                  </p>

                  {coupleDetails && (coupleDetails.groomName || coupleDetails.brideName) && (
                    <div className="mt-2.5 inline-flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-xl text-xs text-slate-600">
                      <Heart className="w-3.5 h-3.5 text-[#D91B2B] fill-rose-500" />
                      <span className="font-bold text-slate-800">
                        {coupleDetails.groomName} & {coupleDetails.brideName}
                      </span>
                      {coupleDetails.weddingLocation && (
                        <span className="text-slate-400 text-[11px] hidden sm:inline">
                          ({coupleDetails.weddingLocation})
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {post.mediaUrl && (
                  <div className="w-full aspect-square bg-slate-950 relative overflow-hidden">
                    {post.mediaType === 'image' ? (
                      <div
                        className="w-full h-full cursor-pointer group relative overflow-hidden flex items-center justify-center bg-slate-900"
                        onClick={() => setActiveModalImage(post.mediaUrl || null)}
                      >
                        <img
                          src={post.mediaUrl}
                          alt="Review ceremony"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                          <span className="bg-black/70 text-white text-xs px-3.5 py-1.5 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-lg">
                            <Maximize2 className="w-3.5 h-3.5" />
                            Click to Expand
                          </span>
                        </div>
                      </div>
                    ) : post.mediaType === 'video' ? (
                      <div className="w-full h-full bg-slate-900 flex items-center justify-center relative group">
                        <video
                          src={post.mediaUrl}
                          className="w-full h-full object-cover"
                          controls
                          controlsList="nodownload"
                          preload="none"
                        />
                        <div className="absolute top-3 left-3 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded backdrop-blur-xs pointer-events-none">
                          Video Reel
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between text-[11px] sm:text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <div className="flex -space-x-1">
                      <div className="w-4 h-4 rounded-full bg-[#1f2687] border border-white flex items-center justify-center shadow-xs">
                        <ThumbsUp className="w-2.5 h-2.5 text-white" />
                      </div>
                      <div className="w-4 h-4 rounded-full bg-rose-500 border border-white flex items-center justify-center shadow-xs">
                        <Heart className="w-2.5 h-2.5 text-white fill-white" />
                      </div>
                    </div>
                    <span>
                      {post.likesCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="cursor-pointer hover:underline"
                      onClick={() =>
                        setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                    >
                      {post.commentsCount} comments
                    </span>
                  </div>
                </div>

                <div className="px-2 py-1 grid grid-cols-3 text-slate-600 text-xs sm:text-sm font-semibold">
                  <button
                    data-testid="like-btn"
                    onClick={() => handleToggleLike(post.id, post.viewerLiked)}
                    className={`flex items-center justify-center gap-2 py-2 rounded-lg transition-colors cursor-pointer ${
                      post.viewerLiked ? 'text-[#1f2687] bg-blue-50/50' : 'hover:bg-slate-100'
                    }`}
                  >
                    <ThumbsUp className={`w-4 h-4 sm:w-5 sm:h-5 ${post.viewerLiked ? 'fill-current' : ''}`} />
                    <span>Like</span>
                  </button>
                  <button
                    data-testid="comment-btn"
                    onClick={() =>
                      setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                    className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Comment</span>
                  </button>
                  <button
                    onClick={() => handleSharePost(post.id)}
                    className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Share</span>
                  </button>
                </div>

                {isCommentsOpen && (
                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 space-y-4">
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                      {post.comments?.map((comment: any) => (
                        <div key={comment.id} className="flex gap-2">
                          <img loading="lazy" decoding="async"
                            src={comment.userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100'}
                            alt={comment.userName}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 mt-0.5"
                          />
                          <div className="flex-1">
                            <div className="bg-white px-3 py-2 rounded-2xl rounded-tl-none shadow-xs border border-slate-100 w-fit max-w-full">
                              <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                                {comment.userName}
                                {comment.userRole?.toLowerCase().includes('admin') && (
                                  <span className="text-[8px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                    {comment.userRole}
                                  </span>
                                )}
                              </p>
                              <p className="text-[13px] text-slate-800 font-normal leading-snug mt-0.5 whitespace-pre-line">
                                {comment.comment}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 mt-1 ml-2 text-[10px] font-semibold text-slate-500">
                              <span className="hover:underline cursor-pointer">Like</span>
                              <span>{comment.createdAt ? new Date(comment.createdAt).toLocaleDateString() : 'Recently'}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-slate-200/60">
                      <img loading="lazy" decoding="async"
                        src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100'}
                        alt="Your avatar"
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 mt-1"
                      />
                      <div className="flex-1 relative">
                        <textarea
                          rows={1}
                          placeholder="Write a public comment..."
                          value={commentInputs[post.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleAddComment(post.id);
                            }
                          }}
                          className="w-full bg-white rounded-3xl pl-4 pr-10 py-2.5 text-xs border border-slate-300 focus:border-[#1f2687] focus:ring-1 focus:ring-[#1f2687] resize-none outline-hidden overflow-hidden"
                          style={{ minHeight: '38px' }}
                        />
                        <button
                          onClick={() => handleAddComment(post.id)}
                          disabled={!commentInputs[post.id]?.trim()}
                          className="absolute right-2 bottom-1.5 p-1.5 text-[#1f2687] hover:bg-slate-100 rounded-full disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {activeModalImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center animate-in fade-in"
          onClick={() => setActiveModalImage(null)}
        >
          <button
            onClick={() => setActiveModalImage(null)}
            className="absolute top-4 right-4 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
          <img loading="lazy" decoding="async"
            src={activeModalImage}
            alt="Fullscreen viewer"
            className="max-w-[95vw] max-h-[90vh] object-contain select-none"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
