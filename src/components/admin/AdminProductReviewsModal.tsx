import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Star,
  Plus,
  Edit2,
  Trash2,
  Camera,
  Loader2,
  MapPin,
  Calendar,
  Check,
  Search,
  Calculator,
  Save,
  Link2
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { Product, Review } from '../../types.ts';
import { compressImageFile } from '../../utils/apiHelper.ts';
import { syncReviewsToGitHubDirect, uploadImageToGitHubDirect } from '../../utils/githubGitService.ts';

interface AdminProductReviewsModalProps {
  product: Product;
  allProducts: Product[];
  onClose: () => void;
  onProductUpdated: (updated: Product) => void;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<Product | null>;
  ensureAdminSession: () => Promise<{ token: string; error?: string }>;
  githubPat: string;
  githubRepo: string;
  firebaseUser: FirebaseUser | null;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function todayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

function normalizeDateInput(val?: string): string {
  const s = String(val || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return todayIsoDate();
}

export const AdminProductReviewsModal: React.FC<AdminProductReviewsModalProps> = ({
  product,
  allProducts,
  onClose,
  onProductUpdated,
  updateProduct,
  ensureAdminSession,
  githubPat,
  githubRepo,
  firebaseUser,
  showToast
}) => {
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Product-level Rating & Review Count Override
  const [ratingValue, setRatingValue] = useState<string>(
    String(Number(product.rating) > 0 ? Number(product.rating).toFixed(1) : '4.8')
  );
  const [reviewsCountValue, setReviewsCountValue] = useState<string>(
    String(Math.max(0, Number(product.reviewsCount) || 0))
  );
  const [savingStats, setSavingStats] = useState(false);

  // Add / Edit Review Form
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [city, setCity] = useState('');
  const [createdAt, setCreatedAt] = useState(todayIsoDate());
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [verifiedPurchase, setVerifiedPurchase] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);
  const [photoUrlDraft, setPhotoUrlDraft] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingReview, setSavingReview] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getActiveGitHub = () => {
    const pat = (githubPat || localStorage.getItem('specslook_github_pat') || localStorage.getItem('specslook_github_token') || '').trim();
    const repo = (githubRepo || localStorage.getItem('specslook_github_repo') || '').trim();
    return { pat, repo, hasGitHub: Boolean(pat && repo) };
  };

  // Load full reviews collection so GitHub commits never drop reviews of other products
  const loadReviews = async () => {
    setLoading(true);
    try {
      let loaded: Review[] | null = null;
      const apiRes = await fetch(`/api/reviews?_t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
      if (apiRes && apiRes.ok) {
        const ct = apiRes.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await apiRes.json().catch(() => null);
          if (Array.isArray(data)) loaded = data;
        }
      }
      if (!loaded || loaded.length === 0) {
        const staticRes = await fetch(`/data/specslook_db.json?_t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
        if (staticRes && staticRes.ok) {
          const dbJson = await staticRes.json().catch(() => null);
          if (Array.isArray(dbJson?.reviews)) {
            loaded = dbJson.reviews;
          }
        }
      }
      setAllReviews(loaded || []);
    } catch (err) {
      console.warn('Could not load reviews:', err);
      setAllReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRatingValue(String(Number(product.rating) > 0 ? Number(product.rating).toFixed(1) : '4.8'));
    setReviewsCountValue(String(Math.max(0, Number(product.reviewsCount) || 0)));
    loadReviews();
  }, [product.id]);

  const productReviews = useMemo(() => {
    const idSet = new Set<string>([product.id, product.slug].filter(Boolean));
    return allReviews.filter((r) => idSet.has(r.productId));
  }, [allReviews, product.id, product.slug]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return productReviews;
    return productReviews.filter((r) =>
      [r.customerName, r.city, r.title, r.comment, r.createdAt]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [productReviews, searchQuery]);

  const resetForm = () => {
    setEditingReviewId(null);
    setCustomerName('');
    setCity('');
    setCreatedAt(todayIsoDate());
    setRating(5);
    setTitle('');
    setComment('');
    setVerifiedPurchase(true);
    setPhotos([]);
    setShowPhotoUrlInput(false);
    setPhotoUrlDraft('');
  };

  const startEditReview = (rev: Review) => {
    setEditingReviewId(rev.id);
    setCustomerName(rev.customerName || '');
    setCity(rev.city || '');
    setCreatedAt(normalizeDateInput(rev.createdAt));
    setRating(Math.min(5, Math.max(1, Number(rev.rating) || 5)));
    setTitle(rev.title || '');
    setComment(rev.comment || '');
    setVerifiedPurchase(rev.verifiedPurchase !== false);
    setPhotos(Array.isArray(rev.photos) ? [...rev.photos] : []);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleSaveStats = async () => {
    const parsedRating = Math.min(5, Math.max(1, Math.round((Number(ratingValue) || 4.8) * 10) / 10));
    const parsedCount = Math.max(0, Math.round(Number(reviewsCountValue) || 0));
    setSavingStats(true);
    try {
      const updated = await updateProduct(product.id, {
        rating: parsedRating,
        reviewsCount: parsedCount
      });
      if (updated) {
        onProductUpdated(updated);
      } else {
        onProductUpdated({ ...product, rating: parsedRating, reviewsCount: parsedCount });
      }
      setRatingValue(parsedRating.toFixed(1));
      setReviewsCountValue(String(parsedCount));
      showToast(`Saved rating (${parsedRating.toFixed(1)}★) & count (${parsedCount.toLocaleString('en-IN')}) for ${product.name}`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update rating and review count', 'error');
    } finally {
      setSavingStats(false);
    }
  };

  const handleAutoCalcStats = () => {
    if (productReviews.length === 0) {
      showToast('No written reviews yet to auto-calculate from.', 'info');
      return;
    }
    const avg = productReviews.reduce((sum, r) => sum + Math.min(5, Math.max(1, Number(r.rating) || 5)), 0) / productReviews.length;
    setRatingValue((Math.round(avg * 10) / 10).toFixed(1));
    setReviewsCountValue(String(Math.max(Number(reviewsCountValue) || 0, productReviews.length)));
    showToast('Calculated from listed reviews. Click "Save Rating & Count" to apply.', 'info');
  };

  const handleUploadPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    if (photos.length + files.length > 6) {
      showToast('You can attach up to 6 photos per review.', 'error');
      return;
    }

    setUploadingPhoto(true);
    try {
      const session = await ensureAdminSession();
      const activeFbIdToken = firebaseUser ? await firebaseUser.getIdToken().catch(() => '') : '';
      const { pat, repo, hasGitHub } = getActiveGitHub();

      const authHeaders: Record<string, string> = {};
      if (session.token) authHeaders.Authorization = `Bearer ${session.token}`;
      else if (activeFbIdToken) authHeaders.Authorization = `Bearer ${activeFbIdToken}`;
      if (activeFbIdToken) authHeaders['X-Firebase-Id-Token'] = activeFbIdToken;
      if (pat) authHeaders['x-github-token'] = pat;
      if (repo) authHeaders['x-github-repo'] = repo;

      const uploadedUrls: string[] = [];

      for (const rawFile of files) {
        let compressedBase64 = '';
        try {
          compressedBase64 = await compressImageFile(rawFile, 1200, 0.82);
        } catch {
          compressedBase64 = '';
        }
        if (!compressedBase64) {
          compressedBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = reject;
            reader.readAsDataURL(rawFile);
          });
        }

        let finalUrl = '';
        let serverGithubSynced = false;
        let serverFilename = rawFile.name;

        if (session.token || activeFbIdToken) {
          try {
            const res = await fetch('/api/upload', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json', ...authHeaders },
              body: JSON.stringify({
                imageBase64: compressedBase64,
                filename: `review_${rawFile.name}`
              })
            });
            const ct = res.headers.get('content-type') || '';
            const data = ct.includes('application/json') ? await res.json().catch(() => null) : null;
            if (res.ok && data?.success && data?.url && !String(data.url).startsWith('data:')) {
              finalUrl = String(data.url);
              serverFilename = String(data.filename || data.name || rawFile.name);
              serverGithubSynced = Boolean(data.githubSynced);
            }
          } catch {
            // Fall back to direct GitHub upload
          }
        }

        if (hasGitHub && !serverGithubSynced) {
          const ghRes = await uploadImageToGitHubDirect({
            filename: serverFilename,
            dataUrlOrBase64: compressedBase64,
            token: pat,
            repo
          });
          if (ghRes.success && ghRes.url) {
            finalUrl = finalUrl || ghRes.url;
          }
        }

        if (!finalUrl) {
          throw new Error(`Could not upload "${rawFile.name}". Check your admin session or GitHub settings.`);
        }
        uploadedUrls.push(finalUrl);
      }

      setPhotos((prev) => [...prev, ...uploadedUrls].slice(0, 6));
      showToast(`Uploaded ${uploadedUrls.length} review photo${uploadedUrls.length > 1 ? 's' : ''}!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload review photo', 'error');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPhotoUrl = () => {
    const clean = photoUrlDraft.trim();
    if (!clean) return;
    if (!clean.startsWith('/') && !/^https?:\/\//i.test(clean)) {
      showToast('Please enter a valid http(s):// or /uploads/... image URL.', 'error');
      return;
    }
    if (photos.length >= 6) {
      showToast('Maximum 6 photos per review.', 'error');
      return;
    }
    setPhotos((prev) => [...prev, clean]);
    setPhotoUrlDraft('');
    setShowPhotoUrlInput(false);
  };

  const syncReviewsRemotely = async (nextAllReviews: Review[], commitMessage: string) => {
    const { pat, repo, hasGitHub } = getActiveGitHub();
    if (!hasGitHub) return;
    try {
      await syncReviewsToGitHubDirect({
        reviews: nextAllReviews,
        products: allProducts,
        commitMessage,
        token: pat,
        repo
      });
    } catch (gitErr: any) {
      console.warn('GitHub review sync note:', gitErr);
      showToast(`Saved locally, but GitHub sync failed: ${gitErr?.message || 'Check PAT'}`, 'info');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !comment.trim()) {
      showToast('Customer name and review comment are required.', 'error');
      return;
    }

    setSavingReview(true);
    try {
      const session = await ensureAdminSession();
      const activeFbIdToken = firebaseUser ? await firebaseUser.getIdToken().catch(() => '') : '';
      const { hasGitHub } = getActiveGitHub();
      if (!session.token && !activeFbIdToken && !hasGitHub) {
        showToast(session.error || 'Admin session required. Please sign in again.', 'error');
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session.token) headers.Authorization = `Bearer ${session.token}`;
      else if (activeFbIdToken) headers.Authorization = `Bearer ${activeFbIdToken}`;
      if (activeFbIdToken) headers['X-Firebase-Id-Token'] = activeFbIdToken;

      const payload = {
        customerName: customerName.trim(),
        city: city.trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        title: title.trim() || 'Verified Experience',
        comment: comment.trim(),
        photos,
        createdAt: normalizeDateInput(createdAt),
        verifiedPurchase,
        skipRecalc: true
      };

      if (editingReviewId) {
        const res = await fetch(`/api/reviews/${encodeURIComponent(editingReviewId)}`, {
          method: 'PUT',
          credentials: 'include',
          headers,
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);
        const updatedRev: Review = {
          ...(allReviews.find((r) => r.id === editingReviewId) || { id: editingReviewId, productId: product.id }),
          ...payload,
          ...(data && data.id && data.customerName ? data : {}),
          id: editingReviewId,
          productId: (allReviews.find((r) => r.id === editingReviewId)?.productId) || product.id,
          city: payload.city || undefined,
          photos: payload.photos.length > 0 ? payload.photos : undefined
        };
        if (!res.ok && !hasGitHub) {
          throw new Error(data?.error || `Failed to update review (HTTP ${res.status})`);
        }
        const nextAll = allReviews.map((r) => (r.id === editingReviewId ? updatedRev : r));
        setAllReviews(nextAll);
        await syncReviewsRemotely(nextAll, `chore(reviews): Update review by ${updatedRev.customerName} on ${product.name}`);
        showToast('Review updated successfully!', 'success');
        resetForm();
      } else {
        const res = await fetch(`/api/products/${encodeURIComponent(product.id)}/reviews`, {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);
        if (!res.ok && !hasGitHub) {
          throw new Error(data?.error || `Failed to add review (HTTP ${res.status})`);
        }
        const newRev: Review =
          data && data.id && data.customerName
            ? data
            : {
                id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                productId: product.id,
                ...payload,
                city: payload.city || undefined,
                photos: payload.photos.length > 0 ? payload.photos : undefined
              };
        const nextAll = [newRev, ...allReviews];
        setAllReviews(nextAll);
        await syncReviewsRemotely(nextAll, `chore(reviews): Add review by ${newRev.customerName} on ${product.name}`);
        showToast('New review added! Live on the product page.', 'success');
        resetForm();
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to save review', 'error');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (rev: Review) => {
    if (!window.confirm(`Delete review by "${rev.customerName}"?`)) return;
    try {
      const session = await ensureAdminSession();
      const activeFbIdToken = firebaseUser ? await firebaseUser.getIdToken().catch(() => '') : '';
      const { hasGitHub } = getActiveGitHub();
      const headers: Record<string, string> = {};
      if (session.token) headers.Authorization = `Bearer ${session.token}`;
      else if (activeFbIdToken) headers.Authorization = `Bearer ${activeFbIdToken}`;
      if (activeFbIdToken) headers['X-Firebase-Id-Token'] = activeFbIdToken;

      const res = await fetch(`/api/reviews/${encodeURIComponent(rev.id)}?skipRecalc=true`, {
        method: 'DELETE',
        credentials: 'include',
        headers
      });
      if (!res.ok && !hasGitHub) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Failed to delete review (HTTP ${res.status})`);
      }

      const nextAll = allReviews.filter((r) => r.id !== rev.id);
      setAllReviews(nextAll);
      if (editingReviewId === rev.id) resetForm();
      await syncReviewsRemotely(nextAll, `chore(reviews): Delete review by ${rev.customerName} on ${product.name}`);
      showToast('Review deleted.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete review', 'error');
    }
  };

  return (
    <div className="fixed inset-0 bg-neutral-950/75 z-50 flex items-center justify-center p-2 sm:p-4 backdrop-blur-xs">
      <div className="bg-white border border-neutral-300 w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl rounded-xs">
        {/* Header */}
        <div className="bg-neutral-950 text-white px-5 py-4 flex items-center justify-between gap-4 border-b border-neutral-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {product.images?.[0] && (
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-11 h-11 object-contain bg-white p-1 rounded-xs shrink-0"
              />
            )}
            <div className="min-w-0">
              <h2 className="font-black text-sm sm:text-base uppercase tracking-tight truncate">
                Reviews &amp; Ratings Manager
              </h2>
              <p className="text-[11px] text-neutral-400 truncate">
                {product.name} • SKU: {product.sku}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white cursor-pointer"
            aria-label="Close reviews manager"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1 text-xs">
          {/* 1. Star Rating & Total Count Override */}
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  Product Star Rating &amp; Total Ratings Count
                </h3>
                <p className="text-[11px] text-neutral-600">
                  Displayed on Home cards, Shop grid, Product page header, and Google Search stars.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoCalcStats}
                className="px-2.5 py-1.5 bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-800 text-[11px] font-bold rounded-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                Auto-Calc from Reviews
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Star Rating (1.0 – 5.0)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={ratingValue}
                  onChange={(e) => setRatingValue(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Total Star Ratings / Reviews Count</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={reviewsCountValue}
                  onChange={(e) => setReviewsCountValue(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs font-bold"
                />
              </div>
              <button
                type="button"
                onClick={handleSaveStats}
                disabled={savingStats}
                className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingStats ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Rating &amp; Count</span>
              </button>
            </div>
          </div>

          {/* 2. Add / Edit Review Form */}
          <form
            ref={formRef}
            onSubmit={handleSubmitReview}
            className="p-4 sm:p-5 bg-neutral-50 border border-neutral-200 rounded-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200">
              <h3 className="font-black text-xs uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                {editingReviewId ? (
                  <>
                    <Edit2 className="w-3.5 h-3.5 text-red-600" />
                    Editing Review
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-red-600" />
                    Add New Customer Review
                  </>
                )}
              </h3>
              {editingReviewId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] font-bold text-neutral-600 hover:text-neutral-900 underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1 text-[11px]">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Gurugram, Mumbai"
                  className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Review Date</label>
                <input
                  type="date"
                  value={createdAt}
                  onChange={(e) => setCreatedAt(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Star Rating *</label>
                <div className="flex items-center gap-1.5 bg-white border border-neutral-300 px-3 py-2 rounded-xs w-fit">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                      aria-label={`Set ${star} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating ? 'fill-amber-400 text-amber-500' : 'text-neutral-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-bold text-neutral-800">{rating}/5</span>
                </div>
              </div>

              <label className="flex items-center gap-2 font-bold text-neutral-800 cursor-pointer sm:pt-5">
                <input
                  type="checkbox"
                  checked={verifiedPurchase}
                  onChange={(e) => setVerifiedPurchase(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Show &ldquo;Verified Buyer&rdquo; badge</span>
              </label>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Review Headline / Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Super lightweight & crystal clear vision"
                className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1 text-[11px]">Review Comment *</label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write the customer review feedback..."
                className="w-full p-2.5 bg-white border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
              />
            </div>

            {/* Review Photos */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-neutral-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-red-600" />
                  Customer Photos ({photos.length}/6)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingPhoto || photos.length >= 6}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-[11px] rounded-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5 text-red-400" />}
                    <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPhotoUrlInput((v) => !v)}
                    className="px-2.5 py-1.5 bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-700 font-bold text-[11px] rounded-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Add URL</span>
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleUploadPhotos(e.target.files)}
              />

              {showPhotoUrlInput && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={photoUrlDraft}
                    onChange={(e) => setPhotoUrlDraft(e.target.value)}
                    placeholder="https://... or /uploads/photo.webp"
                    className="flex-1 p-2 bg-white border border-neutral-300 rounded-xs font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoUrl}
                    className="px-3 py-1.5 bg-red-600 text-white font-bold rounded-xs cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              )}

              {photos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {photos.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative group w-16 h-16 border border-neutral-300 bg-white rounded-xs overflow-hidden">
                      <img src={url} alt={`Review photo ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 bg-neutral-900/80 text-white rounded-full p-0.5 hover:bg-red-600 cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {editingReviewId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-700 font-bold uppercase tracking-wider rounded-xs cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={savingReview || uploadingPhoto}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold uppercase tracking-wider rounded-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingReview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{editingReviewId ? 'Save Review Changes' : 'Add Review'}</span>
              </button>
            </div>
          </form>

          {/* 3. Existing Reviews List */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-black text-xs uppercase tracking-wider text-neutral-900">
                Existing Reviews ({productReviews.length})
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, city, or text..."
                  className="w-full pl-8 pr-3 py-1.5 border border-neutral-300 rounded-xs bg-white text-xs"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-neutral-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading reviews...
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="py-8 text-center text-neutral-500 bg-neutral-50 border border-dashed border-neutral-300 rounded-xs">
                {searchQuery ? 'No matching reviews found.' : 'No written reviews yet for this product. Add your first review above.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-3.5 border rounded-xs space-y-2 ${
                      editingReviewId === rev.id
                        ? 'border-red-500 bg-red-50/40'
                        : 'border-neutral-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-neutral-900">{rev.customerName}</span>
                          {rev.city && (
                            <span className="text-[11px] text-neutral-600 inline-flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 text-neutral-400" />
                              {rev.city}
                            </span>
                          )}
                          {rev.verifiedPurchase !== false && (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded-xs inline-flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" />
                              Verified
                            </span>
                          )}
                          <span className="text-[10px] text-neutral-500 inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-neutral-400" />
                            {rev.createdAt}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= Number(rev.rating || 5)
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-neutral-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditReview(rev)}
                          className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold text-[11px] rounded-xs inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xs cursor-pointer"
                          title="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {rev.title && <div className="font-bold text-neutral-900">{rev.title}</div>}
                    <p className="text-neutral-600 leading-relaxed">{rev.comment}</p>

                    {Array.isArray(rev.photos) && rev.photos.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.photos.map((url, idx) => (
                          <button
                            key={`${rev.id}-photo-${idx}`}
                            type="button"
                            onClick={() => setPreviewPhoto(url)}
                            className="w-14 h-14 border border-neutral-200 rounded-xs overflow-hidden bg-neutral-50 cursor-pointer hover:border-neutral-900"
                          >
                            <img src={url} alt={`Customer photo ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Photo Lightbox Preview */}
      {previewPhoto && (
        <div
          className="fixed inset-0 bg-black/85 z-[60] flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewPhoto(null)}
            className="absolute top-4 right-4 text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-7 h-7" />
          </button>
          <img
            src={previewPhoto}
            alt="Review photo full preview"
            className="max-w-full max-h-[85vh] object-contain rounded-xs"
          />
        </div>
      )}
    </div>
  );
};
