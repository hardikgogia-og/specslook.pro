import React, { useState, useEffect, useRef } from 'react';
import {
  Heart,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  Star,
  Check,
  Ruler,
  MessageSquare,
  ArrowLeft,
  Share2,
  Lock,
  Eye,
  FileText,
  Calendar,
  Bell,
  X,
  ZoomIn,
  MapPin
} from 'lucide-react';
import { Product, Review, LensAddon, EYEGLASS_LENS_ADDONS, SUNGLASS_LENS_ADDONS, ATTACHMENT_LENS_ADDONS, SINGLE_VISION_LENS_ADDONS } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { FactoryDirectSection } from '../components/FactoryDirectSection.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { LensSelectionDrawer } from '../components/LensSelectionDrawer.tsx';
import { updateSEO } from '../utils/seo.ts';
import { trackViewContent } from '../utils/analytics.ts';
import { getProductRestockInfo } from '../utils/preBook.ts';
import { FormattedDescription } from '../components/FormattedDescription.tsx';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';
import { SPECSLOOK_6IN1_PRODUCT_ID, SPECSLOOK_6IN1_REVIEWS } from '../data/specslook6in1Reviews.ts';

export const ProductDetailView: React.FC = () => {
  const { products, cart, viewParams, navigateTo, addToCart, toggleWishlist, isInWishlist, showToast, setIsCartOpen } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [visibleReviewsCount, setVisibleReviewsCount] = useState(5);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Active selections
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const lightboxTouchStartX = useRef<number | null>(null);
  const lightboxTouchStartY = useRef<number | null>(null);
  const lightboxTouchEndX = useRef<number | null>(null);
  const mouseStartX = useRef<number | null>(null);
  const mouseEndX = useRef<number | null>(null);
  const isMouseDraggingRef = useRef(false);
  const pushedLightboxHistoryRef = useRef(false);
  const primaryLensCtaRef = useRef<HTMLButtonElement | null>(null);
  const [isInlineLensCtaVisible, setIsInlineLensCtaVisible] = useState(true);
  const [selectedLensAddon, setSelectedLensAddon] = useState<LensAddon>(EYEGLASS_LENS_ADDONS[0]);
  const [quantity, setQuantity] = useState(1);
  const [isLensDrawerOpen, setIsLensDrawerOpen] = useState(false);

  const openLightbox = () => {
    // Only open fullscreen viewer on mobile and tablet devices (< 1024px)
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
    setIsLightboxOpen(true);
    if (!pushedLightboxHistoryRef.current) {
      try {
        window.history.pushState({ specslookLightbox: true }, '');
        pushedLightboxHistoryRef.current = true;
      } catch {
        // Ignore history API restrictions
      }
    }
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
    if (typeof window !== 'undefined' && pushedLightboxHistoryRef.current) {
      pushedLightboxHistoryRef.current = false;
      try {
        if (window.history.state?.specslookLightbox) {
          window.history.back();
        }
      } catch {
        // Ignore history API restrictions
      }
    }
  };

  // Review Form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerCity, setReviewerCity] = useState('');
  const [reviewerRating, setReviewerRating] = useState(5);
  const [reviewerTitle, setReviewerTitle] = useState('');
  const [reviewerComment, setReviewerComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewPhotoPreview, setReviewPhotoPreview] = useState<string | null>(null);

  // Reset paginated review count, quantity, and gallery state when switching products
  useEffect(() => {
    setVisibleReviewsCount(5);
    setQuantity(1);
    setActiveImageIndex(0);
    setIsLightboxOpen(false);
    pushedLightboxHistoryRef.current = false;
  }, [product?.id]);

  // Lock body scroll and handle keyboard + mobile back button when fullscreen image viewer is open
  useEffect(() => {
    if (!isLightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      const imgCount = product?.images?.length || 1;
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight' && imgCount > 1) {
        setActiveImageIndex((prev) => (prev + 1) % imgCount);
      } else if (e.key === 'ArrowLeft' && imgCount > 1) {
        setActiveImageIndex((prev) => (prev - 1 + imgCount) % imgCount);
      }
    };

    const handlePopState = () => {
      pushedLightboxHistoryRef.current = false;
      setIsLightboxOpen(false);
    };

    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        closeLightbox();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('resize', handleResize);
    };
  }, [isLightboxOpen, product?.images?.length]);

  // Helper to resolve lens add-on based on category
  const getInitialAddon = (catName?: string) => {
    const isAtt = Boolean(catName && (catName.toLowerCase().includes('attachment') || catName.toLowerCase().includes('clip')));
    const isSun = Boolean(catName && catName.toLowerCase().includes('sunglass'));
    const isEye = Boolean(catName && catName.toLowerCase().includes('eyeglass'));
    if (isAtt) return ATTACHMENT_LENS_ADDONS[0];
    if (isSun) return SUNGLASS_LENS_ADDONS[0];
    if (isEye) return EYEGLASS_LENS_ADDONS[0];
    return {
      id: 'none',
      name: 'Standard Option',
      price: 0,
      description: 'Standard product option',
      features: []
    };
  };

  useEffect(() => {
    // 1. Determine target identifier from viewParams, window pathname, search params, or hash
    let target = (viewParams.slug || viewParams.id || '').toString().trim();

    if (!target && typeof window !== 'undefined') {
      const safeDecode = (v: string) => {
        try { return decodeURIComponent(v); } catch { return v; }
      };
      const path = window.location.pathname;
      const match = path.match(/^\/(?:product|products)\/([^/]+)/i);
      if (match && match[1]) {
        target = safeDecode(match[1].trim());
      } else {
        const search = new URLSearchParams(window.location.search);
        const qTarget = search.get('product') || search.get('slug') || search.get('id');
        if (qTarget) {
          target = safeDecode(qTarget.trim());
        } else {
          const hash = window.location.hash.replace('#', '');
          const hashMatch = hash.match(/^(?:product|products)\/([^/]+)/i);
          if (hashMatch && hashMatch[1]) {
            target = safeDecode(hashMatch[1].trim());
          }
        }
      }
    }

    // 2. Find product directly in memory from StoreContext (instant, offline, resilient)
    let found: Product | undefined;
    if (products && products.length > 0) {
      if (target) {
        const lowerTarget = target.toLowerCase();
        found = products.find(p =>
          p && (
            (p.slug || '').toLowerCase() === lowerTarget ||
            (p.id || '').toLowerCase() === lowerTarget ||
            (p.sku && p.sku.toLowerCase() === lowerTarget)
          )
        );

        // Fuzzy fallback if exact slug didn't match (including legacy chromance -> polarvue)
        if (!found) {
          const aliasTarget = lowerTarget.replace(/chromance/g, 'polarvue');
          found = products.find(p => {
            if (!p) return false;
            const slugLower = (p.slug || '').toLowerCase();
            const nameLower = (p.name || '').toLowerCase();
            return (
              slugLower === aliasTarget ||
              (slugLower && slugLower.includes(lowerTarget)) ||
              (slugLower && lowerTarget.includes(slugLower)) ||
              (nameLower && nameLower.includes(lowerTarget))
            );
          });
        }
      }

      // Keep matched product exact/aliased; avoid soft-404 rendering products[0] for nonexistent slugs
      if (!found && !target) {
        found = products[0];
      }
    }

    if (found) {
      setProduct(found);
      setActiveImageIndex(0);
      setSelectedLensAddon(getInitialAddon(found.category));
      const initialReviews = found.id === SPECSLOOK_6IN1_PRODUCT_ID ? SPECSLOOK_6IN1_REVIEWS : [];
      setReviews(initialReviews);
      setRelated(products.filter(p => p.id !== found!.id && (p.category === found!.category || p.brand === found!.brand)).slice(0, 4));
      setLoading(false);

      // Update dynamic SEO & Schema.org JSON-LD for this product (including reviews)
      try {
        const catLower = (found.category || '').toLowerCase();
        const categoryCanonical = catLower === 'sunglasses'
          ? '/product-category/sunglasses/'
          : catLower === 'attachments'
          ? '/product-category/attachments/'
          : '/product-category/eyeglasses/';

        updateSEO({
          title: `${found.name} | Specslook Eyewear`,
          description: plainTextFromDescription(found.shortDescription || found.description) || `Shop ${found.name} handcrafted with Japanese titanium & Italian acetate. Complimentary shipping above ₹999 & easy returns.`,
          canonicalPath: `/product/${found.slug}/`,
          ogImage: found.images?.[0],
          ogType: 'product',
          product: found,
          reviews: initialReviews,
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: found.category || 'Shop', url: categoryCanonical },
            { name: found.name, url: `/product/${found.slug}/` }
          ]
        });
      } catch (seoErr) {
        console.warn('ProductDetailView SEO error:', seoErr);
      }

      // Fire ecommerce ViewContent
      try {
        trackViewContent(found);
      } catch (analyticsErr) {
        console.warn('trackViewContent error:', analyticsErr);
      }

      // Persist recently viewed product IDs locally
      try {
        const key = 'specslook_recently_viewed';
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        const existing: string[] = Array.isArray(parsed) ? parsed : [];
        const updated = [found.id, ...existing.filter((id) => id !== found!.id)].slice(0, 8);
        localStorage.setItem(key, JSON.stringify(updated));
      } catch {}
    } else if (products && products.length > 0 && target) {
      setProduct(null);
      setLoading(false);
    }

    // 3. Attempt background fetch to get latest database updates or user reviews
    const fetchTarget = target || found?.slug || found?.id;
    let cancelled = false;
    if (fetchTarget) {
      fetch(`/api/products/${encodeURIComponent(fetchTarget)}`)
        .then(async res => {
          if (!res.ok) return null;
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) return null;
          return res.json();
        })
        .then(async data => {
          if (cancelled) return;
          if (data && data.product && !Array.isArray(data)) {
            setProduct(data.product);
            if (Array.isArray(data.reviews)) {
              setReviews(data.reviews.length > 0 ? data.reviews : (data.product.id === SPECSLOOK_6IN1_PRODUCT_ID ? SPECSLOOK_6IN1_REVIEWS : []));
            }
            if (data.related && data.related.length > 0) {
              setRelated(data.related);
            }
            return;
          }

          // Fallback for static/Vercel deployments where /api/products/:slug returns the product list
          const revProdKey = found?.id || fetchTarget;
          const revRes = await fetch(`/api/products/${encodeURIComponent(revProdKey)}/reviews?_t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
          if (revRes && revRes.ok) {
            const revCt = revRes.headers.get('content-type') || '';
            if (revCt.includes('application/json')) {
              const revData = await revRes.json().catch(() => null);
              if (!cancelled && Array.isArray(revData) && revData.length > 0) {
                setReviews(revData);
                return;
              }
            }
          }

          const staticDbRes = await fetch(`/data/specslook_db.json?_t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
          if (staticDbRes && staticDbRes.ok) {
            const dbJson = await staticDbRes.json().catch(() => null);
            if (!cancelled && Array.isArray(dbJson?.reviews)) {
              const matchIds = new Set<string>([fetchTarget, found?.id || '', found?.slug || ''].filter(Boolean));
              const matchedReviews = dbJson.reviews.filter((r: Review) => matchIds.has(r.productId));
              if (matchedReviews.length > 0) {
                setReviews(matchedReviews);
              }
            }
          }
        })
        .catch(err => {
          console.warn('Background product sync: using client memory catalog:', err);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [viewParams.id, viewParams.slug, products]);

  // Keep Schema.org JSON-LD reviews synchronized when reviews load from API or after submission
  useEffect(() => {
    if (!product || reviews.length === 0) return;
    try {
      const catLower = (product.category || '').toLowerCase();
      const categoryCanonical = catLower === 'sunglasses'
        ? '/product-category/sunglasses/'
        : catLower === 'attachments'
        ? '/product-category/attachments/'
        : '/product-category/eyeglasses/';

      updateSEO({
        title: `${product.name} | Specslook Eyewear`,
        description: plainTextFromDescription(product.shortDescription || product.description) || `Shop ${product.name} handcrafted with Japanese titanium & Italian acetate. Complimentary shipping above ₹999 & easy returns.`,
        canonicalPath: `/product/${product.slug}/`,
        ogImage: product.images?.[0],
        ogType: 'product',
        product,
        reviews,
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: product.category || 'Shop', url: categoryCanonical },
          { name: product.name, url: `/product/${product.slug}/` }
        ]
      });
    } catch {
      // Ignore non-critical SEO sync errors
    }
  }, [product, reviews]);

  // Collapse the sticky bottom "Select Lenses" bar when the in-page button is visible
  const observerCatLower = (product?.category || '').toLowerCase();
  const hasLensOptionsForObserver = Boolean(
    observerCatLower.includes('eyeglass') ||
    observerCatLower.includes('sunglass') ||
    observerCatLower.includes('attachment') ||
    observerCatLower.includes('clip')
  );
  const isSoldOutForObserver = product ? getProductRestockInfo(product).isSoldOut : false;

  useEffect(() => {
    const el = primaryLensCtaRef.current;
    if (loading || !product || !hasLensOptionsForObserver || !el) {
      setIsInlineLensCtaVisible(true);
      return;
    }

    const checkInView = () => {
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      setIsInlineLensCtaVisible(rect.bottom > 0 && rect.top < viewportHeight);
    };

    checkInView();

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setIsInlineLensCtaVisible(entry.isIntersecting);
        },
        { threshold: 0.05 }
      );
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('scroll', checkInView, { passive: true });
    window.addEventListener('resize', checkInView);
    return () => {
      window.removeEventListener('scroll', checkInView);
      window.removeEventListener('resize', checkInView);
    };
  }, [product?.id, loading, hasLensOptionsForObserver, isSoldOutForObserver]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-neutral-900 border-t-red-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">Loading Optics...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-neutral-900 mb-2">Eyewear model not found</h2>
        <button
          onClick={() => navigateTo('shop')}
          className="text-xs font-bold uppercase tracking-wider text-red-600 hover:underline"
        >
          Return to All Frames &rarr;
        </button>
      </div>
    );
  }

  const isEyeglasses = Boolean(product.category && product.category.toLowerCase().includes('eyeglass'));
  const isSunglasses = Boolean(product.category && product.category.toLowerCase().includes('sunglass'));
  const isAttachment = Boolean(
    product.category && (
      product.category.toLowerCase().includes('attachment') ||
      product.category.toLowerCase().includes('clip')
    )
  );
  const availableLensAddons: LensAddon[] = isAttachment
    ? ATTACHMENT_LENS_ADDONS
    : isEyeglasses
      ? EYEGLASS_LENS_ADDONS
      : isSunglasses
        ? SUNGLASS_LENS_ADDONS
        : [];

  const allImages = (product.images && product.images.length > 0)
    ? product.images
    : ['https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80'];

  const currentImage = allImages[activeImageIndex] || allImages[0];
  const inWishlist = isInWishlist(product.id);
  const safeSalePrice = Number(product.salePrice) || Number(product.price) || 0;
  const safeMrpPrice = Number(product.price) || safeSalePrice;
  const discountPercent = safeMrpPrice > 0 && safeMrpPrice > safeSalePrice
    ? Math.round(((safeMrpPrice - safeSalePrice) / safeMrpPrice) * 100)
    : 0;

  const effectiveUnitPrice = safeSalePrice + (Number(selectedLensAddon?.price) || 0);
  const restockInfo = getProductRestockInfo(product);
  const isSoldOut = restockInfo.isSoldOut;
  const isPreBookEnabled = restockInfo.isPreBook;
  const restockLabel = restockInfo.restockLabel;

  const handleAddToCart = () => {
    addToCart(product, undefined, quantity, selectedLensAddon.name, selectedLensAddon);
  };

  const handleBuyNow = () => {
    addToCart(product, undefined, quantity, selectedLensAddon.name, selectedLensAddon);
    setIsCartOpen(false);
    navigateTo('checkout');
  };

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({
        title: product.name,
        text: `Check out ${product.name} on Specslook`,
        url: window.location.href
      }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href)
        .then(() => showToast('Product link copied to clipboard'))
        .catch(() => showToast('Unable to copy link', 'error'));
    } else {
      showToast('Share link ready: copy from your browser address bar', 'info');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName || !reviewerComment) return;
    setSubmittingReview(true);

    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: reviewerName,
          city: reviewerCity.trim() || undefined,
          rating: reviewerRating,
          title: reviewerTitle,
          comment: reviewerComment
        })
      });

      const newReview = await res.json();
      if (res.ok) {
        setReviews(prev => [newReview, ...prev]);
        setShowReviewForm(false);
        setReviewerName('');
        setReviewerCity('');
        setReviewerTitle('');
        setReviewerComment('');
        showToast('Thank you! Your review has been published.');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="bg-white min-h-screen pb-24">
      {/* Breadcrumb Bar (Hidden on mobile per user request) */}
      <div className="hidden md:flex max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 border-b border-neutral-200 text-xs font-medium text-neutral-500 items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => navigateTo('home')} className="hover:text-neutral-900">Home</button>
          <span>/</span>
          <button onClick={() => navigateTo('shop', { category: product.category })} className="hover:text-neutral-900">{product.category}</button>
          <span>/</span>
          <span className="text-neutral-900 font-bold truncate max-w-xs">{product.name}</span>
        </div>

        <button
          onClick={() => navigateTo('shop')}
          className="flex items-center gap-1 text-neutral-700 hover:text-red-600 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Catalog</span>
        </button>
      </div>

      {/* Main Product Showcase Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* LEFT: Product Images Gallery (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Primary Large Image (Tap to open fullscreen, swipe on mobile) */}
            <div
              className="relative aspect-square sm:aspect-4/3 bg-white border border-neutral-200 rounded-xs overflow-hidden cursor-pointer lg:cursor-default select-none touch-pan-y flex items-center justify-center p-2 sm:p-4"
              role="button"
              tabIndex={0}
              aria-label="Open product image fullscreen"
              onClick={() => {
                if (didSwipeRef.current) {
                  didSwipeRef.current = false;
                  return;
                }
                openLightbox();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openLightbox();
                }
              }}
              onTouchStart={(e) => {
                didSwipeRef.current = false;
                touchStartX.current = e.touches[0].clientX;
                touchStartY.current = e.touches[0].clientY;
                touchEndX.current = e.touches[0].clientX;
              }}
              onTouchMove={(e) => {
                touchEndX.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null || touchEndX.current === null || touchStartY.current === null) return;
                const dx = touchStartX.current - touchEndX.current;
                const dy = touchStartY.current - (e.changedTouches[0]?.clientY ?? touchStartY.current);
                if (allImages.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                  didSwipeRef.current = true;
                  if (dx > 0) {
                    setActiveImageIndex((prev) => (prev + 1) % allImages.length);
                  } else {
                    setActiveImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
                  }
                }
                touchStartX.current = null;
                touchStartY.current = null;
                touchEndX.current = null;
              }}
              onMouseDown={(e) => {
                if (allImages.length <= 1 || e.button !== 0) return;
                didSwipeRef.current = false;
                isMouseDraggingRef.current = true;
                mouseStartX.current = e.clientX;
                mouseEndX.current = e.clientX;
              }}
              onMouseMove={(e) => {
                if (!isMouseDraggingRef.current) return;
                mouseEndX.current = e.clientX;
              }}
              onMouseUp={() => {
                if (isMouseDraggingRef.current && mouseStartX.current !== null && mouseEndX.current !== null) {
                  const dx = mouseStartX.current - mouseEndX.current;
                  if (allImages.length > 1 && Math.abs(dx) > 40) {
                    didSwipeRef.current = true;
                    if (dx > 0) {
                      setActiveImageIndex((prev) => (prev + 1) % allImages.length);
                    } else {
                      setActiveImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
                    }
                  }
                }
                isMouseDraggingRef.current = false;
                mouseStartX.current = null;
                mouseEndX.current = null;
              }}
              onMouseLeave={() => {
                isMouseDraggingRef.current = false;
                mouseStartX.current = null;
                mouseEndX.current = null;
              }}
            >
              {discountPercent > 0 && (
                <div className="absolute top-4 left-4 z-10 bg-red-600 text-white text-xs font-extrabold px-2.5 py-1 uppercase tracking-wider shadow-sm pointer-events-none">
                  {discountPercent}% OFF
                </div>
              )}
              {product.specifications?.isPolarized && (
                <div className="absolute top-4 right-4 z-10 bg-neutral-950 text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-widest border border-neutral-800 flex items-center gap-1 pointer-events-none">
                  <ShieldCheck className="w-3 h-3 text-amber-400" />
                  POLARIZED SPECPOLAR
                </div>
              )}

              <img
                src={currentImage}
                alt={product.name}
                loading="eager"
                decoding="async"
                draggable={false}
                {...({ fetchPriority: 'high' } as any)}
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.onerror = null;
                  img.src = 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80';
                }}
                className="w-full h-full object-contain object-center"
              />

              {/* Bottom-left tap-to-zoom badge & counter (mobile/tablet only) */}
              <div className="absolute bottom-4 left-4 z-10 flex lg:hidden items-center gap-1.5 bg-neutral-950/75 text-white text-[10px] font-bold px-2.5 py-1 rounded-xs backdrop-blur-xs pointer-events-none">
                <ZoomIn className="w-3 h-3" />
                <span>{allImages.length > 1 ? `${activeImageIndex + 1} / ${allImages.length}` : 'View'}</span>
              </div>

              {/* Swipe indicator dots */}
              {allImages.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 pointer-events-none bg-neutral-950/20 px-2 py-1 rounded-full">
                  {allImages.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeImageIndex ? 'w-4 bg-[#EA1D24] shadow-sm' : 'w-1.5 bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Action shortcuts */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleShare();
                }}
                aria-label="Share product"
                className="absolute bottom-4 right-4 z-10 p-2 bg-white/90 hover:bg-white text-neutral-700 rounded-full shadow-xs transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            {/* Thumbnail Strip */}
            {allImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-20 aspect-4/3 bg-white border rounded-xs overflow-hidden shrink-0 transition-all cursor-pointer flex items-center justify-center p-1 ${
                      activeImageIndex === idx
                        ? 'border-neutral-950 ring-2 ring-neutral-950'
                        : 'border-neutral-200 hover:border-neutral-400 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} angle ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80';
                      }}
                      className="w-full h-full object-contain object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Product Ordering Details (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Header info */}
            <div>
              <div className="flex items-center justify-between text-xs text-neutral-500 uppercase tracking-widest font-semibold mb-1">
                <span>{product.brand} • {product.category}</span>
                <span className="text-neutral-400">SKU: {product.sku}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-900">
                {product.name}
              </h1>

              {/* Star Rating Strip */}
              <div className="flex items-center gap-2 mt-2">
                <div className="flex text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${i < Math.floor(Number(product.rating) || 4.8) ? 'fill-amber-400' : 'text-neutral-300'}`}
                    />
                  ))}
                </div>
                <span className="text-xs font-bold text-neutral-900">{(Number(product.rating) || 4.8).toFixed(1)}</span>
                <span className="text-xs text-neutral-500 font-medium">
                  ({Math.max(Number(product.reviewsCount) || 0, reviews.length).toLocaleString('en-US')} reviews)
                </span>
              </div>
            </div>

            {/* Pricing Area */}
            <div className="bg-neutral-50 p-4 border border-neutral-200 rounded-xs flex items-baseline justify-between">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                    ₹{safeSalePrice.toLocaleString('en-IN')}
                  </span>
                  {safeMrpPrice > safeSalePrice && (
                    <span className="text-sm text-neutral-400 line-through">
                      ₹{safeMrpPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-neutral-500 font-medium block">
                  Inclusive of all taxes & complimentary insured protective hard case.
                </span>
                <span className="text-[11px] text-neutral-800 font-semibold block mt-1">
                  Factory-direct craftsmanship &mdash; zero middlemen or licensing markups.
                </span>
              </div>

              <div className="text-right shrink-0">
                <span className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded-xs inline-block ${
                  product.stock <= 0
                    ? 'bg-neutral-950 text-white'
                    : product.stock <= 5
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {product.stock <= 0
                    ? 'Sold Out'
                    : product.stock <= 5
                    ? `Only ${product.stock} left in stock`
                    : `In Stock (${product.stock})`}
                </span>
                {isPreBookEnabled && (
                  <span className="block text-[10px] font-bold text-red-600 mt-1">
                    Restock: {restockLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Lens Options Card */}
            {availableLensAddons.length > 0 && (
              <div className="border border-neutral-200 bg-white p-3.5 sm:p-4 rounded-xs space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-neutral-900 block">
                      Lens & Power Options
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      Select prescription lenses or buy frame only
                    </span>
                  </div>
                  {selectedLensAddon.price > 0 ? (
                    <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-xs">
                      +₹{selectedLensAddon.price.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="bg-neutral-100 text-neutral-700 text-[10px] font-bold px-2 py-0.5 rounded-xs">
                      Demo Lenses (₹0)
                    </span>
                  )}
                </div>

                {/* Quick Dual Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Card 1: Buy Frame Only */}
                  <button
                    type="button"
                    onClick={() => {
                      const demo = isSunglasses ? SUNGLASS_LENS_ADDONS[0] : SINGLE_VISION_LENS_ADDONS[0];
                      setSelectedLensAddon(demo);
                      showToast('Frame only selected with zero-power demo lenses', 'info');
                    }}
                    className={`p-3 border rounded-xs text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      selectedLensAddon.id === 'none' || selectedLensAddon.id === 'sg-standard'
                        ? 'border-neutral-900 bg-neutral-50 ring-1 ring-neutral-900'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0 ${
                        selectedLensAddon.id === 'none' || selectedLensAddon.id === 'sg-standard'
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-300'
                      }`}
                    >
                      {(selectedLensAddon.id === 'none' || selectedLensAddon.id === 'sg-standard') && (
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-xs text-neutral-900 block">
                        {isSunglasses ? 'Non-Powered Sun Lenses' : 'Buy Frame Only'}
                      </span>
                      <span className="text-[10px] text-neutral-500 block leading-tight mt-0.5">
                        {isSunglasses ? '100% UV400 sun protection included' : 'Fitted with clear demo lenses'}
                      </span>
                      <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-xs inline-block mt-1.5">
                        ₹0 Extra
                      </span>
                    </div>
                  </button>

                  {/* Card 2: Select Lenses (Opens Drawer) */}
                  <button
                    type="button"
                    onClick={() => setIsLensDrawerOpen(true)}
                    className={`p-3 border rounded-xs text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      selectedLensAddon.id !== 'none' && selectedLensAddon.id !== 'sg-standard'
                        ? 'border-red-600 bg-red-50/40 ring-1 ring-red-600'
                        : 'border-red-600/70 hover:border-red-600 bg-red-50/20'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0 ${
                        selectedLensAddon.id !== 'none' && selectedLensAddon.id !== 'sg-standard'
                          ? 'border-red-600 bg-red-600 text-white'
                          : 'border-red-400'
                      }`}
                    >
                      {selectedLensAddon.id !== 'none' && selectedLensAddon.id !== 'sg-standard' && (
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-red-600" />
                        <span className="font-bold text-xs text-neutral-900 block">Select Lenses</span>
                      </div>
                      <span className="text-[10px] text-neutral-600 block leading-tight mt-0.5">
                        {isSunglasses ? 'Single Vision UV400, Progressive UV400' : 'Single Vision, Bi-Focal, Progressive'}
                      </span>
                      <span className="text-[10px] font-extrabold text-red-600 bg-red-100/70 px-1.5 py-0.2 rounded-xs inline-block mt-1.5">
                        {isSunglasses ? 'From +₹899 (50% OFF)' : 'From +₹299 (50% OFF)'}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Selected Lens Display Strip */}
                <div className="flex items-center justify-between p-2.5 bg-neutral-50 border border-neutral-200 rounded-xs text-xs">
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="text-[10px] uppercase font-black text-neutral-500">Lens:</span>
                    <span className="font-bold text-neutral-900 truncate">{selectedLensAddon.name}</span>
                    {selectedLensAddon.price > 0 && (
                      <span className="text-[10px] font-black text-red-600 shrink-0">
                        (+₹{selectedLensAddon.price.toLocaleString('en-IN')})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsLensDrawerOpen(true)}
                    className="text-[11px] font-black text-red-600 hover:text-red-700 underline uppercase tracking-wider shrink-0 cursor-pointer"
                  >
                    {selectedLensAddon.id === 'none' || selectedLensAddon.id === 'sg-standard' ? 'Select Lenses' : 'Change Lens'}
                  </button>
                </div>
              </div>
            )}

            {/* Total Item Calculation Strip */}
            <div className="p-3 bg-neutral-100/90 border border-neutral-200 rounded-xs flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-neutral-900 uppercase tracking-wider">Total Item Price: </span>
                <span className="text-neutral-600 font-medium">
                  ₹{safeSalePrice.toLocaleString('en-IN')} {(selectedLensAddon?.price || 0) > 0 && `+ ₹${(selectedLensAddon.price || 0).toLocaleString('en-IN')} (${selectedLensAddon.name})`}
                </span>
              </div>
              <div className="text-right">
                <span className="text-base font-black text-neutral-900">
                  ₹{(effectiveUnitPrice * quantity).toLocaleString('en-IN')}
                </span>
                {quantity > 1 && <span className="text-[10px] text-neutral-500 block">({quantity} × ₹{effectiveUnitPrice.toLocaleString('en-IN')})</span>}
              </div>
            </div>

            {/* Frame Dimensions Guide */}
            <div className="bg-neutral-100/70 p-3.5 border border-neutral-200 rounded-xs flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-neutral-600" />
                <span className="font-bold text-neutral-800">Dimensions:</span>
                <span className="text-neutral-600">
                  {product.specifications?.lensWidthMm || '52'}-{product.specifications?.bridgeMm || '18'}-{product.specifications?.templeLengthMm || '140'} mm
                </span>
              </div>
              <span className="text-[11px] text-neutral-700 uppercase tracking-wider font-bold">
                Fit: {product.specifications?.fit || 'Standard'}
              </span>
            </div>

            {/* Action Buttons: Pre-Book Now (if Sold Out) OR Select Lenses / Add to Bag / Buy Now */}
            <div className="space-y-2.5 pt-2">
              {isSoldOut ? (
                <>
                  <div className="bg-amber-50 border border-amber-300 p-4 rounded-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-widest text-neutral-950">
                        Sold Out &bull; Pre-Book Open
                      </span>
                      <span className="bg-red-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs">
                        Restock: {restockInfo.restockNumeric}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>Restock &amp; Dispatch Date: {restockLabel}</span>
                    </p>
                    <p className="text-[11px] text-neutral-700 leading-relaxed">
                      Complete full payment &amp; shipping details at checkout to reserve your pair. Your order will be dispatched on <strong>{restockLabel}</strong>.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex gap-3">
                      <button
                        ref={availableLensAddons.length > 0 ? primaryLensCtaRef : undefined}
                        id="detail-prebook-cta"
                        type="button"
                        onClick={() => {
                          if (availableLensAddons.length > 0) {
                            setIsLensDrawerOpen(true);
                          } else {
                            handleBuyNow();
                          }
                        }}
                        className="flex-1 bg-red-600 hover:bg-neutral-950 text-white text-xs sm:text-sm font-black py-3.5 px-4 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer rounded-xs"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>{availableLensAddons.length > 0 ? 'Select Lenses & Pre-Book' : 'Pre-Book & Pay Now'}</span>
                      </button>

                      {/* Wishlist */}
                      <button
                        onClick={() => toggleWishlist(product)}
                        aria-label="Wishlist"
                        className={`p-3.5 border rounded-xs transition-colors ${
                          inWishlist ? 'border-red-600 text-red-600 bg-red-50' : 'border-neutral-300 text-neutral-700 hover:border-neutral-900'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${inWishlist ? 'fill-red-600' : ''}`} />
                      </button>
                    </div>

                    {availableLensAddons.length > 0 && (
                      <button
                        type="button"
                        onClick={handleBuyNow}
                        className="w-full bg-neutral-900 hover:bg-neutral-950 text-white text-xs font-extrabold py-3 px-4 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 cursor-pointer rounded-xs"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Quick Pre-Book (Frame Only) &bull; ₹{effectiveUnitPrice.toLocaleString('en-IN')}</span>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Primary "Select Lenses" button */}
                  {availableLensAddons.length > 0 && (
                    <button
                      ref={primaryLensCtaRef}
                      id="detail-select-lenses-cta"
                      type="button"
                      onClick={() => setIsLensDrawerOpen(true)}
                      className="w-full bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-black py-3.5 px-4 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer rounded-xs"
                    >
                      <Sparkles className="w-4 h-4 text-white" />
                      <span>
                        {selectedLensAddon.price > 0
                          ? `Change Lenses (${selectedLensAddon.name})`
                          : 'Select Lenses'}
                      </span>
                    </button>
                  )}

                  {(() => {
                    const maxProductStock = Math.max(0, Number(product.stock) || 0);
                    const qtyInCart = cart.reduce((sum, ci) => (ci.productId === product.id && !ci.variantId ? sum + Math.max(0, Number(ci.quantity) || 0) : sum), 0);
                    const remainingStock = Math.max(0, maxProductStock - qtyInCart);
                    const effectiveQty = remainingStock > 0 ? Math.min(quantity, remainingStock) : 1;
                    const outOfAddableStock = remainingStock <= 0;
                    const atMaxSelectable = quantity >= remainingStock;
                    return (
                      <div className="space-y-1.5">
                        <div className="flex gap-3">
                          {/* Quantity */}
                          <div className="flex items-center border border-neutral-300 rounded-xs bg-white">
                            <button
                              type="button"
                              onClick={() => setQuantity(Math.max(1, effectiveQty - 1))}
                              className="px-3 py-3 text-neutral-600 hover:bg-neutral-100 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-xs font-bold text-neutral-900">{effectiveQty}</span>
                            <button
                              type="button"
                              disabled={atMaxSelectable}
                              onClick={() => setQuantity(Math.min(remainingStock, effectiveQty + 1))}
                              className="px-3 py-3 text-neutral-600 hover:bg-neutral-100 font-bold disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                              title={atMaxSelectable ? `Only ${maxProductStock} available in stock` : 'Increase quantity'}
                            >
                              +
                            </button>
                          </div>

                          {/* Add to Bag */}
                          <button
                            id="detail-add-to-bag"
                            type="button"
                            disabled={outOfAddableStock}
                            onClick={() => {
                              if (outOfAddableStock) return;
                              addToCart(product, undefined, effectiveQty, selectedLensAddon.name, selectedLensAddon);
                            }}
                            className="flex-1 bg-neutral-900 hover:bg-neutral-950 disabled:bg-neutral-400 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold py-3.5 px-4 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-md rounded-xs cursor-pointer"
                          >
                            <ShoppingBag className="w-4 h-4" />
                            <span>
                              {outOfAddableStock
                                ? `Max Stock In Bag (${maxProductStock})`
                                : `Add to Bag • ₹${(effectiveUnitPrice * effectiveQty).toLocaleString('en-IN')}`}
                            </span>
                          </button>

                          {/* Wishlist */}
                          <button
                            onClick={() => toggleWishlist(product)}
                            aria-label="Wishlist"
                            className={`p-3.5 border rounded-xs transition-colors ${
                              inWishlist ? 'border-red-600 text-red-600 bg-red-50' : 'border-neutral-300 text-neutral-700 hover:border-neutral-900'
                            }`}
                          >
                            <Heart className={`w-5 h-5 ${inWishlist ? 'fill-red-600' : ''}`} />
                          </button>
                        </div>

                        {maxProductStock > 0 && (outOfAddableStock || remainingStock <= 5) && (
                          <p className="text-[11px] font-semibold text-amber-800">
                            {outOfAddableStock
                              ? `All ${maxProductStock} available ${maxProductStock === 1 ? 'unit is' : 'units are'} already in your bag.`
                              : `Only ${remainingStock} ${remainingStock === 1 ? 'unit' : 'units'} left available${qtyInCart > 0 ? ` (${qtyInCart} already in your bag)` : ''}.`}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Instant Buy */}
                  <button
                    id="detail-buy-now"
                    onClick={handleBuyNow}
                    className="w-full bg-neutral-800 hover:bg-neutral-900 text-white text-xs sm:text-sm font-extrabold py-3.5 px-4 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer rounded-xs"
                  >
                    <Truck className="w-4 h-4 text-white" />
                    <span>Buy Now • Instant Checkout</span>
                  </button>
                </>
              )}

              {/* Assurance Badge */}
              <div className="bg-emerald-50 border border-emerald-300/80 p-3 rounded-xs flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-[10px]">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <div className="text-xs">
                  <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                    <span>256-Bit Encrypted Checkout</span>
                    <span className="bg-emerald-600 text-white text-[9px] px-1.5 py-0.2 rounded-xs font-semibold">100% SECURE</span>
                  </div>
                  <div className="text-[11px] text-emerald-800">
                    Fast, encrypted checkout with complimentary insured express shipping &amp; easy returns.
                  </div>
                </div>
              </div>

              {/* Post-Checkout Lens Power Guidance Strip */}
              {(isEyeglasses || (isSunglasses && selectedLensAddon.id === 'sg-powered-tinted-uv420')) && (
                <div className="bg-neutral-100/90 border border-neutral-200 p-3 rounded-xs flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0 font-bold text-xs">
                    <Eye className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-xs">
                    <div className="font-bold text-neutral-900 flex items-center gap-1.5">
                      <span>Zero Hassle Lens Power Setup</span>
                      <span className="bg-neutral-900 text-white text-[9px] px-1.5 py-0.2 rounded-xs font-semibold">POST-CHECKOUT</span>
                    </div>
                    <div className="text-[11px] text-neutral-600">
                      {isSunglasses
                        ? 'Prescription power for Tinted UV420 lenses will be asked post check-out. You can upload prescription or enter dropdown numbers.'
                        : 'Power for lenses add-on will be asked post check-out. You can upload prescription, enter dropdown power, or get examined by our optometrist.'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Description Paragraph */}
            <div className="pt-4 border-t border-neutral-200">
              <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-900 mb-2">Description</h3>
              <FormattedDescription description={product.description} />
            </div>
          </div>
        </div>

        {/* Factory-Direct Craftsmanship Proof Strip */}
        <FactoryDirectSection variant="compact" className="mt-12" />

        {/* Specifications Table */}
        <div className="mt-14 pt-12 border-t border-neutral-200">
          <h2 className="text-xl font-black uppercase tracking-tight text-neutral-900 mb-6">
            Detailed Optical Specifications
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Frame Material</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">{product.specifications?.frameMaterial || 'Handcrafted Acetate / Metal'}</span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Lens Material</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">{product.specifications?.lensMaterial || 'Optical Grade Polycarbonate'}</span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">UV Protection</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">{product.specifications?.uvProtection || 'UV400 (100%)'}</span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Polarized Optics</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">
                {product.specifications?.isPolarized ? 'Yes — High Contrast Glare Cancellation' : 'Classic Untinted / Standard UV'}
              </span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Frame Shape</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">{product.specifications?.frameShape || 'Classic'}</span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Frame Fit</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">{product.specifications?.fit || 'Standard'}</span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Dimensions (W-B-T)</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">
                {product.specifications?.lensWidthMm || 52}-{product.specifications?.bridgeMm || 18}-{product.specifications?.templeLengthMm || 140} mm
              </span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[11px] uppercase text-neutral-500 font-bold block">Weight</span>
              <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">{product.specifications?.weightGrams || 22} grams</span>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs flex items-start gap-3">
              <Truck className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] uppercase text-neutral-500 font-bold block">Express Air Shipping</span>
                <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">2-4 days across India</span>
              </div>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs flex items-start gap-3">
              <RotateCcw className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] uppercase text-neutral-500 font-bold block">Easy Returns</span>
                <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">Subject to inspection</span>
              </div>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] uppercase text-neutral-500 font-bold block">Manufacturing Warranty</span>
                <span className="text-xs font-semibold text-neutral-900 mt-0.5 block">Up to 1 year (product dependent)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div className="mt-16 pt-12 border-t border-neutral-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-neutral-900">
                Customer Reviews ({Math.max(Number(product.reviewsCount) || 0, reviews.length).toLocaleString('en-US')})
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${i < Math.round(Number(product.rating) || 4.8) ? 'fill-amber-400 text-amber-500' : 'text-neutral-300'}`}
                    />
                  ))}
                </div>
                <span className="text-xs font-bold text-neutral-800">{(Number(product.rating) || 4.8).toFixed(1)} out of 5 stars</span>
                {reviews.length > 0 && (
                  <span className="text-[11px] text-neutral-400">&bull; Showing verified reviews</span>
                )}
              </div>
            </div>

            <button
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="bg-neutral-900 hover:bg-neutral-950 text-white text-xs font-bold py-2.5 px-5 uppercase tracking-wider transition-colors rounded-xs"
            >
              {showReviewForm ? 'Cancel Review' : 'Write a Review'}
            </button>
          </div>

          {/* Review Form */}
          {showReviewForm && (
            <form onSubmit={handleSubmitReview} className="mb-10 p-6 bg-neutral-50 border border-neutral-300 rounded-xs space-y-4 max-w-xl">
              <h3 className="font-extrabold text-sm uppercase text-neutral-900">Write Your Feedback</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="e.g. Honey Gogia"
                    className="w-full text-xs p-2.5 bg-white border border-neutral-300 focus:outline-none focus:border-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">City (Optional)</label>
                  <input
                    type="text"
                    value={reviewerCity}
                    onChange={(e) => setReviewerCity(e.target.value)}
                    placeholder="e.g. Gurugram, Mumbai"
                    className="w-full text-xs p-2.5 bg-white border border-neutral-300 focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Rating</label>
                <select
                  value={reviewerRating}
                  onChange={(e) => setReviewerRating(Number(e.target.value))}
                  className="text-xs p-2.5 bg-white border border-neutral-300 focus:outline-none focus:border-neutral-900 font-semibold"
                >
                  <option value={5}>★★★★★ (5 Stars - Exceptional)</option>
                  <option value={4}>★★★★☆ (4 Stars - Very Good)</option>
                  <option value={3}>★★★☆☆ (3 Stars - Average)</option>
                  <option value={2}>★★☆☆☆ (2 Stars - Poor)</option>
                  <option value={1}>★☆☆☆☆ (1 Star - Bad)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Review Headline</label>
                <input
                  type="text"
                  value={reviewerTitle}
                  onChange={(e) => setReviewerTitle(e.target.value)}
                  placeholder="e.g. Best Aviators I have ever worn"
                  className="w-full text-xs p-2.5 bg-white border border-neutral-300 focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Detailed Review</label>
                <textarea
                  required
                  rows={3}
                  value={reviewerComment}
                  onChange={(e) => setReviewerComment(e.target.value)}
                  placeholder="Share details regarding fit, optical clarity, lens glare and comfort..."
                  className="w-full text-xs p-2.5 bg-white border border-neutral-300 focus:outline-none focus:border-neutral-900"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2.5 px-6 uppercase tracking-wider transition-colors disabled:bg-red-400"
              >
                {submittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          )}

          {/* Reviews List */}
          <div className="space-y-4 divide-y divide-neutral-100">
            {reviews.length === 0 ? (
              <p className="text-xs text-neutral-500 py-4">Be the first to review this iconic frame.</p>
            ) : (
              reviews.slice(0, visibleReviewsCount).map((rev) => (
                <div key={rev.id} className="pt-4 first:pt-0 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-neutral-900">{rev.customerName}</span>
                      {rev.city && (
                        <span className="text-[11px] text-neutral-500 inline-flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-neutral-400" />
                          {rev.city}
                        </span>
                      )}
                      {rev.verifiedPurchase && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2 rounded-xs flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5" />
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-neutral-400">{rev.createdAt}</span>
                  </div>

                  <div className="flex text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${i < Number(rev.rating || 5) ? 'fill-amber-400 text-amber-500' : 'text-neutral-200'}`}
                      />
                    ))}
                  </div>

                  {rev.title && <h4 className="font-bold text-xs text-neutral-900">{rev.title}</h4>}
                  <p className="text-xs text-neutral-600 leading-relaxed">{rev.comment}</p>

                  {Array.isArray(rev.photos) && rev.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1.5">
                      {rev.photos.map((photoUrl, pIdx) => (
                        <button
                          key={`${rev.id}-img-${pIdx}`}
                          type="button"
                          onClick={() => setReviewPhotoPreview(photoUrl)}
                          className="w-16 h-16 sm:w-20 sm:h-20 border border-neutral-200 rounded-xs overflow-hidden bg-neutral-50 hover:border-neutral-900 transition-colors cursor-pointer"
                          aria-label={`View review photo ${pIdx + 1} from ${rev.customerName}`}
                        >
                          <img
                            src={photoUrl}
                            alt={`Customer review photo by ${rev.customerName}`}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {reviews.length > visibleReviewsCount && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleReviewsCount((prev) => Math.min(prev + 5, reviews.length))}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider px-6 py-2.5 transition-colors rounded-xs cursor-pointer shadow-xs"
              >
                Show More Reviews
              </button>
            </div>
          )}

          {/* Customer Review Photo Lightbox */}
          {reviewPhotoPreview && (
            <div
              className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4"
              onClick={() => setReviewPhotoPreview(null)}
            >
              <button
                type="button"
                onClick={() => setReviewPhotoPreview(null)}
                className="absolute top-4 right-4 text-white/80 hover:text-white cursor-pointer"
                aria-label="Close review photo preview"
              >
                <X className="w-7 h-7" />
              </button>
              <img
                src={reviewPhotoPreview}
                alt="Customer review photo full view"
                className="max-w-full max-h-[85vh] object-contain rounded-xs"
              />
            </div>
          )}
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-20 pt-12 border-t border-neutral-200">
            <h2 className="text-xl font-black uppercase tracking-tight text-neutral-900 mb-8">
              You May Also Admire
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 lg:gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed Products */}
        {(() => {
          try {
            const raw = typeof window !== 'undefined' ? localStorage.getItem('specslook_recently_viewed') : null;
            const parsed = raw ? JSON.parse(raw) : [];
            const ids: string[] = Array.isArray(parsed) ? parsed : [];
            const recentItems = ids
              .filter((id) => id !== product.id)
              .map((id) => products.find((p) => p.id === id))
              .filter((p): p is Product => Boolean(p))
              .slice(0, 4);
            if (recentItems.length === 0) return null;
            return (
              <div className="mt-14 pt-10 border-t border-neutral-200">
                <h2 className="text-lg font-black uppercase tracking-tight text-neutral-900 mb-6">
                  Recently Viewed
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 lg:gap-6">
                  {recentItems.map((item) => (
                    <ProductCard key={`recent-${item.id}`} product={item} />
                  ))}
                </div>
              </div>
            );
          } catch {
            return null;
          }
        })()}
      </div>

      {/* Side Slide-Over Drawer for Desktop / Fullscreen Modal on Mobile (3 Layers) */}
      {product && (
        <LensSelectionDrawer
          isOpen={isLensDrawerOpen}
          onClose={() => setIsLensDrawerOpen(false)}
          product={product}
          selectedLensAddon={selectedLensAddon}
          onSelectLensAddon={(addon) => setSelectedLensAddon(addon)}
          onConfirmAndAddToCart={(addon, target = 'cart', nearAdd, prescription) => {
            setSelectedLensAddon(addon);
            addToCart(product, undefined, quantity, addon.name, addon, nearAdd, prescription);
            if (target === 'checkout') {
              setIsCartOpen(false);
              navigateTo('checkout');
            } else {
              setIsCartOpen(true);
            }
            showToast(
              isPreBookEnabled
                ? `Added ${product.name} to bag (Pre-Book • Dispatches ${restockLabel})`
                : `Added ${product.name} with ${addon.name} to bag!`,
              'success'
            );
          }}
        />
      )}

      {/* Fullscreen Product Image Viewer (Mobile & Tablet only, pure black bg, image + title below) */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black flex flex-col justify-between select-none lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} image viewer`}
          onClick={closeLightbox}
        >
          {/* Minimal Top Bar with Back & Close controls */}
          <div
            className="flex items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 bg-black text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Go back to product page"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-extrabold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Close image viewer"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>

          {/* Center Swipeable Image Stage on Pure Black */}
          <div
            className="relative flex-1 flex items-center justify-center bg-black px-3 overflow-hidden touch-pan-y"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              lightboxTouchStartX.current = e.touches[0].clientX;
              lightboxTouchStartY.current = e.touches[0].clientY;
              lightboxTouchEndX.current = e.touches[0].clientX;
            }}
            onTouchMove={(e) => {
              lightboxTouchEndX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (lightboxTouchStartX.current === null || lightboxTouchEndX.current === null || lightboxTouchStartY.current === null) return;
              const dx = lightboxTouchStartX.current - lightboxTouchEndX.current;
              const dy = lightboxTouchStartY.current - (e.changedTouches[0]?.clientY ?? lightboxTouchStartY.current);
              if (allImages.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                if (dx > 0) {
                  setActiveImageIndex((prev) => (prev + 1) % allImages.length);
                } else {
                  setActiveImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
                }
              }
              lightboxTouchStartX.current = null;
              lightboxTouchStartY.current = null;
              lightboxTouchEndX.current = null;
            }}
          >
            <img
              src={currentImage}
              alt={`${product.name} - view ${activeImageIndex + 1}`}
              draggable={false}
              className="max-w-full max-h-full w-auto h-auto object-contain"
            />
          </div>

          {/* Product Title Underneath the Image */}
          <div
            className="bg-black px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm sm:text-base font-bold text-white leading-snug">{product.name}</p>
            {allImages.length > 1 && (
              <p className="text-xs text-white/60 mt-1">
                {activeImageIndex + 1} / {allImages.length}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Sticky Bottom Select Lenses Bar (collapses when actual in-page Select Lenses CTA is visible) */}
      {availableLensAddons.length > 0 && (() => {
        const shouldShowStickyBar = !isInlineLensCtaVisible && !isLensDrawerOpen && !isLightboxOpen;
        return (
          <div
            aria-hidden={!shouldShowStickyBar}
            className={`fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-[0_-6px_24px_rgba(0,0,0,0.08)] transition-all duration-300 ease-out transform ${
              shouldShowStickyBar
                ? 'translate-y-0 opacity-100'
                : 'translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-black text-neutral-900 leading-tight">
                  ₹{(effectiveUnitPrice * quantity).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-neutral-500 font-medium truncate">
                  {selectedLensAddon.price > 0 ? selectedLensAddon.name : 'Frame only • Incl. all taxes'}
                </div>
              </div>

              <button
                type="button"
                tabIndex={shouldShowStickyBar ? 0 : -1}
                onClick={() => setIsLensDrawerOpen(true)}
                className="shrink-0 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-black py-3 px-5 sm:px-7 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer rounded-xs"
              >
                {isSoldOut ? (
                  <>
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>Select Lenses &amp; Pre-Book</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0 text-white" />
                    <span>{selectedLensAddon.price > 0 ? 'Change Lenses' : 'Select Lenses'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
