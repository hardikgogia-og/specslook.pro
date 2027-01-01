import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  Lock,
  Package,
  ShoppingBag,
  Users,
  Tag,
  Download,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  Clock,
  Truck,
  TrendingUp,
  AlertTriangle,
  LogOut,
  Search,
  Eye,
  X,
  Upload,
  Image as ImageIcon,
  MapPin,
  RefreshCw,
  Camera,
  Loader2,
  Star,
  Check,
  UploadCloud,
  Phone,
  PhoneCall,
  Calendar,
  MessageCircle,
  FileText,
  CheckCircle2,
  UserCheck,
  ExternalLink,
  FileCheck,
  User,
  EyeOff,
  ShieldAlert,
  ShieldCheck,
  Printer,
  GitBranch,
  Key,
  Globe,
  ZoomIn,
  ZoomOut,
  RotateCcw
} from 'lucide-react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { GoogleMerchantDashboard } from '../components/admin/GoogleMerchantDashboard.tsx';
import { RichDescriptionEditor } from '../components/admin/RichDescriptionEditor.tsx';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';
import { useStore } from '../context/StoreContext.tsx';
import { compressImageFile } from '../utils/apiHelper.ts';
import { testGitHubConnectionDirect, uploadImageToGitHubDirect } from '../utils/githubGitService.ts';
import { Product, Category, Coupon, StoreLocation } from '../types.ts';
import { AdminCategoryManager } from '../components/admin/AdminCategoryManager.tsx';
import { AdminStoreManager } from '../components/admin/AdminStoreManager.tsx';
import { AdminProductReviewsModal } from '../components/admin/AdminProductReviewsModal.tsx';
import { auth, signInWithGoogle, signOutFirebase } from '../lib/firebase.ts';
import {
  subscribeRecentOrders,
  fetchMoreOrders,
  fetchRecentEyeTests,
  fetchRecentCustomers,
  updateFirestoreOrderStatus,
  updateFirestoreOrderDeliveryDate,
  updateFirestoreEyeTestStatus,
  backfillOrderPhoneIndex,
  type FirestoreOrderRecord,
  type FirestoreOrderStatus,
  type FirestoreCustomerRecord,
  type FirestoreEyeTestRecord
} from '../lib/firestoreStore.ts';
import {
  addDaysToIso,
  formatDisplayDeliveryDate,
  toDateInputValue
} from '../utils/preBook.ts';

function formatFsTimestamp(val: any): string {
  if (!val) return 'Just now';
  try {
    const d = typeof val?.toDate === 'function' ? val.toDate() : new Date(val);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '—';
  }
}

export const AdminView: React.FC = () => {
  const {
    adminToken,
    adminUser,
    adminAuthLoading,
    loginAdmin,
    logoutAdmin,
    showToast,
    refreshProducts,
    navigateTo,
    products,
    categories,
    stores,
    updateProduct,
    addProduct,
    deleteProduct
  } = useStore();

  // Login Form States - Secure credentials (no prefilled values or hardcoded sample password display)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [lockoutStatus, setLockoutStatus] = useState<{
    locked: boolean;
    remainingHours?: number;
    remainingMins?: number;
    remainingMs?: number;
    attemptsRemaining?: number;
    clientIp?: string;
  } | null>(null);

  // Active Admin Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'eye-tests' | 'categories' | 'stores' | 'coupons' | 'customers' | 'google-merchant'>('overview');

  // Firebase Auth & Read-Optimized Firestore State
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseSignInLoading, setFirebaseSignInLoading] = useState(false);
  const [firestorePopupBlocked, setFirestorePopupBlocked] = useState(false);
  const [unauthorizedDomainModal, setUnauthorizedDomainModal] = useState(false);
  const [firebaseSyncError, setFirebaseSyncError] = useState('');

  // Firestore Orders (50 recent via onSnapshot + startAfter Load More)
  const [fsOrders, setFsOrders] = useState<FirestoreOrderRecord[]>([]);
  const [fsOrdersLastDoc, setFsOrdersLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [fsOrdersHasMore, setFsOrdersHasMore] = useState(false);
  const [fsOrdersLoading, setFsOrdersLoading] = useState(false);
  const [fsOrdersLoadingMore, setFsOrdersLoadingMore] = useState(false);
  const [fsOrdersError, setFsOrdersError] = useState('');
  const [fsOrderPayFilter, setFsOrderPayFilter] = useState<'all' | 'paid' | 'pending' | 'failed'>('all');

  // Inline Order Status, Shipping & Delivery Date Editor States
  const [inlineUpdatingOrderId, setInlineUpdatingOrderId] = useState<string | null>(null);
  const [inlineShipDrafts, setInlineShipDrafts] = useState<
    Record<string, { courier: string; tracking: string }>
  >({});
  const [inlineDeliveryDrafts, setInlineDeliveryDrafts] = useState<Record<string, string>>({});
  const [inlineUpdatingDeliveryId, setInlineUpdatingDeliveryId] = useState<string | null>(null);

  // Firestore Home Eye Tests (fetched ONLY when eye-tests tab is clicked)
  const [fsEyeTests, setFsEyeTests] = useState<FirestoreEyeTestRecord[]>([]);
  const [fsEyeTestsLastDoc, setFsEyeTestsLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [fsEyeTestsHasMore, setFsEyeTestsHasMore] = useState(false);
  const [fsEyeTestsLoading, setFsEyeTestsLoading] = useState(false);
  const [fsEyeTestsLoaded, setFsEyeTestsLoaded] = useState(false);

  // Firestore Customers (fetched ONLY when customers tab is clicked)
  const [fsCustomers, setFsCustomers] = useState<FirestoreCustomerRecord[]>([]);
  const [fsCustomersLastDoc, setFsCustomersLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [fsCustomersHasMore, setFsCustomersHasMore] = useState(false);
  const [fsCustomersLoading, setFsCustomersLoading] = useState(false);
  const [fsCustomersLoaded, setFsCustomersLoaded] = useState(false);

  // Prescription Zoomable Inspector & Firestore Order Status Modals
  const [rxPreviewOrder, setRxPreviewOrder] = useState<FirestoreOrderRecord | null>(null);
  const [rxZoomLevel, setRxZoomLevel] = useState<number>(1);
  const [fsStatusTarget, setFsStatusTarget] = useState<FirestoreOrderRecord | null>(null);
  const [fsNewStatus, setFsNewStatus] = useState<FirestoreOrderStatus>('processing');
  const [fsCourier, setFsCourier] = useState('');
  const [fsTracking, setFsTracking] = useState('');
  const [fsEstimatedDelivery, setFsEstimatedDelivery] = useState('');
  const [fsUpdatingStatus, setFsUpdatingStatus] = useState(false);
  const [syncingPhoneIndex, setSyncingPhoneIndex] = useState(false);
  const phoneIndexBackfilledRef = useRef(false);
  const [brokenImageUrls, setBrokenImageUrls] = useState<Record<string, boolean>>({});
  const markImageBroken = (url?: string) => {
    if (!url) return;
    setBrokenImageUrls(prev => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  // Catalog Admin Data States (Server/Static catalog)
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminCategories, setAdminCategories] = useState<Category[]>([]);
  const [adminStores, setAdminStores] = useState<StoreLocation[]>([]);
  const [adminCoupons, setAdminCoupons] = useState<Coupon[]>([]);
  const [payuStatus, setPayuStatus] = useState<{
    configured: boolean;
    hostedConfigured?: boolean;
    oneApiConfigured?: boolean;
    oauthCredentialsPresent?: boolean;
    keyPresent?: boolean;
    mode: string;
    env: string;
    merchantKeyMasked?: string | null;
    missingFields?: string[];
  } | null>(null);

  // Search & Filter States
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [eyeTestSearch, setEyeTestSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  // Photo Upload States & Refs
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [isQuickPhotoModalOpen, setIsQuickPhotoModalOpen] = useState(false);
  const [photoUploadTargetProd, setPhotoUploadTargetProd] = useState<Product | null>(null);
  const [setAsPrimaryOnQuickUpload, setSetAsPrimaryOnQuickUpload] = useState(false);
  const [isDragOverForm, setIsDragOverForm] = useState(false);
  const [isDragOverQuickModal, setIsDragOverQuickModal] = useState(false);
  const formFileInputRef = useRef<HTMLInputElement>(null);
  const quickFileInputRef = useRef<HTMLInputElement>(null);

  // GitHub REST API Git-Based Store Persistence States (stored in admin's localStorage)
  const [githubPat, setGithubPat] = useState(() => {
    try {
      return localStorage.getItem('specslook_github_pat') || localStorage.getItem('specslook_github_token') || '';
    } catch {
      return '';
    }
  });
  const [githubRepo, setGithubRepo] = useState(() => {
    try {
      return localStorage.getItem('specslook_github_repo') || '';
    } catch {
      return '';
    }
  });
  const [showGithubPat, setShowGithubPat] = useState(false);
  const [isGitConfigOpen, setIsGitConfigOpen] = useState(true);
  const [gitTestStatus, setGitTestStatus] = useState<{
    loading: boolean;
    connected?: boolean;
    message?: string;
    error?: string;
    sha?: string;
  } | null>(null);

  const handleSaveGitCredentials = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      localStorage.setItem('specslook_github_pat', githubPat.trim());
      localStorage.setItem('specslook_github_token', githubPat.trim());
      localStorage.setItem('specslook_github_repo', githubRepo.trim());
      showToast('GitHub PAT & Repository path saved locally to browser storage!', 'success');
      setGitTestStatus(null);
    } catch (err: any) {
      showToast('Could not save credentials to local storage: ' + err.message, 'error');
    }
  };

  const handleTestGitConnection = async () => {
    if (!githubPat.trim() || !githubRepo.trim()) {
      showToast('Please enter both GitHub Personal Access Token (PAT) and Repository Path', 'error');
      return;
    }
    // Auto-save values to localStorage
    handleSaveGitCredentials();

    setGitTestStatus({ loading: true });
    try {
      // Direct GitHub REST API connection - completely client-side, zero backend / Vercel HTML routing issues
      const directResult = await testGitHubConnectionDirect(githubPat.trim(), githubRepo.trim());
      if (directResult.connected) {
        setGitTestStatus({
          loading: false,
          connected: true,
          message: directResult.message || `Connected to repository ${githubRepo.trim()}`,
          sha: directResult.sha
        });
        showToast('GitHub repository connected successfully!', 'success');
        refreshProducts();
        return;
      }

      if (directResult.error) {
        setGitTestStatus({
          loading: false,
          connected: false,
          error: directResult.error
        });
        showToast(directResult.error, 'error');
        return;
      }

      setGitTestStatus({
        loading: false,
        connected: false,
        error: 'Unable to connect to GitHub repository'
      });
      showToast('GitHub connection test failed', 'error');
    } catch (err: any) {
      setGitTestStatus({
        loading: false,
        connected: false,
        error: err.message || 'Network error connecting to GitHub'
      });
      showToast('GitHub connection test failed', 'error');
    }
  };

  // Product Modal (Add / Edit)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [reviewsModalProduct, setReviewsModalProduct] = useState<Product | null>(null);
  const [productFormData, setProductFormData] = useState({
    name: '',
    sku: '',
    category: 'Sunglasses',
    price: 6990,
    salePrice: 4990,
    stock: 25,
    rating: 4.9,
    reviewsCount: 12,
    description: '',
    shortDescription: '',
    frameMaterial: 'Handcrafted Italian Mazzucchelli Acetate',
    lensMaterial: 'Diamond Crystal Mineral Glass',
    uvProtection: '100% UV400 Protection',
    weightGrams: 24,
    frameShape: 'Aviator',
    gender: 'Unisex',
    fit: 'Standard',
    isPolarized: true,
    lensWidthMm: 58,
    bridgeMm: 14,
    templeLengthMm: 140,
    images: ['https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80']
  });

  // Coupon Modal
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [couponFormData, setCouponFormData] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 2999,
    expiryDate: '2026-12-31'
  });

  // Firebase Auth listener (gates all Firestore queries & listeners)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setFirebaseAuthReady(true);
      if (!user) {
        setFsOrders([]);
        setFsOrdersLastDoc(null);
        setFsOrdersHasMore(false);
        setFsEyeTests([]);
        setFsEyeTestsLastDoc(null);
        setFsEyeTestsLoaded(false);
        setFsCustomers([]);
        setFsCustomersLastDoc(null);
        setFsCustomersLoaded(false);
      }
    });
    return () => unsub();
  }, []);

  // Read-Optimized Orders onSnapshot (only 50 most recent, strictly after Firebase Auth is ready)
  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUser) return;

    setFsOrdersLoading(true);
    setFsOrdersError('');
    const unsub = subscribeRecentOrders(
      50,
      (orders, lastDoc) => {
        setFsOrders(orders);
        setFsOrdersLastDoc(lastDoc);
        setFsOrdersHasMore(orders.length === 50);
        setFsOrdersLoading(false);
      },
      (err: any) => {
        console.error('Firestore orders subscription error:', err);
        setFsOrdersError(
          'Unable to read Firestore orders. Ensure you signed in with an authorized Specslook admin Google account.'
        );
        setFsOrdersLoading(false);
      }
    );

    return () => unsub();
  }, [firebaseAuthReady, firebaseUser]);

  // One-shot backfill: ensure existing Firestore orders are indexed for public phone-number tracking
  useEffect(() => {
    if (!firebaseUser || fsOrders.length === 0 || phoneIndexBackfilledRef.current) return;
    phoneIndexBackfilledRef.current = true;
    backfillOrderPhoneIndex(fsOrders)
      .then((count) => {
        if (count > 0) {
          console.info(`[Admin] Indexed ${count} customer phone number(s) for public order tracking.`);
        }
      })
      .catch(() => {});
  }, [firebaseUser, fsOrders]);

  // Track attempted automatic Firebase -> Admin token sync per UID to prevent silent loops
  const attemptedFirebaseSyncUidRef = useRef<string | null>(null);

  // Auto-exchange verified Firebase Google Auth user for Express / Vercel Merchant Admin session
  const syncFirebaseToAdminSession = async (
    user: FirebaseUser,
    forceRefresh = false
  ): Promise<{ token: string | null; error?: string; status?: number }> => {
    try {
      const idToken = await user.getIdToken(forceRefresh);
      const res = await fetch('/api/auth/admin/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ idToken })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.token && data?.user) {
        setFirebaseSyncError('');
        loginAdmin(data.token, data.user);
        return { token: String(data.token), status: res.status };
      }
      const errMsg =
        data?.error ||
        (res.status === 503
          ? 'Server session secret (JWT_SECRET) is not configured on this domain.'
          : res.status === 403
          ? `Google account (${user.email}) is not authorized as a Specslook admin.`
          : `Unable to establish admin session (HTTP ${res.status}).`);
      if (res.status === 403 || res.status === 503) {
        setFirebaseSyncError(errMsg);
      }
      return { token: null, error: errMsg, status: res.status };
    } catch (err: any) {
      console.warn('Auto Firebase->Merchant session sync note:', err);
      return { token: null, error: err?.message || 'Unable to reach admin authentication server.' };
    }
  };

  // Recover a valid admin Bearer token (in-memory -> server cookie -> fresh Firebase Google ID token exchange)
  const ensureAdminSession = async (): Promise<{
    token: string | null;
    firebaseIdToken: string | null;
    error?: string;
  }> => {
    let fbIdToken: string | null = null;
    if (firebaseUser) {
      try {
        fbIdToken = await firebaseUser.getIdToken();
      } catch {
        fbIdToken = null;
      }
    }

    if (adminToken) {
      return { token: adminToken, firebaseIdToken: fbIdToken };
    }

    // 1. Check existing HttpOnly cookie session
    try {
      const meRes = await fetch('/api/auth/admin/me', { credentials: 'include' });
      if (meRes.ok) {
        const meData = await meRes.json().catch(() => null);
        if (meData?.token && meData?.user) {
          loginAdmin(meData.token, meData.user);
          return { token: String(meData.token), firebaseIdToken: fbIdToken };
        }
      }
    } catch {
      // Fall through to Firebase ID token exchange
    }

    // 2. If signed in via Google (survives mobile camera / photo-picker tab reloads), exchange fresh ID token
    if (firebaseUser) {
      const synced = await syncFirebaseToAdminSession(firebaseUser, true);
      if (synced.token) {
        return { token: synced.token, firebaseIdToken: fbIdToken };
      }
      return { token: null, firebaseIdToken: fbIdToken, error: synced.error };
    }

    return {
      token: null,
      firebaseIdToken: null,
      error: 'Admin session expired or required. Please sign in.'
    };
  };

  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUser) {
      attemptedFirebaseSyncUidRef.current = null;
      return;
    }
    setFirestorePopupBlocked(false);
    if (!adminToken && attemptedFirebaseSyncUidRef.current !== firebaseUser.uid) {
      attemptedFirebaseSyncUidRef.current = firebaseUser.uid;
      syncFirebaseToAdminSession(firebaseUser, false);
    }
  }, [firebaseAuthReady, firebaseUser, adminToken]);

  const handleFirebaseGoogleSignIn = async (forceAccountSelect = false, loginHint?: string) => {
    setFirebaseSignInLoading(true);
    setFirebaseSyncError('');
    setFirestorePopupBlocked(false);
    try {
      const cred = await signInWithGoogle({
        loginHint,
        forceAccountSelect
      });
      await syncFirebaseToAdminSession(cred.user);
      setUnauthorizedDomainModal(false);
      showToast(`Connected Cloud Firestore as ${cred.user.email}`, 'success');
    } catch (err: any) {
      if (err?.code === 'auth/popup-blocked') {
        setFirestorePopupBlocked(true);
        showToast('Popup blocked — click "Connect Google" at the top to complete.', 'info');
      } else if (err?.code === 'auth/unauthorized-domain' || String(err?.message || '').includes('unauthorized-domain')) {
        setUnauthorizedDomainModal(true);
        showToast('To use Google sign-in on specslook.com, add domain in Firebase Console.', 'info');
      } else {
        showToast(err?.message || 'Google Sign-In failed or cancelled.', 'error');
      }
    } finally {
      setFirebaseSignInLoading(false);
    }
  };

  const handleLoadMoreOrders = async () => {
    if (!fsOrdersLastDoc || fsOrdersLoadingMore) return;
    setFsOrdersLoadingMore(true);
    try {
      const { orders: moreOrders, lastDoc } = await fetchMoreOrders(fsOrdersLastDoc, 50);
      setFsOrders((prev) => {
        const seen = new Set(prev.map((o) => o.docId));
        return [...prev, ...moreOrders.filter((o) => !seen.has(o.docId))];
      });
      setFsOrdersLastDoc(lastDoc);
      setFsOrdersHasMore(moreOrders.length === 50);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load older orders', 'error');
    } finally {
      setFsOrdersLoadingMore(false);
    }
  };

  const loadEyeTestsTab = async (loadMore = false) => {
    if (!firebaseUser) return;
    setFsEyeTestsLoading(true);
    try {
      const res = await fetchRecentEyeTests(50, loadMore ? fsEyeTestsLastDoc : null);
      if (loadMore) {
        setFsEyeTests((prev) => {
          const seen = new Set(prev.map((t) => t.docId));
          return [...prev, ...res.eyeTests.filter((t) => !seen.has(t.docId))];
        });
      } else {
        setFsEyeTests(res.eyeTests);
      }
      setFsEyeTestsLastDoc(res.lastDoc);
      setFsEyeTestsHasMore(res.eyeTests.length === 50);
      setFsEyeTestsLoaded(true);
    } catch (err: any) {
      showToast(err?.message || 'Unable to load Home Eye Tests from Firestore', 'error');
    } finally {
      setFsEyeTestsLoading(false);
    }
  };

  const loadCustomersTab = async (loadMore = false) => {
    if (!firebaseUser) return;
    setFsCustomersLoading(true);
    try {
      const res = await fetchRecentCustomers(50, loadMore ? fsCustomersLastDoc : null);
      if (loadMore) {
        setFsCustomers((prev) => {
          const seen = new Set(prev.map((c) => c.docId));
          return [...prev, ...res.customers.filter((c) => !seen.has(c.docId))];
        });
      } else {
        setFsCustomers(res.customers);
      }
      setFsCustomersLastDoc(res.lastDoc);
      setFsCustomersHasMore(res.customers.length === 50);
      setFsCustomersLoaded(true);
    } catch (err: any) {
      showToast(err?.message || 'Unable to load Customers from Firestore', 'error');
    } finally {
      setFsCustomersLoading(false);
    }
  };

  const handleTabSelect = (
    tabId: 'overview' | 'products' | 'orders' | 'eye-tests' | 'categories' | 'stores' | 'coupons' | 'customers' | 'google-merchant'
  ) => {
    setActiveTab(tabId);
    // Fetch Eye Tests and Customers ONLY on tab click to protect daily Firestore reads
    if (tabId === 'eye-tests' && !fsEyeTestsLoaded && firebaseUser) {
      loadEyeTestsTab(false);
    }
    if (tabId === 'customers' && !fsCustomersLoaded && firebaseUser) {
      loadCustomersTab(false);
    }
  };

  // Load catalog / store / coupon config (no mock orders or mock customers)
  const loadAdminData = async () => {
    const headers = adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined;
    const opts = headers ? { headers, credentials: 'include' as RequestCredentials } : { credentials: 'include' as RequestCredentials };

    try {
      const [prodRes, catRes, coupRes, storeRes, payuRes, ordersRes] = await Promise.allSettled([
        fetch(`/api/products?_t=${Date.now()}`, { credentials: 'include', cache: 'no-store' }).then(r => r.ok ? r.json() : null),
        fetch('/api/categories', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
        adminToken ? fetch('/api/coupons', opts).then(r => r.ok ? r.json() : null) : Promise.resolve(null),
        fetch('/api/stores', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
        fetch('/api/payments/payu/config', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
        fetch('/api/orders', { credentials: 'include' }).then(r => r.ok ? r.json() : null)
      ]);

      if (prodRes.status === 'fulfilled' && prodRes.value && prodRes.value.length > 0) {
        setAdminProducts(prodRes.value);
      } else {
        setAdminProducts(products || []);
      }

      if (catRes.status === 'fulfilled' && catRes.value && catRes.value.length > 0) {
        setAdminCategories(catRes.value);
      } else {
        setAdminCategories(categories || []);
      }

      if (storeRes.status === 'fulfilled' && storeRes.value && storeRes.value.length > 0) {
        setAdminStores(storeRes.value);
      } else {
        setAdminStores(stores || []);
      }

      if (coupRes.status === 'fulfilled' && coupRes.value && coupRes.value.length > 0) {
        setAdminCoupons(coupRes.value);
      }

      if (payuRes.status === 'fulfilled' && payuRes.value) {
        setPayuStatus(payuRes.value);
      }

      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value) && ordersRes.value.length > 0) {
        setFsOrders((prev) => {
          if (prev.length > 0) return prev;
          return ordersRes.value.map((o: any) => ({
            docId: o.id || o.orderNumber || `ord-${Math.random()}`,
            txnid: o.paymentTransactionId || o.orderNumber || o.id,
            custPhone: o.customer?.phone || '',
            custName: o.customer?.fullName || 'Customer',
            custEmail: o.customer?.email || '',
            address: [o.customer?.addressLine1, o.customer?.city, o.customer?.state, o.customer?.pinCode].filter(Boolean).join(', '),
            city: o.customer?.city || '',
            items: (o.items || []).map((it: any) => ({
              id: it.productId || it.id || 'prod',
              name: it.productName || it.name || 'Eyewear Frame',
              qty: it.quantity || 1,
              price: it.price || 0,
              lensType: it.selectedLensType || it.lensAddon?.name || 'Standard',
              rx: null
            })),
            total: o.total || 0,
            payStatus: (o.paymentStatus === 'Paid' ? 'paid' : (o.paymentStatus === 'Failed' ? 'failed' : 'pending')) as any,
            status: ((o.orderStatus?.toLowerCase() === 'confirmed' || o.orderStatus?.toLowerCase() === 'processing') ? 'processing' : (o.orderStatus?.toLowerCase() || 'processing')) as any,
            courier: o.courierName || '',
            tracking: o.trackingNumber || '',
            estimatedDeliveryDate: o.estimatedDeliveryDate || undefined,
            createdAt: o.createdAt || new Date()
          }));
        });
      }
    } catch (err) {
      console.warn('Admin catalog load fallback to StoreContext:', err);
      setAdminProducts(products || []);
      setAdminCategories(categories || []);
      setAdminStores(stores || []);
    }
  };

  // Check 24-hour IP lockout status on mount or when unauthenticated
  const checkLockoutStatus = async () => {
    try {
      const res = await fetch('/api/auth/admin/lockout-status');
      if (res.ok) {
        const data = await res.json();
        setLockoutStatus(data);
      }
    } catch (e) {
      console.error('Error checking lockout status:', e);
    }
  };

  useEffect(() => {
    if (adminToken || firebaseUser) {
      loadAdminData();
    } else {
      checkLockoutStatus();
    }
  }, [adminToken, firebaseUser]);

  // Server-backed Admin Login with 3-attempt IP lockout + auto Cloud Firestore connect
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (lockoutStatus?.locked) return;
    setLoginLoading(true);

    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: cleanUser, password: cleanPass })
      });

      if (res.ok) {
        const data = await res.json();
        setLoginLoading(false);
        setLockoutStatus(null);
        loginAdmin(data.token, data.user);
        showToast(`Welcome back, ${data.user?.name || 'Admin'}!`, 'success');
        return;
      }

      if (res.status === 429) {
        const data = await res.json().catch(() => ({}));
        setLoginLoading(false);
        setLockoutStatus({
          locked: true,
          remainingHours: data.remainingHours || 24,
          remainingMins: data.remainingMins || 0,
          remainingMs: data.remainingMs,
          clientIp: data.clientIp,
          attemptsRemaining: 0
        });
        setLoginError(data.error || 'Security Alert: Maximum 3 failed attempts exceeded. Access locked for 24 hours.');
        return;
      }

      const data = await res.json().catch(() => ({}));
      setLoginLoading(false);

      if (data.attemptsRemaining !== undefined) {
        setLockoutStatus(prev => ({
          ...(prev || {}),
          locked: false,
          attemptsRemaining: data.attemptsRemaining,
          clientIp: data.clientIp
        }));
        setLoginError(`${data.error || 'Invalid credentials'}. Warning: ${data.attemptsRemaining} attempt(s) remaining before 24-hour IP lockout.`);
      } else {
        setLoginError(data.error || 'Invalid administrator credentials');
      }
    } catch (err) {
      setLoginLoading(false);
      setLoginError('Server connection failure. Please verify network connection.');
    }
  };

  // Open Zoomable Prescription Photo & Power Modal
  const handleOpenRxInspector = (ord: FirestoreOrderRecord) => {
    setRxPreviewOrder(ord);
    setRxZoomLevel(1);
  };

  // Open Firestore Order Status Processing Modal
  const handleOpenFsStatusModal = (ord: FirestoreOrderRecord) => {
    setFsStatusTarget(ord);
    setFsNewStatus(ord.status || 'processing');
    setFsCourier(ord.courier || '');
    setFsTracking(ord.tracking || '');
    setFsEstimatedDelivery(toDateInputValue(ord.estimatedDeliveryDate) || ord.estimatedDeliveryDate || '');
  };

  const handleOpenInlineDelivery = (ord: FirestoreOrderRecord) => {
    const existingIso = toDateInputValue(ord.estimatedDeliveryDate);
    setInlineDeliveryDrafts((prev) => ({
      ...prev,
      [ord.docId]: existingIso || addDaysToIso(undefined, 7)
    }));
  };

  const handleSaveInlineDelivery = async (ord: FirestoreOrderRecord, overrideValue?: string) => {
    const rawVal = overrideValue !== undefined ? overrideValue : (inlineDeliveryDrafts[ord.docId] ?? '');
    const cleanDate = String(rawVal || '').trim().slice(0, 40);
    const previousDate = ord.estimatedDeliveryDate;

    // Optimistic UI update
    setFsOrders((prev) =>
      prev.map((o) =>
        o.docId === ord.docId
          ? { ...o, estimatedDeliveryDate: cleanDate || undefined }
          : o
      )
    );

    setInlineUpdatingDeliveryId(ord.docId);
    try {
      let savedToFirestore = false;
      if (firebaseUser) {
        await updateFirestoreOrderDeliveryDate(ord.docId, cleanDate);
        savedToFirestore = true;
      }

      await fetch('/api/orders', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: ord.docId,
          status: ord.status,
          previousStatus: ord.status,
          courier: ord.courier || '',
          tracking: ord.tracking || '',
          estimatedDeliveryDate: cleanDate
        })
      }).catch(() => null);

      setInlineDeliveryDrafts((prev) => {
        const copy = { ...prev };
        delete copy[ord.docId];
        return copy;
      });

      if (!savedToFirestore) {
        showToast(
          cleanDate
            ? `Delivery date updated locally (${formatDisplayDeliveryDate(cleanDate)}). Click "Connect Google" above to sync to Cloud Firestore & live tracking.`
            : 'Delivery date cleared locally. Connect Google above to sync to Cloud Firestore.',
          'info'
        );
      } else {
        showToast(
          cleanDate
            ? `Delivery date for ${ord.txnid} set to ${formatDisplayDeliveryDate(cleanDate)} in Google DB & synced to tracking.`
            : `Custom delivery date cleared for ${ord.txnid} in Google DB.`,
          'success'
        );
      }
    } catch (err: any) {
      // Revert optimistic update on failure
      setFsOrders((prev) =>
        prev.map((o) =>
          o.docId === ord.docId ? { ...o, estimatedDeliveryDate: previousDate } : o
        )
      );
      showToast(err?.message || 'Failed to save delivery date to Google Database', 'error');
    } finally {
      setInlineUpdatingDeliveryId(null);
    }
  };

  const handleSyncPhoneIndex = async () => {
    if (!firebaseUser || fsOrders.length === 0) {
      showToast('No Firestore orders loaded to sync.', 'error');
      return;
    }
    setSyncingPhoneIndex(true);
    try {
      const updatedCount = await backfillOrderPhoneIndex(fsOrders);
      showToast(
        updatedCount > 0
          ? `Synced ${updatedCount} mobile number(s) for public order tracking.`
          : 'All loaded orders are already synced for mobile-number tracking.'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to sync phone tracking index', 'error');
    } finally {
      setSyncingPhoneIndex(false);
    }
  };

  // Direct inline order status update from table dropdown
  const handleInlineOrderStatusChange = async (
    ord: FirestoreOrderRecord,
    nextStatus: FirestoreOrderStatus
  ) => {
    if (nextStatus === 'shipped') {
      // Reveal inline courier & tracking inputs right on this row
      setInlineShipDrafts((prev) => ({
        ...prev,
        [ord.docId]: {
          courier: ord.courier || '',
          tracking: ord.tracking || ''
        }
      }));
      return;
    }

    // Optimistic UI update
    setFsOrders((prev) =>
      prev.map((o) => (o.docId === ord.docId ? { ...o, status: nextStatus } : o))
    );

    // Clear any open shipping draft on this row and update Firestore immediately
    setInlineShipDrafts((prev) => {
      if (!prev[ord.docId]) return prev;
      const copy = { ...prev };
      delete copy[ord.docId];
      return copy;
    });

    setInlineUpdatingOrderId(ord.docId);
    try {
      if (firebaseUser) {
        await updateFirestoreOrderStatus(ord.docId, {
          status: nextStatus,
          courier: ord.courier || '',
          tracking: ord.tracking || ''
        }).catch((e) => console.warn('Firestore update note:', e));
      }
      await fetch('/api/orders', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: ord.docId,
          status: nextStatus,
          previousStatus: ord.status,
          courier: ord.courier || '',
          tracking: ord.tracking || ''
        })
      }).catch(() => null);
      showToast(`Order ${ord.txnid} updated to ${nextStatus.replace('_', ' ')}`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update order status', 'error');
    } finally {
      setInlineUpdatingOrderId(null);
    }
  };

  const handleSaveInlineShipping = async (ord: FirestoreOrderRecord) => {
    const draft = inlineShipDrafts[ord.docId];
    if (!draft) return;
    if (!draft.courier.trim() || !draft.tracking.trim()) {
      showToast('Enter both Courier Name and Tracking Number to mark as Shipped.', 'error');
      return;
    }

    const courier = draft.courier.trim();
    const tracking = draft.tracking.trim();

    // Optimistic UI update
    setFsOrders((prev) =>
      prev.map((o) =>
        o.docId === ord.docId
          ? { ...o, status: 'shipped', courier, tracking }
          : o
      )
    );

    setInlineUpdatingOrderId(ord.docId);
    try {
      if (firebaseUser) {
        await updateFirestoreOrderStatus(ord.docId, {
          status: 'shipped',
          courier,
          tracking
        }).catch((e) => console.warn('Firestore shipping update note:', e));
      }
      await fetch('/api/orders', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: ord.docId,
          status: 'shipped',
          previousStatus: ord.status,
          courier,
          tracking
        })
      }).catch(() => null);

      setInlineShipDrafts((prev) => {
        const copy = { ...prev };
        delete copy[ord.docId];
        return copy;
      });
      showToast(`Order ${ord.txnid} marked as shipped (${courier})`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save shipping details', 'error');
    } finally {
      setInlineUpdatingOrderId(null);
    }
  };

  // Save Order Status (+ courier/tracking when shipped) via Firestore updateDoc (modal fallback)
  const handleSaveFsOrderStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fsStatusTarget) return;
    if (fsNewStatus === 'shipped' && (!fsCourier.trim() || !fsTracking.trim())) {
      showToast('Please enter both courier name and tracking number when marking as shipped.', 'error');
      return;
    }

    const courier = fsCourier.trim();
    const tracking = fsTracking.trim();
    const estimatedDeliveryDate = fsEstimatedDelivery.trim().slice(0, 40);

    // Optimistic UI update
    setFsOrders((prev) =>
      prev.map((o) =>
        o.docId === fsStatusTarget.docId
          ? {
              ...o,
              status: fsNewStatus,
              courier,
              tracking,
              estimatedDeliveryDate: estimatedDeliveryDate || undefined
            }
          : o
      )
    );

    setFsUpdatingStatus(true);
    try {
      if (firebaseUser) {
        await updateFirestoreOrderStatus(fsStatusTarget.docId, {
          status: fsNewStatus,
          courier,
          tracking,
          estimatedDeliveryDate
        });
      }
      await fetch('/api/orders', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: fsStatusTarget.docId,
          status: fsNewStatus,
          previousStatus: fsStatusTarget.status,
          courier,
          tracking,
          estimatedDeliveryDate
        })
      }).catch(() => null);
      showToast(
        firebaseUser
          ? `Order ${fsStatusTarget.txnid} updated in Google DB & synced to tracking`
          : `Order ${fsStatusTarget.txnid} updated to ${fsNewStatus}`
      );
      setFsStatusTarget(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update order status', 'error');
    } finally {
      setFsUpdatingStatus(false);
    }
  };

  const handleUpdateEyeTestStatus = async (
    testDocId: string,
    nextStatus: 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
  ) => {
    try {
      await updateFirestoreEyeTestStatus(testDocId, nextStatus);
      setFsEyeTests((prev) =>
        prev.map((row) => (row.docId === testDocId ? { ...row, status: nextStatus } : row))
      );
      showToast(`Eye test booking marked as ${nextStatus}`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update Home Eye Test status', 'error');
    }
  };

  // Product CRUD
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const session = await ensureAdminSession();
    const hasGitCreds = Boolean(
      (githubPat || localStorage.getItem('specslook_github_pat') || '').trim() &&
      (githubRepo || localStorage.getItem('specslook_github_repo') || '').trim()
    );
    if (!session.token && !(firebaseUser && hasGitCreds)) {
      showToast(session.error || 'Admin session expired or required. Please sign in.', 'error');
      return;
    }

    if (!productFormData.name.trim()) {
      showToast('Please enter a frame name', 'error');
      return;
    }
    if (!productFormData.sku.trim()) {
      showToast('Please enter an SKU number', 'error');
      return;
    }

    // If user removed default images and hasn't added new ones yet, provide a sleek placeholder image
    const finalImages = productFormData.images.length > 0
      ? productFormData.images
      : ['https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80'];

    setIsSavingProduct(true);
    const existingProd = editingProductId
      ? adminProducts.find(p => p.id === editingProductId || p.slug === editingProductId)
      : undefined;
    const payload = {
      name: productFormData.name.trim(),
      sku: productFormData.sku.trim().toUpperCase(),
      category: productFormData.category,
      price: Number(productFormData.price) || 4990,
      salePrice: Number(productFormData.salePrice) || 3990,
      stock: Number(productFormData.stock) >= 0 ? Number(productFormData.stock) : 10,
      rating: Math.min(5, Math.max(1, Math.round((Number(productFormData.rating) || 4.8) * 10) / 10)),
      reviewsCount: Math.max(0, Math.round(Number(productFormData.reviewsCount) || 0)),
      description: plainTextFromDescription(productFormData.description)
        ? productFormData.description
        : 'Handcrafted luxury eyewear with precision optics.',
      shortDescription: productFormData.shortDescription || productFormData.name,
      images: finalImages,
      specifications: {
        frameMaterial: productFormData.frameMaterial || 'Handcrafted Italian Mazzucchelli Acetate',
        lensMaterial: productFormData.lensMaterial || 'Diamond Crystal Mineral Glass',
        lensWidthMm: Number(productFormData.lensWidthMm) || 52,
        bridgeMm: Number(productFormData.bridgeMm) || 18,
        templeLengthMm: Number(productFormData.templeLengthMm) || 140,
        uvProtection: (productFormData.uvProtection || '').trim() || '100% UV400 Protection',
        isPolarized: Boolean(productFormData.isPolarized),
        frameShape: (productFormData.frameShape || 'Aviator') as Product['specifications']['frameShape'],
        gender: (productFormData.gender || 'Unisex') as Product['specifications']['gender'],
        fit: productFormData.fit || 'Standard',
        weightGrams: Number(productFormData.weightGrams) > 0 ? Number(productFormData.weightGrams) : (existingProd?.specifications?.weightGrams || 24)
      }
    };

    try {
      if (editingProductId) {
        const updated = await updateProduct(editingProductId, payload);
        if (updated) {
          setAdminProducts(prev => prev.map(p => (p.id === editingProductId || p.slug === editingProductId) ? updated : p));
        }
        showToast('Product updated successfully! Visible on all customer devices.', 'success');
      } else {
        const newProductPayload: Omit<Product, 'id'> = {
          ...payload,
          slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          brand: 'SPECSLOOK LUXURY',
          featured: true,
          newArrival: true,
          bestSeller: false,
          createdAt: new Date().toISOString(),
          variants: []
        };
        const created = await addProduct(newProductPayload);
        setAdminProducts(prev => [created, ...prev.filter(p => p.id !== created.id)]);
        showToast('New product created successfully! Visible on all customer devices.', 'success');
      }

      setIsProductModalOpen(false);
      setEditingProductId(null);
      await loadAdminData();
      await refreshProducts();
    } catch (err: any) {
      console.error('Error saving product:', err);
      showToast(err.message || 'Failed to save product.', 'error');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await deleteProduct(id);
      setAdminProducts(prev => prev.filter(p => p.id !== id && p.slug !== id));
      showToast(`Product "${name}" deleted successfully!`, 'success');
      await loadAdminData();
      await refreshProducts();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete product', 'error');
    }
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProductId(prod.id);
    const rawCategory = (prod.category || 'Eyeglasses').trim();
    const catLower = rawCategory.toLowerCase();
    const normalizedCategory = catLower.includes('attachment') || catLower.includes('clip')
      ? 'Attachments'
      : catLower.includes('eyeglass')
        ? 'Eyeglasses'
        : catLower.includes('sunglass')
          ? 'Sunglasses'
          : rawCategory;
    setProductFormData({
      name: prod.name || '',
      sku: prod.sku || '',
      category: normalizedCategory,
      price: prod.price || 4990,
      salePrice: prod.salePrice || 3990,
      stock: prod.stock !== undefined ? prod.stock : 10,
      rating: Number(prod.rating) > 0 ? Number(prod.rating) : 4.8,
      reviewsCount: Math.max(0, Number(prod.reviewsCount) || 0),
      description: prod.description || '',
      shortDescription: prod.shortDescription || '',
      frameMaterial: prod.specifications?.frameMaterial || 'Handcrafted Italian Mazzucchelli Acetate',
      lensMaterial: prod.specifications?.lensMaterial || 'Diamond Crystal Mineral Glass',
      uvProtection: prod.specifications?.uvProtection || '100% UV400 Protection',
      weightGrams: prod.specifications?.weightGrams || 24,
      frameShape: prod.specifications?.frameShape || 'Aviator',
      gender: prod.specifications?.gender || 'Unisex',
      fit: prod.specifications?.fit || 'Standard',
      isPolarized: Boolean(prod.specifications?.isPolarized),
      lensWidthMm: prod.specifications?.lensWidthMm || 52,
      bridgeMm: prod.specifications?.bridgeMm || 18,
      templeLengthMm: prod.specifications?.templeLengthMm || 140,
      images: Array.isArray(prod.images) ? [...prod.images] : []
    });
    setIsProductModalOpen(true);
  };

  // Convert File to base64 string
  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  // Upload photo files from user's system to server and database (mobile & real-domain resilient)
  const handleFilesFromSystem = async (files: FileList | File[], targetProductId?: string, isPrimary?: boolean) => {
    if (!files || files.length === 0) return;

    setIsUploadingPhoto(true);
    const validImageFiles = Array.from(files).filter(f => {
      if (f.size <= 0) return false;
      const mime = String(f.type || '').toLowerCase();
      const name = String(f.name || '').toLowerCase();
      if (mime.includes('svg') || name.endsWith('.svg')) return false;
      if (mime.startsWith('image/')) return true;
      // Some mobile browsers (Android/iOS photo pickers) omit file.type; fall back to extension check
      return /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(name);
    });

    if (validImageFiles.length === 0) {
      showToast('Please select valid JPG, PNG, WEBP, or GIF image files (SVG is not supported).', 'error');
      setIsUploadingPhoto(false);
      return;
    }

    const pat = (githubPat || localStorage.getItem('specslook_github_pat') || '').trim();
    const repo = (githubRepo || localStorage.getItem('specslook_github_repo') || '').trim();
    const hasGitHub = Boolean(pat && repo);

    // Recover fresh admin session token / Firebase ID token before uploading (survives mobile tab reloads)
    setUploadProgressText('Verifying admin session...');
    const session = await ensureAdminSession();
    const activeAdminToken = session.token;
    const activeFbIdToken = session.firebaseIdToken;

    if (!activeAdminToken && !activeFbIdToken && !(firebaseUser && hasGitHub)) {
      showToast(session.error || 'Admin session expired or required. Please sign in.', 'error');
      setIsUploadingPhoto(false);
      setUploadProgressText('');
      return;
    }

    const uploadSingleImageDurably = async (
      file: File,
      base64: string,
      opts?: { productId?: string; isPrimary?: boolean }
    ): Promise<{ url: string; product?: Product; persistedRemotely: boolean; warning?: string }> => {
      const gitHeaders: Record<string, string> = {};
      if (pat) gitHeaders['x-github-token'] = pat;
      if (repo) gitHeaders['x-github-repo'] = repo;

      const authHeaders: Record<string, string> = {};
      if (activeAdminToken) {
        authHeaders.Authorization = `Bearer ${activeAdminToken}`;
      } else if (activeFbIdToken) {
        authHeaders.Authorization = `Bearer ${activeFbIdToken}`;
      }
      if (activeFbIdToken) {
        authHeaders['X-Firebase-Id-Token'] = activeFbIdToken;
      }

      const endpoint = opts?.productId
        ? `/api/products/${encodeURIComponent(opts.productId)}/upload-image`
        : '/api/upload';

      let serverUrl = '';
      let serverFilename = '';
      let serverProduct: Product | undefined;
      let serverGithubSynced = false;
      let serverError = '';
      let serverStatus = 0;

      if (activeAdminToken || activeFbIdToken) {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders,
              ...gitHeaders
            },
            credentials: 'include',
            body: JSON.stringify({
              imageBase64: base64,
              filename: file.name,
              ...(opts?.productId ? { isPrimary: opts.isPrimary || false } : {})
            })
          });
          serverStatus = res.status;

          const contentType = res.headers.get('content-type') || '';
          const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

          if (res.ok && data?.success && data?.url && !String(data.url).startsWith('data:')) {
            serverUrl = String(data.url);
            serverFilename = String(data.filename || data.name || file.name);
            serverProduct = data.product || undefined;
            serverGithubSynced = Boolean(data.githubSynced);
          } else {
            serverError = data?.error || `Upload endpoint unavailable (HTTP ${res.status})`;
          }
        } catch (err: any) {
          serverError = err?.message || 'Upload endpoint unreachable';
        }
      }

      // If GitHub credentials are configured and server didn't confirm GitHub commit (e.g. Vercel serverless FS
      // or cookie/session unavailable on mobile), push binary image directly to GitHub public/uploads/ from browser.
      if (hasGitHub && !serverGithubSynced) {
        const ghRes = await uploadImageToGitHubDirect({
          filename: serverFilename || file.name,
          dataUrlOrBase64: base64,
          token: pat,
          repo
        });
        if (ghRes.success && ghRes.url) {
          return {
            url: serverUrl || ghRes.url,
            product: serverProduct,
            persistedRemotely: true
          };
        }
        if (serverUrl) {
          return {
            url: serverUrl,
            product: serverProduct,
            persistedRemotely: false,
            warning: ghRes.message || 'Saved on server disk only; GitHub sync failed.'
          };
        }
        throw new Error(ghRes.message || serverError || 'Image upload failed');
      }

      if (serverUrl) {
        return {
          url: serverUrl,
          product: serverProduct,
          persistedRemotely: serverGithubSynced || !hasGitHub,
          warning: !hasGitHub
            ? undefined
            : serverGithubSynced
            ? undefined
            : 'Saved locally, GitHub sync not confirmed.'
        };
      }

      if (serverStatus === 401 && !hasGitHub) {
        throw new Error(
          session.error ||
            'Admin session expired on this browser. Please sign in again or connect GitHub PAT & Repo in Admin Settings.'
        );
      }

      throw new Error(
        serverError ||
          'Upload failed. Connect your GitHub PAT & Repo in Admin Settings so photos persist permanently on www.specslook.com.'
      );
    };

    try {
      // 1. Direct upload into an existing product in the database
      if (targetProductId) {
        setUploadProgressText(`Uploading ${validImageFiles.length} photo(s) into product database...`);
        let latestProduct: Product | null = null;
        const newImages: string[] = [];
        const warnings: string[] = [];

        for (let i = 0; i < validImageFiles.length; i++) {
          const file = validImageFiles[i];
          setUploadProgressText(`Optimizing & uploading photo ${i + 1} of ${validImageFiles.length}: ${file.name}...`);
          let base64: string;
          try {
            base64 = await compressImageFile(file, 1200, 0.85);
          } catch {
            base64 = await readFileAsBase64(file);
          }

          const result = await uploadSingleImageDurably(file, base64, {
            productId: targetProductId,
            isPrimary
          });
          if (result.product) latestProduct = result.product;
          if (result.warning) warnings.push(result.warning);
          newImages.push(result.url);
        }

        // Only push via updateProduct if the direct upload endpoint didn't already persist it
        if (!latestProduct) {
          const existingProd = adminProducts.find(p => p.id === targetProductId);
          if (existingProd) {
            const combinedImages = isPrimary
              ? [...newImages, ...existingProd.images.filter(img => !newImages.includes(img))]
              : [...existingProd.images.filter(img => !newImages.includes(img)), ...newImages];
            await updateProduct(targetProductId, { images: combinedImages });
            setAdminProducts(prev => prev.map(p => p.id === targetProductId ? { ...p, images: combinedImages } : p));
          }
        } else {
          setAdminProducts(prev => prev.map(p => p.id === targetProductId ? latestProduct! : p));
        }

        // Clear any broken flag for newly replaced URLs
        setBrokenImageUrls(prev => {
          const next = { ...prev };
          newImages.forEach(u => delete next[u]);
          return next;
        });

        if (warnings.length > 0) {
          showToast(`Uploaded ${newImages.length} photo(s) with sync warning: ${warnings[0]}`, 'error');
        } else {
          showToast(`Saved ${newImages.length} verified photo(s) into product database & live store!`, 'success');
        }
        if (latestProduct) {
          setPhotoUploadTargetProd(latestProduct);
        }
        await loadAdminData();
        refreshProducts();
      } else {
        // 2. Uploading within the Add / Edit Product modal
        setUploadProgressText(`Uploading ${validImageFiles.length} photo(s)...`);
        const uploadedUrls: string[] = [];
        const warnings: string[] = [];

        for (let i = 0; i < validImageFiles.length; i++) {
          const file = validImageFiles[i];
          setUploadProgressText(`Optimizing & uploading photo ${i + 1} of ${validImageFiles.length}: ${file.name}...`);
          let base64: string;
          try {
            base64 = await compressImageFile(file, 1200, 0.85);
          } catch {
            base64 = await readFileAsBase64(file);
          }

          const result = await uploadSingleImageDurably(file, base64);
          if (result.warning) warnings.push(result.warning);
          uploadedUrls.push(result.url);
        }

        setBrokenImageUrls(prev => {
          const next = { ...prev };
          uploadedUrls.forEach(u => delete next[u]);
          return next;
        });

        setProductFormData(prev => {
          const filtered = prev.images.filter(img => !img.includes('photo-1572635196237-14b3f281503f'));
          return {
            ...prev,
            images: [...uploadedUrls, ...filtered.filter(img => !uploadedUrls.includes(img))]
          };
        });

        if (warnings.length > 0) {
          showToast(`Added ${uploadedUrls.length} photo(s) with warning: ${warnings[0]}`, 'error');
        } else {
          showToast(`Uploaded ${uploadedUrls.length} verified photo(s)! Click "Save Changes" to persist.`, 'success');
        }
      }
    } catch (err: any) {
      console.error('Photo upload failed:', err);
      showToast(err.message || 'Photo upload failed. Please check GitHub Settings and try again.', 'error');
    } finally {
      setIsUploadingPhoto(false);
      setUploadProgressText('');
      if (formFileInputRef.current) formFileInputRef.current.value = '';
      if (quickFileInputRef.current) quickFileInputRef.current.value = '';
    }
  };

  // Set image as primary cover in Product Form
  const handleSetPrimaryImage = (index: number) => {
    setProductFormData(prev => {
      const imgs = [...prev.images];
      const selected = imgs.splice(index, 1)[0];
      imgs.unshift(selected);
      return { ...prev, images: imgs };
    });
    showToast('Cover photo updated in form');
  };

  // Remove image in Product Form
  const handleRemoveImage = (index: number) => {
    setProductFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index)
    }));
    showToast('Photo removed from product');
  };

  // Quick Modal: Set Primary Cover Photo in Database
  const handleSetQuickModalPrimary = async (index: number) => {
    if (!photoUploadTargetProd) return;
    const session = await ensureAdminSession();
    const hasGitCreds = Boolean(
      (githubPat || localStorage.getItem('specslook_github_pat') || '').trim() &&
      (githubRepo || localStorage.getItem('specslook_github_repo') || '').trim()
    );
    if (!session.token && !(firebaseUser && hasGitCreds)) {
      showToast(session.error || 'Admin session expired. Please sign in again.', 'error');
      return;
    }
    const currentImgs = [...photoUploadTargetProd.images];
    const target = currentImgs.splice(index, 1)[0];
    currentImgs.unshift(target);

    try {
      const updated = await updateProduct(photoUploadTargetProd.id, { images: currentImgs });
      if (updated) {
        setPhotoUploadTargetProd(updated);
        setAdminProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
      }
      showToast('Primary cover photo updated and synced!', 'success');
      await loadAdminData();
      await refreshProducts();
    } catch (err: any) {
      showToast(err.message || 'Failed to update primary photo', 'error');
    }
  };

  // Quick Modal: Delete Image from Database
  const handleDeleteQuickModalImage = async (index: number) => {
    if (!photoUploadTargetProd) return;
    const session = await ensureAdminSession();
    const hasGitCreds = Boolean(
      (githubPat || localStorage.getItem('specslook_github_pat') || '').trim() &&
      (githubRepo || localStorage.getItem('specslook_github_repo') || '').trim()
    );
    if (!session.token && !(firebaseUser && hasGitCreds)) {
      showToast(session.error || 'Admin session expired. Please sign in again.', 'error');
      return;
    }
    if (photoUploadTargetProd.images.length <= 1) {
      showToast('A product must have at least one image', 'error');
      return;
    }
    const currentImgs = photoUploadTargetProd.images.filter((_, i) => i !== index);

    try {
      const updated = await updateProduct(photoUploadTargetProd.id, { images: currentImgs });
      if (updated) {
        setPhotoUploadTargetProd(updated);
        setAdminProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
      }
      showToast('Photo removed from product and synced!', 'success');
      await loadAdminData();
      await refreshProducts();
    } catch (err: any) {
      showToast(err.message || 'Failed to remove photo', 'error');
    }
  };

  // Image Upload handler (supports adding external URL or file picker simulation)
  // Image Upload handler (supports adding external URL or file picker)
  const handleAddImageUrl = () => {
    setShowUrlInput(prev => !prev);
  };

  const handleAddUrlSubmit = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:image/') || trimmed.startsWith('/')) {
      setProductFormData(prev => ({
        ...prev,
        images: [...prev.images, trimmed]
      }));
      setNewImageUrl('');
      setShowUrlInput(false);
      showToast('Image URL added to frame photos', 'success');
    } else {
      showToast('Please enter a valid image URL starting with http:// or https://', 'error');
    }
  };

  // Export loaded Firestore orders CSV locally
  const handleExportCSV = () => {
    if (fsOrders.length === 0) {
      showToast('No orders loaded to export.', 'info');
      return;
    }
    const header = ['txnid', 'custName', 'custPhone', 'custEmail', 'city', 'total', 'payStatus', 'status', 'courier', 'tracking'];
    const lines = [
      header.join(','),
      ...fsOrders.map((o) =>
        [
          o.txnid,
          `"${(o.custName || '').replace(/"/g, '""')}"`,
          o.custPhone,
          o.custEmail,
          `"${(o.city || '').replace(/"/g, '""')}"`,
          o.total,
          o.payStatus,
          o.status,
          `"${(o.courier || '').replace(/"/g, '""')}"`,
          `"${(o.tracking || '').replace(/"/g, '""')}"`
        ].join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `specslook-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Coupon Creation
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const session = await ensureAdminSession();
    if (!session.token && !session.firebaseIdToken) {
      showToast(session.error || 'Admin session expired. Please sign in again.', 'error');
      return;
    }

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session.token) {
        headers.Authorization = `Bearer ${session.token}`;
      } else if (session.firebaseIdToken) {
        headers.Authorization = `Bearer ${session.firebaseIdToken}`;
      }
      if (session.firebaseIdToken) {
        headers['X-Firebase-Id-Token'] = session.firebaseIdToken;
      }
      const res = await fetch('/api/coupons', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(couponFormData)
      });

      if (res.ok) {
        showToast(`Coupon ${couponFormData.code} created`);
        setIsCouponModalOpen(false);
        loadAdminData();
      }
    } catch (err) {
      showToast('Error creating coupon', 'error');
    }
  };

  // If Loading Admin / Firebase Auth State -> Show Clean Verification Screen
  if (adminAuthLoading || !firebaseAuthReady) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col justify-center items-center py-12 px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <img src="/shop-logopng-white.png" alt="Specslook" className="h-12 w-auto object-contain animate-pulse" />
          <div className="flex items-center gap-2 text-neutral-400 text-xs font-medium tracking-wider uppercase">
            <Loader2 className="w-4 h-4 animate-spin text-red-500" />
            <span>Verifying Admin Session...</span>
          </div>
        </div>
      </div>
    );
  }

  // If Neither Session Authenticated -> Show Admin Login Portal (Google Sign-In + Admin Key)
  if (!adminToken && !firebaseUser) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="flex justify-center mb-3">
            <img src="/shop-logopng-white.png" alt="Specslook" className="h-14 w-auto object-contain" />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-white">
            Merchant Portal
          </h1>
          <p className="mt-2 text-xs text-neutral-400 font-medium">
            Authorized administrative access for store operations & inventory control.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-2xl rounded-xs sm:px-10 border border-neutral-800">
            {/* 24-Hour IP Lockout Alert Banner */}
            {lockoutStatus?.locked ? (
              <div className="mb-6 p-4 bg-red-50 border-2 border-red-600 rounded-xs text-red-900 space-y-2">
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider text-red-700">
                  <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                  <span>Access Temporarily Suspended</span>
                </div>
                <p className="text-xs font-semibold leading-relaxed">
                  3 consecutive failed authentication attempts were detected from your network IP{' '}
                  <code className="bg-red-100 px-1.5 py-0.5 font-mono text-[11px] rounded-xs font-bold text-red-900">
                    {lockoutStatus.clientIp || 'Client IP'}
                  </code>.
                </p>
                <div className="bg-red-100/70 p-2.5 rounded-xs text-xs font-bold text-red-800 flex items-center justify-between">
                  <span>Lockout Period:</span>
                  <span className="font-mono text-red-900 font-extrabold">
                    {lockoutStatus.remainingHours !== undefined ? `${lockoutStatus.remainingHours}h ${lockoutStatus.remainingMins || 0}m remaining` : '24 Hours'}
                  </span>
                </div>
                <p className="text-[10px] text-red-600 pt-1 border-t border-red-200/80">
                  This terminal is locked to safeguard store inventory and customer records. Please contact Specslook systems administration if you require urgent reset.
                </p>
              </div>
            ) : (
              <>
                {/* Warnings / Error feedback */}
                {loginError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-300 text-red-700 text-xs rounded-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span className="font-medium leading-tight">{loginError}</span>
                  </div>
                )}

                {/* Attempt Warning Notice */}
                {lockoutStatus?.attemptsRemaining !== undefined && lockoutStatus.attemptsRemaining < 3 && (
                  <div className="mb-4 p-2.5 bg-amber-50 border border-amber-300 text-amber-800 text-xs rounded-xs flex items-center gap-2">
                    <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="font-semibold text-[11px]">
                      Security Note: <strong>{lockoutStatus.attemptsRemaining}</strong> attempt(s) remaining before 24-hour IP lockout.
                    </span>
                  </div>
                )}
              </>
            )}

            <div className="mb-6 pb-6 border-b border-neutral-200 space-y-2.5">
              <button
                type="button"
                onClick={() => handleFirebaseGoogleSignIn(false)}
                disabled={firebaseSignInLoading}
                className="w-full bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-500 text-white text-xs font-extrabold py-3.5 px-4 uppercase tracking-widest transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                {firebaseSignInLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4 text-emerald-400" />
                )}
                <span>Continue with Google (Admin + Cloud Firestore)</span>
              </button>
              <p className="text-[10px] text-neutral-500 text-center">
                Automatically connects Merchant Console, Cloud Firestore orders, Rx photos &amp; eye tests.
              </p>
            </div>

            <div className="relative mb-4 text-center">
              <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                Or Sign In With Merchant Credentials
              </span>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">
                  Administrator Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    disabled={lockoutStatus?.locked || loginLoading}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter admin ID"
                    autoComplete="username"
                    className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium disabled:bg-neutral-100 disabled:text-neutral-400"
                  />
                  <User className="w-4 h-4 text-neutral-400 absolute right-3 top-3.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">
                  Security Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={lockoutStatus?.locked || loginLoading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter security key"
                    autoComplete="current-password"
                    className="w-full text-xs p-3 pr-10 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium disabled:bg-neutral-100 disabled:text-neutral-400 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={lockoutStatus?.locked}
                    className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-700 p-0.5 cursor-pointer"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading || lockoutStatus?.locked}
                className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold py-3.5 px-4 uppercase tracking-widest transition-colors shadow-md disabled:bg-neutral-400 disabled:cursor-not-allowed cursor-pointer"
              >
                {lockoutStatus?.locked
                  ? 'Access Locked (24 Hours)'
                  : loginLoading
                  ? 'Authenticating...'
                  : 'Sign In To Catalog Console'}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-neutral-200 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[10px] text-neutral-500 font-medium">
                <Shield className="w-3.5 h-3.5 text-neutral-400" />
                <span>Protected by IP-Level Brute-Force Rate Limiting (3 attempts max)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filtered lists
  const activeAdminProducts = (adminProducts && adminProducts.length > 0) ? adminProducts : (products || []);
  const filteredAdminProducts = activeAdminProducts.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredFsOrders = fsOrders.filter((o) => {
    if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
    if (fsOrderPayFilter !== 'all' && o.payStatus !== fsOrderPayFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      const matchTxn = (o.txnid || '').toLowerCase().includes(q);
      const matchName = (o.custName || '').toLowerCase().includes(q);
      const matchPhone = (o.custPhone || '').includes(q);
      const matchCity = (o.city || '').toLowerCase().includes(q);
      if (!matchTxn && !matchName && !matchPhone && !matchCity) return false;
    }
    return true;
  });

  const filteredEyeTests = fsEyeTests.filter((t) => {
    if (!eyeTestSearch.trim()) return true;
    const q = eyeTestSearch.toLowerCase();
    return (
      (t.name || '').toLowerCase().includes(q) ||
      (t.phone || '').includes(q) ||
      (t.city || '').toLowerCase().includes(q)
    );
  });

  const filteredCustomers = fsCustomers.filter((c) => {
    if (!customerSearch.trim()) return true;
    const q = customerSearch.toLowerCase();
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.phone || '').includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.city || '').toLowerCase().includes(q)
    );
  });

  // Live Firestore KPI derivations (no mock figures)
  const paidRevenueTotal = fsOrders
    .filter((o) => o.payStatus === 'paid')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingFulfillmentCount = fsOrders.filter(
    (o) => o.status === 'processing' || o.status === 'lens_fitting'
  ).length;
  const lowStockCount = activeAdminProducts.filter((p) => (p.stock || 0) <= 3).length;

  return (
    <div className="bg-neutral-100 min-h-screen pb-20">
      {/* Top Admin Bar */}
      <header className="bg-neutral-950 text-white border-b border-neutral-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/shop-logopng-white.png" alt="Specslook" className="h-9 w-auto object-contain" />
            <div className="border-l border-neutral-700 pl-3">
              <span className="font-black text-xs uppercase tracking-wider text-neutral-300">
                MERCHANT PORTAL
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-xs">
                {firebaseUser?.email || adminUser?.name || 'Admin'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!firebaseUser && (
              <button
                type="button"
                onClick={() => handleFirebaseGoogleSignIn(false, adminUser?.email)}
                disabled={firebaseSignInLoading}
                className="text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{firebaseSignInLoading ? 'Connecting...' : 'Connect Cloud Firestore'}</span>
              </button>
            )}
            <button
              onClick={() => navigateTo('home')}
              className="text-xs text-neutral-400 hover:text-white transition-colors"
            >
              Customer Site &rarr;
            </button>
            <button
              onClick={() => {
                logoutAdmin();
                signOutFirebase().catch(() => {});
              }}
              className="text-xs bg-neutral-900 hover:bg-red-600 text-neutral-300 hover:text-white px-3 py-1.5 rounded-xs transition-colors flex items-center gap-1.5 border border-neutral-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex overflow-x-auto space-x-6 text-xs font-bold uppercase tracking-wider">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'orders', label: `Orders (${fsOrders.length})`, icon: ShoppingBag },
            { id: 'eye-tests', label: fsEyeTestsLoaded ? `Home Eye Tests (${fsEyeTests.length})` : 'Home Eye Tests', icon: Calendar },
            { id: 'customers', label: fsCustomersLoaded ? `Customers (${fsCustomers.length})` : 'Customers', icon: Users },
            { id: 'products', label: `Products (${adminProducts.length})`, icon: Package },
            { id: 'categories', label: `Categories (${adminCategories.length})`, icon: Tag },
            { id: 'stores', label: `Stores (${adminStores.length})`, icon: MapPin },
            { id: 'coupons', label: `Coupons (${adminCoupons.length})`, icon: Tag },
            { id: 'google-merchant', label: 'Google Merchant Feed', icon: Globe }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabSelect(tab.id as any)}
              className={`py-3.5 flex items-center gap-1.5 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-red-600 text-white font-black'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Main Admin Dashboard Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {!firebaseUser && (
          <div className="mb-6 bg-amber-50 border border-amber-300 rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-950">
              <strong className="font-black uppercase tracking-wider block">
                {unauthorizedDomainModal
                  ? 'Authorize specslook.com in Firebase Console (Optional for direct Google Auth)'
                  : firestorePopupBlocked
                  ? 'Finish Connecting Google Account (Popup Blocked)'
                  : 'Cloud Firestore Direct Sync (Optional)'}
              </strong>
              <span>
                {unauthorizedDomainModal
                  ? 'Your Admin Dashboard is 100% active. To also enable direct Google Auth on specslook.com, add specslook.com in Firebase Console Authorized Domains.'
                  : firestorePopupBlocked
                  ? 'Your browser blocked the Google sign-in window. Click once to connect.'
                  : 'Your Admin Dashboard is connected via secure Specslook Server sync. You can optionally connect your Google account.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setUnauthorizedDomainModal(true)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-bold px-3 py-2 uppercase tracking-wider rounded-xs cursor-pointer"
              >
                Domain Setup Guide
              </button>
              <button
                type="button"
                onClick={() => handleFirebaseGoogleSignIn(false, adminUser?.email)}
                disabled={firebaseSignInLoading}
                className="bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-extrabold px-4 py-2 uppercase tracking-wider rounded-xs shrink-0 cursor-pointer"
              >
                {firebaseSignInLoading ? 'Connecting...' : 'Connect Google'}
              </button>
            </div>
          </div>
        )}

        {firebaseUser && firebaseSyncError && (
          <div className="mb-6 bg-red-50 border border-red-300 rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-red-900">
              <strong className="font-black uppercase tracking-wider block">
                Unauthorized Google Account ({firebaseUser.email})
              </strong>
              <span>{firebaseSyncError}</span>
            </div>
            <button
              type="button"
              onClick={() => handleFirebaseGoogleSignIn(true)}
              disabled={firebaseSignInLoading}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold px-4 py-2.5 uppercase tracking-wider rounded-xs shrink-0 cursor-pointer"
            >
              Switch Google Account
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW ANALYTICS */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Live KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-neutral-500">Paid Revenue (Loaded)</span>
                  <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                    ₹
                  </span>
                </div>
                <div className="mt-2 text-2xl font-black text-neutral-900">
                  ₹{paidRevenueTotal.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-emerald-700 font-semibold">
                  From {fsOrders.filter((o) => o.payStatus === 'paid').length} verified paid orders
                </div>
              </div>

              <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-neutral-500">Recent Firestore Orders</span>
                  <ShoppingBag className="w-5 h-5 text-neutral-400" />
                </div>
                <div className="mt-2 text-2xl font-black text-neutral-900">
                  {fsOrders.length}
                </div>
                <div className="mt-1 text-[11px] text-neutral-500">
                  {pendingFulfillmentCount} awaiting lens fitting / dispatch
                </div>
              </div>

              <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-neutral-500">Active Eyewear Frames</span>
                  <Package className="w-5 h-5 text-neutral-400" />
                </div>
                <div className="mt-2 text-2xl font-black text-neutral-900">
                  {activeAdminProducts.length}
                </div>
                <div className="mt-1 text-[11px] text-neutral-500">
                  Across Sunglasses, Eyeglasses &amp; Attachments
                </div>
              </div>

              <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-neutral-500">Stock Alerts</span>
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                </div>
                <div className="mt-2 text-2xl font-black text-neutral-900">
                  {lowStockCount}
                </div>
                <div className="mt-1 text-[11px] text-amber-600 font-semibold">
                  Frames with 3 or fewer units
                </div>
              </div>
            </div>

            {/* Payment Gateway Status Banner */}
            <div className="bg-white p-5 border border-neutral-200 rounded-xs shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-900">
                    Online Payment Gateway Status
                  </span>
                  {payuStatus?.configured ? (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs bg-emerald-100 text-emerald-800">
                      {payuStatus.mode} ({payuStatus.env}) ACTIVE
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs bg-amber-100 text-amber-800">
                      Simulator / Setup Mode
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-600">
                  {payuStatus?.configured
                    ? `Merchant Key (${payuStatus.merchantKeyMasked || 'configured'}) active in ${payuStatus.env} mode.`
                    : 'Configure server payment environment variables to enable live hosted checkout.'}
                </p>
              </div>
              <div className="text-[11px] font-mono text-neutral-500 bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xs shrink-0">
                {payuStatus?.configured ? `${payuStatus.mode} (${payuStatus.env})` : 'Setup Mode'}
              </div>
            </div>

            {/* Recent Orders Preview */}
            <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                  Latest 5 Orders (Firestore Live)
                </h3>
                <button
                  onClick={() => handleTabSelect('orders')}
                  className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                >
                  Manage All Orders &rarr;
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left text-neutral-700">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Delivery Date</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {fsOrders.slice(0, 5).map((order) => {
                      const shipDraft = inlineShipDrafts[order.docId];
                      const isRowUpdating = inlineUpdatingOrderId === order.docId;
                      const deliveryDraft = inlineDeliveryDrafts[order.docId];
                      const isDeliverySaving = inlineUpdatingDeliveryId === order.docId;
                      const formattedDelivery = formatDisplayDeliveryDate(order.estimatedDeliveryDate);
                      return (
                        <tr key={order.docId} className="hover:bg-neutral-50 align-top">
                          <td className="py-3 px-4 font-mono font-bold text-neutral-900">{order.txnid}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-neutral-900">{order.custName}</div>
                            <div className="text-[10px] text-neutral-500">+91 {order.custPhone} • {order.city}</div>
                          </td>
                          <td className="py-3 px-4">{(order.items || []).length} item(s)</td>
                          <td className="py-3 px-4 font-bold text-neutral-900">₹{(order.total || 0).toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4">
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs ${
                              order.payStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : order.payStatus === 'failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {order.payStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4 space-y-1.5 min-w-[175px]">
                            {deliveryDraft !== undefined ? (
                              <div className="flex flex-col gap-1.5 bg-neutral-50 border border-neutral-200 p-2 rounded-xs">
                                <input
                                  type="date"
                                  aria-label={`Set delivery date for ${order.txnid}`}
                                  value={deliveryDraft}
                                  onChange={(e) =>
                                    setInlineDeliveryDrafts((prev) => ({
                                      ...prev,
                                      [order.docId]: e.target.value
                                    }))
                                  }
                                  className="text-[11px] px-2 py-1 border border-neutral-300 bg-white font-medium text-neutral-900"
                                />
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    disabled={isDeliverySaving}
                                    onClick={() => handleSaveInlineDelivery(order)}
                                    className="flex-1 bg-neutral-900 hover:bg-red-600 text-white text-[10px] font-bold py-1 px-2 uppercase rounded-xs cursor-pointer"
                                  >
                                    {isDeliverySaving ? 'Saving...' : 'Save'}
                                  </button>
                                  {order.estimatedDeliveryDate && (
                                    <button
                                      type="button"
                                      disabled={isDeliverySaving}
                                      onClick={() => handleSaveInlineDelivery(order, '')}
                                      className="px-2 py-1 text-[10px] border border-red-200 bg-red-50 text-red-700 font-bold rounded-xs cursor-pointer"
                                    >
                                      Clear
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInlineDeliveryDrafts((prev) => {
                                        const c = { ...prev };
                                        delete c[order.docId];
                                        return c;
                                      })
                                    }
                                    className="px-2 py-1 text-[10px] border border-neutral-300 bg-white text-neutral-600 rounded-xs cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <div className={`text-[11px] font-bold flex items-center gap-1 ${
                                  formattedDelivery ? 'text-neutral-900' : 'text-neutral-400'
                                }`}>
                                  <Calendar className={`w-3.5 h-3.5 shrink-0 ${formattedDelivery ? 'text-red-600' : 'text-neutral-400'}`} />
                                  <span>{formattedDelivery || 'Auto (+7 days)'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenInlineDelivery(order)}
                                    className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 hover:text-neutral-900 cursor-pointer"
                                  >
                                    {formattedDelivery ? 'Change Date' : '+ Add Date'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => navigateTo('tracking', { query: order.txnid })}
                                    className="text-[10px] font-bold text-neutral-500 hover:text-neutral-900 inline-flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <span>Track</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 space-y-1.5">
                            <select
                              aria-label={`Change order ${order.txnid} status`}
                              value={shipDraft ? 'shipped' : order.status}
                              disabled={isRowUpdating}
                              onChange={(e) =>
                                handleInlineOrderStatusChange(order, e.target.value as FirestoreOrderStatus)
                              }
                              className="text-[11px] font-extrabold uppercase px-2 py-1 border border-neutral-300 bg-white rounded-xs cursor-pointer disabled:opacity-50"
                            >
                              <option value="processing">processing</option>
                              <option value="lens_fitting">lens_fitting</option>
                              <option value="shipped">shipped</option>
                              <option value="delivered">delivered</option>
                              <option value="cancelled">cancelled</option>
                            </select>
                            {shipDraft && (
                              <div className="flex flex-col gap-1.5 bg-neutral-50 border border-neutral-200 p-2 rounded-xs min-w-[180px]">
                                <input
                                  type="text"
                                  value={shipDraft.courier}
                                  onChange={(e) =>
                                    setInlineShipDrafts((prev) => ({
                                      ...prev,
                                      [order.docId]: { ...shipDraft, courier: e.target.value }
                                    }))
                                  }
                                  placeholder="Courier (e.g. BlueDart)"
                                  className="text-[11px] px-2 py-1 border border-neutral-300 bg-white"
                                />
                                <input
                                  type="text"
                                  value={shipDraft.tracking}
                                  onChange={(e) =>
                                    setInlineShipDrafts((prev) => ({
                                      ...prev,
                                      [order.docId]: { ...shipDraft, tracking: e.target.value }
                                    }))
                                  }
                                  placeholder="Tracking / AWB"
                                  className="text-[11px] px-2 py-1 border border-neutral-300 bg-white font-mono"
                                />
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    disabled={isRowUpdating}
                                    onClick={() => handleSaveInlineShipping(order)}
                                    className="flex-1 bg-neutral-900 hover:bg-red-600 text-white text-[10px] font-bold py-1 px-2 uppercase rounded-xs cursor-pointer"
                                  >
                                    {isRowUpdating ? 'Saving...' : 'Save Dispatch'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInlineShipDrafts((prev) => {
                                        const c = { ...prev };
                                        delete c[order.docId];
                                        return c;
                                      })
                                    }
                                    className="px-2 py-1 text-[10px] border border-neutral-300 bg-white text-neutral-600 rounded-xs cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {fsOrders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-neutral-400">
                          {fsOrdersLoading ? 'Loading Firestore orders...' : 'No orders synced yet.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            {/* GitHub REST API Git-Based Store Credentials & Persistence Card */}
            <div className="bg-white border border-neutral-200 rounded-xs shadow-xs overflow-hidden">
              <div className="p-4 bg-neutral-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xs bg-neutral-800 border border-neutral-700 flex items-center justify-center text-red-500">
                    <GitBranch className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-xs uppercase tracking-wider text-white">
                        Git-Based Headless Store Persistence (GitHub REST API)
                      </h3>
                      {githubPat && githubRepo ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Configured ({githubRepo})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          <AlertTriangle className="w-3 h-3 text-amber-400" />
                          Credentials Required
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-400">
                      Product mutations (create/edit/delete) propagate to GitHub Contents REST API and commit directly to <code className="text-neutral-200 bg-neutral-800 px-1 py-0.5 rounded-xs">data/specslook_db.json</code>.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsGitConfigOpen(!isGitConfigOpen)}
                    className="text-xs text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 px-3 py-1.5 rounded-xs transition-colors cursor-pointer border border-neutral-700 font-bold"
                  >
                    {isGitConfigOpen ? 'Hide Settings' : 'Configure Credentials'}
                  </button>
                </div>
              </div>

              {isGitConfigOpen && (
                <form onSubmit={handleSaveGitCredentials} className="p-5 bg-neutral-50 border-t border-neutral-200 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* GitHub PAT Input */}
                    <div>
                      <label htmlFor="github-pat-input" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Key className="w-3.5 h-3.5 text-neutral-500" />
                          GitHub Personal Access Token (PAT)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowGithubPat(!showGithubPat)}
                          className="text-[10px] text-neutral-500 hover:text-neutral-800 flex items-center gap-1 cursor-pointer"
                        >
                          {showGithubPat ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {showGithubPat ? 'Hide' : 'Reveal'}
                        </button>
                      </label>
                      <input
                        id="github-pat-input"
                        type={showGithubPat ? 'text' : 'password'}
                        value={githubPat}
                        onChange={(e) => setGithubPat(e.target.value)}
                        placeholder="ghp_xxxxxxxxxxxxxxxxxxxx or github_pat_..."
                        className="w-full text-xs px-3 py-2 border border-neutral-300 bg-white rounded-xs focus:outline-none focus:border-neutral-900 font-mono"
                      />
                      <p className="mt-1 text-[10px] text-neutral-500">
                        Saved in your local browser storage. Passed dynamically in <code className="bg-neutral-200/60 px-1 py-0.5 rounded-xs">x-github-token</code> header. Requires repo &gt; contents:write permission.
                      </p>
                    </div>

                    {/* Repository Path Input */}
                    <div>
                      <label htmlFor="github-repo-input" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5 flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5 text-neutral-500" />
                        Repository Path (owner/repo)
                      </label>
                      <input
                        id="github-repo-input"
                        type="text"
                        value={githubRepo}
                        onChange={(e) => setGithubRepo(e.target.value)}
                        placeholder="owner/repo (e.g. username/specslook-store)"
                        className="w-full text-xs px-3 py-2 border border-neutral-300 bg-white rounded-xs focus:outline-none focus:border-neutral-900 font-mono"
                      />
                      <p className="mt-1 text-[10px] text-neutral-500">
                        Target repository path. Passed dynamically in <code className="bg-neutral-200/60 px-1 py-0.5 rounded-xs">x-github-repo</code> header for inventory mutations.
                      </p>
                    </div>
                  </div>

                  {/* Actions & Connection Feedback */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200">
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-extrabold px-4 py-2 uppercase tracking-wider rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Save Credentials</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleTestGitConnection}
                        disabled={gitTestStatus?.loading || !githubPat || !githubRepo}
                        className="bg-white hover:bg-neutral-100 text-neutral-800 border border-neutral-300 text-xs font-extrabold px-4 py-2 uppercase tracking-wider rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {gitTestStatus?.loading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-600" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5 text-neutral-600" />
                        )}
                        <span>{gitTestStatus?.loading ? 'Testing...' : 'Test Connection'}</span>
                      </button>
                    </div>

                    <div className="text-[11px] text-neutral-500">
                      Static local source: <code className="bg-neutral-200/60 px-1 py-0.5 rounded-xs font-mono">data/specslook_db.json</code>
                    </div>
                  </div>

                  {/* Test Connection Result Alert */}
                  {gitTestStatus && (
                    <div className={`p-3 rounded-xs text-xs flex items-start gap-2 ${
                      gitTestStatus.connected
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                        : (gitTestStatus.loading ? 'bg-neutral-100 text-neutral-700' : 'bg-red-50 text-red-900 border border-red-200')
                    }`}>
                      {gitTestStatus.connected ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : gitTestStatus.loading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-neutral-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-bold">
                          {gitTestStatus.connected
                            ? 'Connection Verified'
                            : gitTestStatus.loading
                            ? 'Verifying GitHub Repository & File SHA...'
                            : 'Connection Failed'}
                        </div>
                        <div className="text-[11px] mt-0.5">
                          {gitTestStatus.message || gitTestStatus.error}
                        </div>
                        {gitTestStatus.sha && (
                          <div className="text-[10px] font-mono text-emerald-800 mt-1">
                            Remote Target SHA: {gitTestStatus.sha}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>

            <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
              <div className="flex items-center gap-3">
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                  Eyewear Product Catalog ({activeAdminProducts.length})
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search by name, SKU..."
                    className="text-xs pl-9 pr-3 py-2 border border-neutral-300 focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <button
                  onClick={() => {
                    if (activeAdminProducts.length > 0) {
                      setPhotoUploadTargetProd(activeAdminProducts[0]);
                      setIsQuickPhotoModalOpen(true);
                    } else {
                      showToast('Please add a product first before uploading photos', 'error');
                    }
                  }}
                  className="bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold px-3.5 py-2 uppercase tracking-wider flex items-center gap-1.5 transition-colors border border-neutral-700 rounded-xs cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-red-500" />
                  <span>Upload Photo</span>
                </button>

                <button
                  id="admin-add-product-button"
                  onClick={() => {
                    setEditingProductId(null);
                    setProductFormData({
                      name: '',
                      sku: `SL-${Math.floor(1000 + Math.random() * 9000)}`,
                      category: 'Sunglasses',
                      price: 6990,
                      salePrice: 4990,
                      stock: 25,
                      rating: 4.9,
                      reviewsCount: 12,
                      description: 'Handcrafted luxury eyewear silhouette with diamond crystal mineral lenses.',
                      shortDescription: 'Classic Italian styling with precision optics.',
                      frameMaterial: 'Handcrafted Italian Mazzucchelli Acetate',
                      lensMaterial: 'Diamond Crystal Mineral Glass',
                      uvProtection: '100% UV400 Protection',
                      weightGrams: 24,
                      frameShape: 'Aviator',
                      gender: 'Unisex',
                      fit: 'Standard',
                      isPolarized: true,
                      lensWidthMm: 52,
                      bridgeMm: 18,
                      templeLengthMm: 140,
                      images: []
                    });
                    setIsProductModalOpen(true);
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-2 uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {/* Products Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-neutral-700">
                <thead className="bg-neutral-50 text-neutral-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Image</th>
                    <th className="py-3 px-4">Name & SKU</th>
                    <th className="py-3 px-4">Category / Shape</th>
                    <th className="py-3 px-4">MRP / Sale Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Polarized</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredAdminProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-neutral-50">
                      <td className="py-3 px-4">
                        <div className="relative group w-12 h-10">
                          {brokenImageUrls[prod.images[0]] || !prod.images[0] ? (
                            <div
                              title="Photo file missing — click camera icon to re-upload"
                              className="w-12 h-10 flex flex-col items-center justify-center bg-red-50 border border-red-300 rounded-xs text-[8px] font-bold text-red-700 leading-tight"
                            >
                              <AlertTriangle className="w-3 h-3 mb-0.5" />
                              Missing
                            </div>
                          ) : (
                            <img
                              src={prod.images[0]}
                              alt={prod.name}
                              onError={() => markImageBroken(prod.images[0])}
                              className="w-12 h-10 object-contain object-center bg-white p-0.5 rounded-xs border border-neutral-200"
                            />
                          )}
                          {prod.images.length > 1 && (
                            <span className="absolute -bottom-1 -right-1 bg-neutral-900 text-white text-[9px] px-1 rounded-xs font-bold">
                              +{prod.images.length - 1}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-neutral-900">{prod.name}</div>
                        <div className="text-[10px] text-neutral-400 font-mono flex items-center gap-2 mt-0.5">
                          <span>SKU: {prod.sku}</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-700 font-sans font-bold">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                            {(Number(prod.rating) || 4.8).toFixed(1)} ({(Number(prod.reviewsCount) || 0).toLocaleString('en-IN')})
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{prod.category}</div>
                        <div className="text-[10px] text-neutral-400">
                          {prod.specifications?.frameShape || 'Standard'}
                          {prod.specifications?.lensWidthMm ? ` • ${prod.specifications.lensWidthMm}-${prod.specifications?.bridgeMm || 18}-${prod.specifications?.templeLengthMm || 140}mm` : ''}
                          {` • ${prod.specifications?.fit || 'Standard'} Fit`}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-neutral-900">₹{prod.salePrice.toLocaleString('en-IN')}</div>
                        <div className="text-[10px] text-neutral-400 line-through">₹{prod.price.toLocaleString('en-IN')}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-xs text-[10px] font-bold ${
                          prod.stock > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {prod.stock} units
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {prod.specifications.isPolarized ? (
                          <span className="text-emerald-700 font-bold">Yes (Polarized)</span>
                        ) : (
                          <span className="text-neutral-400">Standard</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setReviewsModalProduct(prod)}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-xs font-bold text-[11px] inline-flex items-center gap-1 transition-colors border border-amber-200 cursor-pointer"
                          title="Manage Reviews, Photos, Star Rating & Count"
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>Reviews</span>
                        </button>
                        <button
                          onClick={() => {
                            setPhotoUploadTargetProd(prod);
                            setIsQuickPhotoModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-neutral-100 hover:bg-red-50 text-neutral-700 hover:text-red-600 rounded-xs font-bold text-[11px] inline-flex items-center gap-1 transition-colors border border-neutral-200 cursor-pointer"
                          title="Upload Photo from System"
                        >
                          <Camera className="w-3.5 h-3.5 text-red-600" />
                          <span>Upload Photo</span>
                        </button>
                        <button
                          onClick={() => handleOpenEditProduct(prod)}
                          className="p-1.5 text-neutral-600 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-xs transition-colors cursor-pointer"
                          title="Edit Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(prod.id, prod.name)}
                          className="p-1.5 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-xs transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        )}

        {/* TAB 3: READ-OPTIMIZED FIRESTORE ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                  Cloud Firestore Orders ({filteredFsOrders.length} / {fsOrders.length} loaded)
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Real-time 50-order window via onSnapshot. Use Load More for older records.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleSyncPhoneIndex}
                  disabled={syncingPhoneIndex || fsOrders.length === 0}
                  className="bg-red-600 hover:bg-neutral-900 disabled:bg-neutral-400 text-white text-xs font-bold px-3.5 py-2 uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {syncingPhoneIndex ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Phone className="w-3.5 h-3.5" />}
                  <span>Sync Phone Tracking</span>
                </button>
                <button
                  onClick={handleExportCSV}
                  className="bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold px-3.5 py-2 uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {fsOrdersError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{fsOrdersError}</span>
              </div>
            )}

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-xs">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search txnid, name, phone, city..."
                  className="w-full text-xs pl-9 pr-3 py-2 border border-neutral-300 focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold flex-wrap">
                <span className="text-neutral-500">Payment:</span>
                {(['all', 'paid', 'pending', 'failed'] as const).map((ps) => (
                  <button
                    key={ps}
                    onClick={() => setFsOrderPayFilter(ps)}
                    className={`px-2.5 py-1 text-xs rounded-xs font-bold uppercase cursor-pointer ${
                      fsOrderPayFilter === ps
                        ? 'bg-neutral-900 text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {ps}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold flex-wrap">
                <span className="text-neutral-500">Status:</span>
                {['all', 'processing', 'lens_fitting', 'shipped', 'delivered', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs rounded-xs font-bold uppercase cursor-pointer ${
                      orderStatusFilter === st
                        ? 'bg-red-600 text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-neutral-700">
                <thead className="bg-neutral-50 text-neutral-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Transaction ID &amp; Date</th>
                    <th className="py-3 px-4">Customer Info</th>
                    <th className="py-3 px-4">Items &amp; Lens Type</th>
                    <th className="py-3 px-4">Optical Rx (OD / OS / PD)</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Delivery Date</th>
                    <th className="py-3 px-4">Fulfillment</th>
                    <th className="py-3 px-4 text-right">Process</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredFsOrders.map((ord) => {
                    const rxItems = (ord.items || []).filter((it) => it.rx !== null && it.rx !== undefined);
                    const hasPhoto = rxItems.some((it) => Boolean(it.rx?.rxPhoto || it.rx?.rxUrl));
                    const shipDraft = inlineShipDrafts[ord.docId];
                    const isRowUpdating = inlineUpdatingOrderId === ord.docId;
                    const deliveryDraft = inlineDeliveryDrafts[ord.docId];
                    const isDeliverySaving = inlineUpdatingDeliveryId === ord.docId;
                    const formattedDelivery = formatDisplayDeliveryDate(ord.estimatedDeliveryDate);

                    return (
                      <tr key={ord.docId} className="hover:bg-neutral-50 align-top">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-neutral-900">{ord.txnid}</div>
                          <div className="text-[10px] text-neutral-400 mt-0.5">
                            {formatFsTimestamp(ord.createdAt)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-neutral-900">{ord.custName}</div>
                          <div className="text-[11px] font-mono text-neutral-700">+91 {ord.custPhone}</div>
                          <div className="text-[10px] text-neutral-500">{ord.custEmail}</div>
                          <div className="text-[10px] text-neutral-500 mt-0.5 max-w-[200px] line-clamp-2">
                            {ord.address} ({ord.city})
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="max-w-xs space-y-1">
                            {(ord.items || []).map((it, idx) => (
                              <div key={idx} className="text-xs">
                                <span className="font-bold text-neutral-900">{it.qty}x</span> {it.name}
                                <span className="block text-[10px] text-neutral-500 font-medium">
                                  Lens: {it.lensType} • ₹{(it.price || 0).toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {rxItems.length > 0 ? (
                            <div className="space-y-1.5 min-w-[210px]">
                              {rxItems.map((it, idx) => (
                                <div key={idx} className="bg-indigo-50/70 border border-indigo-200 p-2 rounded-xs text-[10px] font-mono space-y-0.5">
                                  <div className="font-sans font-bold text-indigo-950 truncate">{it.lensType}</div>
                                  <div>
                                    <strong>OD:</strong> {it.rx?.od?.sph} / {it.rx?.od?.cyl} / {it.rx?.od?.axis}
                                  </div>
                                  <div>
                                    <strong>OS:</strong> {it.rx?.os?.sph} / {it.rx?.os?.cyl} / {it.rx?.os?.axis}
                                  </div>
                                  <div>
                                    <strong>PD:</strong> {it.rx?.pd || '63'}
                                  </div>
                                </div>
                              ))}
                              {hasPhoto && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRxInspector(ord)}
                                  className="w-full py-1.5 px-2.5 bg-neutral-950 hover:bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View Prescription</span>
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-neutral-400 italic">Non-Rx / Pending</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-bold text-neutral-900 whitespace-nowrap">
                          ₹{(ord.total || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-xs ${
                            ord.payStatus === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ord.payStatus === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ord.payStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 space-y-1.5 min-w-[195px]">
                          {deliveryDraft !== undefined ? (
                            <div className="bg-neutral-50 border border-neutral-200 p-2 rounded-xs space-y-1.5">
                              <input
                                type="date"
                                aria-label={`Delivery date for ${ord.txnid}`}
                                value={deliveryDraft}
                                onChange={(e) =>
                                  setInlineDeliveryDrafts((prev) => ({
                                    ...prev,
                                    [ord.docId]: e.target.value
                                  }))
                                }
                                className="w-full text-[11px] px-2 py-1 border border-neutral-300 bg-white font-medium text-neutral-900"
                              />
                              <div className="flex items-center gap-1">
                                {[3, 5, 7].map((daysOffset) => (
                                  <button
                                    key={daysOffset}
                                    type="button"
                                    onClick={() =>
                                      setInlineDeliveryDrafts((prev) => ({
                                        ...prev,
                                        [ord.docId]: addDaysToIso(undefined, daysOffset)
                                      }))
                                    }
                                    className="px-1.5 py-0.5 text-[10px] font-bold bg-white hover:bg-neutral-900 hover:text-white border border-neutral-300 rounded-xs cursor-pointer"
                                  >
                                    +{daysOffset}d
                                  </button>
                                ))}
                              </div>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  disabled={isDeliverySaving}
                                  onClick={() => handleSaveInlineDelivery(ord)}
                                  className="flex-1 bg-neutral-900 hover:bg-red-600 text-white text-[10px] font-bold py-1 px-2 uppercase rounded-xs cursor-pointer flex items-center justify-center gap-1"
                                >
                                  {isDeliverySaving && <Loader2 className="w-3 h-3 animate-spin" />}
                                  <span>{isDeliverySaving ? 'Saving...' : 'Save'}</span>
                                </button>
                                {ord.estimatedDeliveryDate && (
                                  <button
                                    type="button"
                                    disabled={isDeliverySaving}
                                    onClick={() => handleSaveInlineDelivery(ord, '')}
                                    className="px-2 py-1 text-[10px] border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xs cursor-pointer"
                                  >
                                    Clear
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInlineDeliveryDrafts((prev) => {
                                      const c = { ...prev };
                                      delete c[ord.docId];
                                      return c;
                                    })
                                  }
                                  className="px-2 py-1 text-[10px] border border-neutral-300 bg-white text-neutral-600 rounded-xs cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <Calendar className={`w-3.5 h-3.5 shrink-0 ${formattedDelivery ? 'text-red-600' : 'text-neutral-400'}`} />
                                <span className={`text-[11px] font-bold ${formattedDelivery ? 'text-neutral-900' : 'text-neutral-400'}`}>
                                  {formattedDelivery || 'Auto (+7 days)'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenInlineDelivery(ord)}
                                  className={`px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-xs border cursor-pointer transition-colors ${
                                    formattedDelivery
                                      ? 'bg-neutral-100 hover:bg-neutral-900 text-neutral-800 hover:text-white border-neutral-300'
                                      : 'bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border-red-200'
                                  }`}
                                >
                                  {formattedDelivery ? 'Change Date' : '+ Add Date'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigateTo('tracking', { query: ord.txnid })}
                                  title="Verify live on customer Order Tracking page"
                                  className="px-2 py-0.5 text-[10px] font-bold text-neutral-600 hover:text-neutral-950 bg-white border border-neutral-200 rounded-xs inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span>Track</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Order ${ord.txnid} status`}
                              value={shipDraft ? 'shipped' : ord.status}
                              disabled={isRowUpdating}
                              onChange={(e) =>
                                handleInlineOrderStatusChange(ord, e.target.value as FirestoreOrderStatus)
                              }
                              className={`text-[11px] font-extrabold uppercase px-2.5 py-1.5 border rounded-xs cursor-pointer disabled:opacity-50 ${
                                ord.status === 'delivered'
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                  : ord.status === 'cancelled'
                                  ? 'border-red-300 bg-red-50 text-red-900'
                                  : ord.status === 'shipped'
                                  ? 'border-blue-300 bg-blue-50 text-blue-900'
                                  : 'border-neutral-300 bg-white text-neutral-900'
                              }`}
                            >
                              <option value="processing">processing</option>
                              <option value="lens_fitting">lens_fitting</option>
                              <option value="shipped">shipped</option>
                              <option value="delivered">delivered</option>
                              <option value="cancelled">cancelled</option>
                            </select>
                            {isRowUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />}
                          </div>

                          {shipDraft && (
                            <div className="bg-neutral-50 border border-neutral-200 p-2 rounded-xs space-y-1.5 min-w-[200px]">
                              <input
                                type="text"
                                value={shipDraft.courier}
                                onChange={(e) =>
                                  setInlineShipDrafts((prev) => ({
                                    ...prev,
                                    [ord.docId]: { ...shipDraft, courier: e.target.value }
                                  }))
                                }
                                placeholder="Courier (e.g. BlueDart)"
                                className="w-full text-[11px] px-2 py-1 border border-neutral-300 bg-white"
                              />
                              <input
                                type="text"
                                value={shipDraft.tracking}
                                onChange={(e) =>
                                  setInlineShipDrafts((prev) => ({
                                    ...prev,
                                    [ord.docId]: { ...shipDraft, tracking: e.target.value }
                                  }))
                                }
                                placeholder="Tracking / AWB Number"
                                className="w-full text-[11px] px-2 py-1 border border-neutral-300 bg-white font-mono"
                              />
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={isRowUpdating}
                                  onClick={() => handleSaveInlineShipping(ord)}
                                  className="flex-1 bg-neutral-900 hover:bg-red-600 text-white text-[10px] font-bold py-1 px-2 uppercase rounded-xs cursor-pointer"
                                >
                                  {isRowUpdating ? 'Saving...' : 'Save Shipped'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInlineShipDrafts((prev) => {
                                      const c = { ...prev };
                                      delete c[ord.docId];
                                      return c;
                                    })
                                  }
                                  className="px-2 py-1 text-[10px] border border-neutral-300 bg-white text-neutral-600 rounded-xs cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                          {!shipDraft && (ord.courier || ord.tracking) && (
                            <div className="text-[10px] text-neutral-600 font-mono">
                              {ord.courier} {ord.tracking ? `• ${ord.tracking}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => handleOpenFsStatusModal(ord)}
                            className="bg-neutral-100 hover:bg-neutral-900 text-neutral-800 hover:text-white border border-neutral-300 px-2.5 py-1.5 text-[11px] font-bold rounded-xs transition-colors cursor-pointer"
                          >
                            Dispatch / Notes
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredFsOrders.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-neutral-400">
                        {fsOrdersLoading ? 'Loading Firestore orders...' : 'No orders matching your filters.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {fsOrdersHasMore && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMoreOrders}
                  disabled={fsOrdersLoadingMore}
                  className="bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-xs font-extrabold px-6 py-2.5 uppercase tracking-wider rounded-xs flex items-center gap-2 cursor-pointer"
                >
                  {fsOrdersLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Load More Orders (Next 50)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HOME EYE TESTS (ON-CLICK FETCH 50 MOST RECENT) */}
        {activeTab === 'eye-tests' && (
          <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                  Home Eye Test Bookings ({filteredEyeTests.length})
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Fetched on tab open to protect daily Firestore reads.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative w-60">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-neutral-400" />
                  <input
                    type="text"
                    value={eyeTestSearch}
                    onChange={(e) => setEyeTestSearch(e.target.value)}
                    placeholder="Search client, phone, city..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => loadEyeTestsTab(false)}
                  disabled={fsEyeTestsLoading || !firebaseUser}
                  className="bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-xs font-bold px-3.5 py-2 uppercase tracking-wider flex items-center gap-1.5 rounded-xs cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${fsEyeTestsLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-neutral-700">
                <thead className="bg-neutral-50 text-neutral-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Address &amp; City</th>
                    <th className="py-3 px-4">Preferred Date &amp; Slot</th>
                    <th className="py-3 px-4">Booked At</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredEyeTests.map((t) => (
                    <tr key={t.docId} className="hover:bg-neutral-50">
                      <td className="py-3 px-4 font-bold text-neutral-900">{t.name}</td>
                      <td className="py-3 px-4 font-mono">+91 {t.phone}</td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="text-neutral-800">{t.address}</div>
                        <div className="text-[10px] text-neutral-500 font-semibold">{t.city}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-neutral-900">{t.preferredDate}</div>
                        <div className="text-[11px] text-neutral-600">{t.preferredSlot}</div>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-neutral-500">
                        {formatFsTimestamp(t.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            handleUpdateEyeTestStatus(
                              t.docId,
                              e.target.value as 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
                            )
                          }
                          className="text-xs font-bold uppercase px-2.5 py-1.5 border border-neutral-300 bg-white rounded-xs cursor-pointer"
                        >
                          <option value="scheduled">scheduled</option>
                          <option value="confirmed">confirmed</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filteredEyeTests.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-neutral-400">
                        {fsEyeTestsLoading ? 'Loading Home Eye Tests...' : 'No Home Eye Test bookings found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {fsEyeTestsHasMore && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => loadEyeTestsTab(true)}
                  disabled={fsEyeTestsLoading}
                  className="bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-extrabold px-6 py-2.5 uppercase tracking-wider rounded-xs cursor-pointer"
                >
                  Load More Eye Tests (Next 50)
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
            <AdminCategoryManager
              categories={adminCategories.length > 0 ? adminCategories : categories}
              onRefresh={loadAdminData}
            />
          </div>
        )}

        {/* TAB: STORES */}
        {activeTab === 'stores' && (
          <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs">
            <AdminStoreManager
              stores={adminStores.length > 0 ? adminStores : stores}
              onRefresh={loadAdminData}
            />
          </div>
        )}

        {/* TAB 5: COUPONS */}
        {activeTab === 'coupons' && (
          <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                Discount Coupons & Promo Vouchers
              </h3>
              <button
                onClick={() => setIsCouponModalOpen(true)}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3.5 py-1.5 uppercase tracking-wider flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Coupon</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {adminCoupons.map((c) => (
                <div key={c.id} className="p-4 border border-neutral-200 rounded-xs space-y-2 bg-neutral-50">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-sm text-neutral-900">{c.code}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-xs ${
                      c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
                    }`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="text-xs text-neutral-600">
                    Discount: <strong className="text-neutral-900">{c.discountValue}{c.discountType === 'percentage' ? '%' : ' INR'} OFF</strong>
                  </div>
                  <div className="text-[11px] text-neutral-500">
                    Min Order: ₹{c.minOrderValue.toLocaleString('en-IN')} • Used {c.usageCount} times
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: DEDUPLICATED CUSTOMERS DIRECTORY (ON-CLICK FETCH 50 MOST RECENT) */}
        {activeTab === 'customers' && (
          <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-neutral-200">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                  Cloud Customers Directory ({filteredCustomers.length})
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Deduplicated by mobile phone. Fetched on tab click (max 50 per read).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative w-60">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-neutral-400" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search name, phone, email, city..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 border border-neutral-300 rounded-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => loadCustomersTab(false)}
                  disabled={fsCustomersLoading || !firebaseUser}
                  className="bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-xs font-bold px-3.5 py-2 uppercase tracking-wider flex items-center gap-1.5 rounded-xs cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${fsCustomersLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-neutral-700">
                <thead className="bg-neutral-50 text-neutral-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Client Name</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">City &amp; Address</th>
                    <th className="py-3 px-4">Latest Rx</th>
                    <th className="py-3 px-4">Total Orders</th>
                    <th className="py-3 px-4">Last Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredCustomers.map((cust) => (
                    <tr key={cust.docId} className="hover:bg-neutral-50">
                      <td className="py-3 px-4 font-bold text-neutral-900">{cust.name}</td>
                      <td className="py-3 px-4 font-mono">+91 {cust.phone}</td>
                      <td className="py-3 px-4">{cust.email || '—'}</td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold">{cust.city}</div>
                        <div className="text-[10px] text-neutral-500 truncate">{cust.address}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px]">
                        {cust.latestRx ? (
                          <div className="bg-indigo-50 border border-indigo-200 px-2 py-1 rounded-xs">
                            <div>OD: {cust.latestRx.od?.sph}/{cust.latestRx.od?.cyl}/{cust.latestRx.od?.axis}</div>
                            <div>OS: {cust.latestRx.os?.sph}/{cust.latestRx.os?.cyl}/{cust.latestRx.os?.axis} • PD {cust.latestRx.pd}</div>
                          </div>
                        ) : (
                          <span className="text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-bold text-neutral-900">{cust.totalOrders}</td>
                      <td className="py-3 px-4 text-[11px] text-neutral-500">{formatFsTimestamp(cust.lastOrderAt)}</td>
                    </tr>
                  ))}
                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-neutral-400">
                        {fsCustomersLoading ? 'Loading Customers...' : 'No customer profiles found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {fsCustomersHasMore && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => loadCustomersTab(true)}
                  disabled={fsCustomersLoading}
                  className="bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-extrabold px-6 py-2.5 uppercase tracking-wider rounded-xs cursor-pointer"
                >
                  Load More Customers (Next 50)
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 9: GOOGLE MERCHANT CENTER & GOOGLE SHOPPING FEED */}
        {activeTab === 'google-merchant' && (
          <GoogleMerchantDashboard products={adminProducts} adminToken={adminToken} />
        )}
      </div>

      {/* MODAL: ADD / EDIT PRODUCT */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-2xl w-full p-6 sm:p-8 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="font-black text-base uppercase text-neutral-900">
                {editingProductId ? 'Edit Eyewear Specifications' : 'Add New Handcrafted Frame'}
              </h3>
              <button onClick={() => setIsProductModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-500 hover:text-neutral-900" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Frame Name *</label>
                  <input
                    type="text"
                    required
                    value={productFormData.name}
                    onChange={(e) => setProductFormData({ ...productFormData, name: e.target.value })}
                    placeholder="e.g. Aviator Titanium Classic"
                    className="w-full p-2.5 border border-neutral-300 focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">SKU Number *</label>
                  <input
                    type="text"
                    required
                    value={productFormData.sku}
                    onChange={(e) => setProductFormData({ ...productFormData, sku: e.target.value })}
                    className="w-full p-2.5 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Category</label>
                  <select
                    value={productFormData.category}
                    onChange={(e) => setProductFormData({ ...productFormData, category: e.target.value })}
                    className="w-full p-2.5 border border-neutral-300 bg-white"
                  >
                    <option value="Sunglasses">Sunglasses</option>
                    <option value="Eyeglasses">Eyeglasses</option>
                    <option value="Attachments">Attachments</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Frame Shape</label>
                  <select
                    value={productFormData.frameShape}
                    onChange={(e) => setProductFormData({ ...productFormData, frameShape: e.target.value })}
                    className="w-full p-2.5 border border-neutral-300 bg-white"
                  >
                    <option value="Aviator">Aviator</option>
                    <option value="Wayfarer">Wayfarer</option>
                    <option value="Clubmaster">Clubmaster</option>
                    <option value="Round">Round</option>
                    <option value="Hexagonal">Hexagonal</option>
                    <option value="Square">Square</option>
                    <option value="Cat-Eye">Cat-Eye</option>
                    <option value="Rectangular">Rectangular</option>
                    <option value="Oval">Oval</option>
                    <option value="Geometric">Geometric</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Gender</label>
                  <select
                    value={productFormData.gender}
                    onChange={(e) => setProductFormData({ ...productFormData, gender: e.target.value })}
                    className="w-full p-2.5 border border-neutral-300 bg-white"
                  >
                    <option value="Unisex">Unisex</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Kids">Kids</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xs space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="font-bold text-neutral-800 uppercase tracking-wider text-[10px]">
                    Frame Dimensions &amp; Fit
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-500">
                    Preview: {productFormData.lensWidthMm || 52}-{productFormData.bridgeMm || 18}-{productFormData.templeLengthMm || 140} mm • Fit: {productFormData.fit || 'Standard'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Lens Width (mm)</label>
                    <input
                      type="number"
                      min={30}
                      max={80}
                      value={productFormData.lensWidthMm}
                      onChange={(e) => setProductFormData({ ...productFormData, lensWidthMm: Number(e.target.value) })}
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Bridge (mm)</label>
                    <input
                      type="number"
                      min={10}
                      max={30}
                      value={productFormData.bridgeMm}
                      onChange={(e) => setProductFormData({ ...productFormData, bridgeMm: Number(e.target.value) })}
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Temple (mm)</label>
                    <input
                      type="number"
                      min={100}
                      max={170}
                      value={productFormData.templeLengthMm}
                      onChange={(e) => setProductFormData({ ...productFormData, templeLengthMm: Number(e.target.value) })}
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Frame Fit</label>
                    <select
                      value={productFormData.fit || 'Standard'}
                      onChange={(e) => setProductFormData({ ...productFormData, fit: e.target.value })}
                      className="w-full p-2 border border-neutral-300 bg-white"
                    >
                      <option value="Small">Small</option>
                      <option value="Medium">Medium</option>
                      <option value="Standard">Standard</option>
                      <option value="Wide">Wide</option>
                      <option value="Extra Wide">Extra Wide</option>
                      <option value="Oversized">Oversized</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">MRP (INR)</label>
                  <input
                    type="number"
                    required
                    value={productFormData.price}
                    onChange={(e) => setProductFormData({ ...productFormData, price: Number(e.target.value) })}
                    className="w-full p-2.5 border border-neutral-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Sale Price (INR)</label>
                  <input
                    type="number"
                    required
                    value={productFormData.salePrice}
                    onChange={(e) => setProductFormData({ ...productFormData, salePrice: Number(e.target.value) })}
                    className="w-full p-2.5 border border-neutral-300 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Inventory Units</label>
                  <input
                    type="number"
                    required
                    value={productFormData.stock}
                    onChange={(e) => setProductFormData({ ...productFormData, stock: Number(e.target.value) })}
                    className="w-full p-2.5 border border-neutral-300"
                  />
                </div>
              </div>

              {/* Star Rating & Reviews Count Override */}
              <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-neutral-800 uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    Customer Star Rating &amp; Review Count
                  </span>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = adminProducts.find((p) => p.id === editingProductId || p.slug === editingProductId);
                        if (target) setReviewsModalProduct(target);
                      }}
                      className="text-[10px] font-bold bg-neutral-900 hover:bg-neutral-800 text-white px-2.5 py-1 rounded-xs cursor-pointer"
                    >
                      Manage Reviews &amp; Photos
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Star Rating (1.0 – 5.0)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.1}
                      value={productFormData.rating}
                      onChange={(e) => setProductFormData({ ...productFormData, rating: Number(e.target.value) })}
                      className="w-full p-2 border border-neutral-300 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Total Ratings / Reviews Count</label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={productFormData.reviewsCount}
                      onChange={(e) => setProductFormData({ ...productFormData, reviewsCount: Number(e.target.value) })}
                      className="w-full p-2 border border-neutral-300 bg-white font-bold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Description</label>
                <RichDescriptionEditor
                  value={productFormData.description}
                  onChange={(htmlVal) => setProductFormData((prev) => ({ ...prev, description: htmlVal }))}
                  resetSignal={`${isProductModalOpen}-${editingProductId || 'new'}`}
                />
              </div>

              {/* Complete Optical Specifications */}
              <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="font-bold text-neutral-800 uppercase tracking-wider text-[10px]">
                    Detailed Optical Specifications
                  </span>
                  <span className="text-[10px] font-medium text-neutral-500">
                    Connected live to the product page specs grid
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Frame Material</label>
                    <input
                      type="text"
                      list="sl-frame-materials"
                      value={productFormData.frameMaterial}
                      onChange={(e) => setProductFormData({ ...productFormData, frameMaterial: e.target.value })}
                      placeholder="e.g. Japanese Beta-Titanium"
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                    <datalist id="sl-frame-materials">
                      <option value="Handcrafted Italian Mazzucchelli Acetate" />
                      <option value="Japanese Beta-Titanium" />
                      <option value="Ultra-Light TR90" />
                      <option value="Stainless Steel Alloy" />
                      <option value="Acetate & Titanium Hybrid" />
                    </datalist>
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Lens Material</label>
                    <input
                      type="text"
                      list="sl-lens-materials"
                      value={productFormData.lensMaterial}
                      onChange={(e) => setProductFormData({ ...productFormData, lensMaterial: e.target.value })}
                      placeholder="e.g. Polarized TAC / Polycarbonate"
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                    <datalist id="sl-lens-materials">
                      <option value="Diamond Crystal Mineral Glass" />
                      <option value="Optical Grade Polycarbonate" />
                      <option value="CR-39 High-Clarity Resin" />
                      <option value="Polarized TAC Multi-Layer" />
                      <option value="Auto SpecPolar Photochromic" />
                    </datalist>
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">UV Protection</label>
                    <input
                      type="text"
                      list="sl-uv-options"
                      value={productFormData.uvProtection}
                      onChange={(e) => setProductFormData({ ...productFormData, uvProtection: e.target.value })}
                      placeholder="e.g. 100% UV400 Protection"
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                    <datalist id="sl-uv-options">
                      <option value="100% UV400 Protection" />
                      <option value="UV400 + Blue Light Filter" />
                      <option value="UV380 Protection" />
                      <option value="Standard Demo Lenses (Upgradeable to UV400)" />
                    </datalist>
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1 text-[11px]">Weight (grams)</label>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      step={1}
                      value={productFormData.weightGrams}
                      onChange={(e) => setProductFormData({ ...productFormData, weightGrams: Number(e.target.value) })}
                      className="w-full p-2 border border-neutral-300 bg-white"
                    />
                  </div>
                </div>

                {/* Polarised Optics Toggle */}
                <label
                  htmlFor="polCheck"
                  className="flex items-center gap-2 pt-2 border-t border-neutral-200 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    id="polCheck"
                    checked={productFormData.isPolarized}
                    onChange={(e) => setProductFormData({ ...productFormData, isPolarized: e.target.checked })}
                    className="w-4 h-4 accent-red-600"
                  />
                  <span className="font-bold text-neutral-800 text-xs">
                    Polarised Optics (SpecPolar Glare Cancellation)
                  </span>
                </label>
              </div>

              {/* Product Images Uploader & Interactive Gallery */}
              <div className="pt-3 border-t border-neutral-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="font-bold text-neutral-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-red-600" />
                      <span>Product Photos & Angles ({productFormData.images.length})</span>
                    </label>
                    <p className="text-[11px] text-neutral-500">
                      Upload high-resolution eyewear photos directly from your computer/system. The 1st photo is used as the store cover.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => formFileInputRef.current?.click()}
                      disabled={isUploadingPhoto}
                      className="bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-bold px-3 py-1.5 uppercase tracking-wider flex items-center gap-1.5 rounded-xs transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-red-500" />
                      <span>Browse From System</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className={`text-[11px] font-bold border px-2.5 py-1.5 rounded-xs transition-colors flex items-center gap-1 cursor-pointer ${
                        showUrlInput ? 'bg-red-50 text-red-700 border-red-300' : 'text-neutral-600 hover:text-neutral-900 border-neutral-300'
                      }`}
                      title="Add external image link / URL"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{showUrlInput ? 'Hide URL' : 'Add URL Link'}</span>
                    </button>
                  </div>
                </div>

                {/* Inline URL Input Bar for adding external or pasted image links */}
                {showUrlInput && (
                  <div className="bg-neutral-50 border border-neutral-200 rounded-xs p-3 space-y-2">
                    <label className="text-[11px] font-bold text-neutral-700 block">Paste Image Link or Web URL:</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/... or any image URL"
                        className="flex-1 bg-white border border-neutral-300 px-3 py-1.5 text-xs rounded-xs focus:border-red-600 outline-hidden font-mono"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddUrlSubmit();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleAddUrlSubmit}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-3 py-1.5 rounded-xs uppercase tracking-wider cursor-pointer"
                      >
                        Add Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowUrlInput(false)}
                        className="border border-neutral-300 hover:bg-neutral-100 text-neutral-600 text-xs px-2.5 py-1.5 rounded-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Hidden file input for Product Modal */}
                <input
                  ref={formFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFilesFromSystem(e.target.files);
                    }
                  }}
                  className="hidden"
                />

                {/* Drag & Drop Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOverForm(true);
                  }}
                  onDragLeave={() => setIsDragOverForm(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOverForm(false);
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      handleFilesFromSystem(e.dataTransfer.files);
                    }
                  }}
                  onClick={() => formFileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xs p-4 text-center cursor-pointer transition-colors ${
                    isDragOverForm
                      ? 'border-red-600 bg-red-50/60'
                      : 'border-neutral-300 hover:border-neutral-500 bg-neutral-50/60 hover:bg-neutral-50'
                  }`}
                >
                  {isUploadingPhoto ? (
                    <div className="flex flex-col items-center justify-center py-2 text-neutral-700">
                      <Loader2 className="w-6 h-6 animate-spin text-red-600 mb-1.5" />
                      <span className="font-bold text-xs text-neutral-900">{uploadProgressText || 'Uploading photos from your system...'}</span>
                      <span className="text-[10px] text-neutral-500 mt-0.5">Optimizing and preparing for database entry</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-2 text-neutral-600">
                      <UploadCloud className="w-7 h-7 text-red-600 mb-1" />
                      <span className="font-bold text-xs text-neutral-900">
                        Click to browse photos from your system or drag & drop files here
                      </span>
                      <span className="text-[10px] text-neutral-500 mt-0.5">
                        Supports PNG, JPG, JPEG, WEBP files. Multiple photos can be selected at once.
                      </span>
                    </div>
                  )}
                </div>

                {/* Uploaded Photos Thumbnails & Controls */}
                {productFormData.images.length === 0 ? (
                  <div className="border border-neutral-200 bg-neutral-50 rounded-xs p-4 text-center">
                    <p className="text-xs font-semibold text-neutral-700">No photos attached yet</p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">Click "Upload From Computer / Phone" above or paste an image URL below to attach product photos.</p>
                  </div>
                ) : (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                        Attached Product Images ({productFormData.images.length})
                      </span>
                      <span className="text-[10px] text-neutral-400">First image will be the main cover</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {productFormData.images.map((img, idx) => (
                        <div
                          key={idx}
                          className={`relative group bg-white border rounded-xs p-1 flex flex-col justify-between ${
                            idx === 0 ? 'border-red-600 ring-1 ring-red-600' : 'border-neutral-200 hover:border-neutral-400'
                          }`}
                        >
                          <div className="w-full h-20 bg-neutral-50 flex items-center justify-center overflow-hidden rounded-xs">
                            {brokenImageUrls[img] ? (
                              <div className="flex flex-col items-center justify-center text-red-700 text-[9px] font-bold p-1 text-center">
                                <AlertTriangle className="w-4 h-4 mb-0.5" />
                                File Missing
                              </div>
                            ) : (
                              <img
                                src={img}
                                alt={`Angle ${idx + 1}`}
                                onError={() => markImageBroken(img)}
                                className="w-full h-full object-contain object-center"
                              />
                            )}
                          </div>

                          <div className="mt-1.5 flex items-center justify-between text-[10px]">
                            {idx === 0 ? (
                              <span className="font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-xs flex items-center gap-0.5 text-[9px]">
                                <Star className="w-2.5 h-2.5 fill-red-600" />
                                Cover
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetPrimaryImage(idx)}
                                className="text-neutral-500 hover:text-neutral-900 text-[9px] underline font-medium cursor-pointer"
                              >
                                Set Cover
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer ml-auto"
                              title="Remove photo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          {img.startsWith('/uploads/') && (
                            <span className="absolute top-1 left-1 bg-neutral-900/80 text-white text-[7px] font-bold px-1 rounded-xs">
                              System
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border border-neutral-300 font-bold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-6 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                >
                  {isSavingProduct ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FIRESTORE ORDER STATUS PROCESSING */}
      {fsStatusTarget && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-md w-full p-6 space-y-4 shadow-2xl border border-neutral-200">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <div>
                <h3 className="font-black text-sm uppercase text-neutral-900">
                  Process Order {fsStatusTarget.txnid}
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Client: {fsStatusTarget.custName} • +91 {fsStatusTarget.custPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFsStatusTarget(null)}
                className="p-1 cursor-pointer text-neutral-500 hover:text-neutral-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFsOrderStatus} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Fulfillment Status
                </label>
                <select
                  value={fsNewStatus}
                  onChange={(e) => setFsNewStatus(e.target.value as FirestoreOrderStatus)}
                  className="w-full p-2.5 border border-neutral-300 font-bold text-neutral-900 bg-white uppercase"
                >
                  <option value="processing">processing</option>
                  <option value="lens_fitting">lens_fitting</option>
                  <option value="shipped">shipped</option>
                  <option value="delivered">delivered</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>

              {fsNewStatus === 'shipped' && (
                <>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">Courier Name *</label>
                    <input
                      type="text"
                      required
                      value={fsCourier}
                      onChange={(e) => setFsCourier(e.target.value)}
                      placeholder="e.g. BlueDart, Delhivery"
                      className="w-full p-2.5 border border-neutral-300"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">Tracking Number / AWB *</label>
                    <input
                      type="text"
                      required
                      value={fsTracking}
                      onChange={(e) => setFsTracking(e.target.value)}
                      placeholder="e.g. AWB-8829104"
                      className="w-full p-2.5 border border-neutral-300 font-mono"
                    />
                  </div>
                </>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-neutral-700">
                    Estimated Delivery Date (Google DB &amp; Live Tracking)
                  </label>
                  {fsEstimatedDelivery && (
                    <button
                      type="button"
                      onClick={() => setFsEstimatedDelivery('')}
                      className="text-[10px] font-bold uppercase text-red-600 hover:underline cursor-pointer"
                    >
                      Clear Date
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={toDateInputValue(fsEstimatedDelivery)}
                  onChange={(e) => setFsEstimatedDelivery(e.target.value)}
                  className="w-full p-2.5 border border-neutral-300 font-medium text-neutral-900 bg-white"
                />
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="text-[10px] text-neutral-500 font-semibold">Quick set:</span>
                  {[3, 5, 7, 10].map((daysOffset) => (
                    <button
                      key={daysOffset}
                      type="button"
                      onClick={() => setFsEstimatedDelivery(addDaysToIso(undefined, daysOffset))}
                      className="px-2 py-0.5 text-[10px] font-bold bg-neutral-100 hover:bg-neutral-900 hover:text-white border border-neutral-200 rounded-xs cursor-pointer"
                    >
                      +{daysOffset} days
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-neutral-500 mt-1.5">
                  Saves directly to Google Cloud Firestore and updates the customer&apos;s live tracking page in real time. Leave empty to use the automatic +7 day estimate.
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFsStatusTarget(null)}
                  className="px-4 py-2 border border-neutral-300 font-bold uppercase cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={fsUpdatingStatus}
                  className="px-6 py-2 bg-neutral-900 hover:bg-red-600 disabled:bg-neutral-400 text-white font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                >
                  {fsUpdatingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Update</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE COUPON */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="font-black text-sm uppercase text-neutral-900">Create Promo Voucher</h3>
              <button onClick={() => setIsCouponModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Coupon Code (Uppercase)</label>
                <input
                  type="text"
                  required
                  value={couponFormData.code}
                  onChange={(e) => setCouponFormData({ ...couponFormData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. FESTIVE20"
                  className="w-full p-2.5 border border-neutral-300 font-mono uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Discount Type</label>
                  <select
                    value={couponFormData.discountType}
                    onChange={(e) => setCouponFormData({ ...couponFormData, discountType: e.target.value })}
                    className="w-full p-2.5 border border-neutral-300 bg-white"
                  >
                    <option value="percentage">% Percentage</option>
                    <option value="flat">Flat INR</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Value</label>
                  <input
                    type="number"
                    required
                    value={couponFormData.discountValue}
                    onChange={(e) => setCouponFormData({ ...couponFormData, discountValue: Number(e.target.value) })}
                    className="w-full p-2.5 border border-neutral-300 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Minimum Order Value (INR)</label>
                <input
                  type="number"
                  value={couponFormData.minOrderValue}
                  onChange={(e) => setCouponFormData({ ...couponFormData, minOrderValue: Number(e.target.value) })}
                  className="w-full p-2.5 border border-neutral-300"
                />
              </div>

              <div className="pt-3 border-t border-neutral-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(false)}
                  className="px-3 py-2 border font-bold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 text-white font-bold uppercase"
                >
                  Publish Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DIRECT PHOTO UPLOAD FROM SYSTEM INTO DATABASE */}
      {isQuickPhotoModalOpen && photoUploadTargetProd && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-lg w-full p-6 space-y-4 shadow-2xl border border-neutral-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm uppercase text-neutral-900 tracking-wider">
                    Upload Photos From System
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Upload files from your computer and save directly to database
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsQuickPhotoModalOpen(false);
                  setPhotoUploadTargetProd(null);
                }}
                className="text-neutral-400 hover:text-neutral-900 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Product Selection */}
            <div className="bg-neutral-50 p-3 border border-neutral-200 rounded-xs flex items-center gap-3">
              <img
                src={photoUploadTargetProd.images[0]}
                alt={photoUploadTargetProd.name}
                className="w-14 h-12 object-contain object-center bg-white border border-neutral-200 rounded-xs p-0.5 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  Target Product in Database
                </label>
                <select
                  value={photoUploadTargetProd.id}
                  onChange={(e) => {
                    const found = adminProducts.find(p => p.id === e.target.value);
                    if (found) setPhotoUploadTargetProd(found);
                  }}
                  className="w-full text-xs font-bold text-neutral-900 bg-white border border-neutral-300 p-1.5 rounded-xs mt-0.5 focus:outline-none"
                >
                  {adminProducts.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — {p.images.length} photo(s)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Hidden native file input for Quick Modal */}
            <input
              ref={quickFileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0 && photoUploadTargetProd) {
                  handleFilesFromSystem(e.target.files, photoUploadTargetProd.id, setAsPrimaryOnQuickUpload);
                }
              }}
              className="hidden"
            />

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOverQuickModal(true);
              }}
              onDragLeave={() => setIsDragOverQuickModal(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOverQuickModal(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0 && photoUploadTargetProd) {
                  handleFilesFromSystem(e.dataTransfer.files, photoUploadTargetProd.id, setAsPrimaryOnQuickUpload);
                }
              }}
              onClick={() => quickFileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xs p-6 text-center cursor-pointer transition-all ${
                isDragOverQuickModal
                  ? 'border-red-600 bg-red-50'
                  : 'border-neutral-300 hover:border-neutral-900 bg-neutral-50/50 hover:bg-neutral-50'
              }`}
            >
              {isUploadingPhoto ? (
                <div className="flex flex-col items-center justify-center py-4">
                  <Loader2 className="w-8 h-8 animate-spin text-red-600 mb-2" />
                  <span className="font-bold text-xs text-neutral-900">
                    {uploadProgressText || 'Uploading photo from your system...'}
                  </span>
                  <span className="text-[11px] text-neutral-500 mt-1">
                    Writing to server storage and updating product record in database
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-2">
                  <UploadCloud className="w-10 h-10 text-red-600 mb-2 stroke-[1.5]" />
                  <span className="font-bold text-sm text-neutral-900">
                    Click to select photos from your computer
                  </span>
                  <span className="text-xs text-neutral-500 mt-0.5">
                    or drag & drop images directly into this area
                  </span>
                  <div className="mt-3 inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2 uppercase tracking-wider rounded-xs transition-colors shadow-xs">
                    <Camera className="w-4 h-4" />
                    <span>Browse From My Computer</span>
                  </div>
                </div>
              )}
            </div>

            {/* Set as Primary Checkbox */}
            <div className="flex items-center gap-2 text-xs bg-neutral-50 p-2.5 rounded-xs border border-neutral-200">
              <input
                id="setPrimaryQuickCheck"
                type="checkbox"
                checked={setAsPrimaryOnQuickUpload}
                onChange={(e) => setSetAsPrimaryOnQuickUpload(e.target.checked)}
                className="w-4 h-4 accent-red-600 cursor-pointer"
              />
              <label htmlFor="setPrimaryQuickCheck" className="text-neutral-700 font-medium cursor-pointer">
                Set newly uploaded photo as the <strong className="text-neutral-900">Cover (Primary) Photo</strong>
              </label>
            </div>

            {/* Current Product Photos Gallery with Database Synced Actions */}
            <div className="pt-2 border-t border-neutral-200">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs uppercase tracking-wider text-neutral-800">
                  Photos in Database ({photoUploadTargetProd.images.length})
                </span>
                <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  Synced with Specslook Database
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1 bg-neutral-50 rounded-xs border border-neutral-200">
                {photoUploadTargetProd.images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`relative bg-white border rounded-xs p-1 flex flex-col justify-between ${
                      idx === 0 ? 'border-red-600 ring-1 ring-red-600' : 'border-neutral-200'
                    }`}
                  >
                    <div className="w-full h-16 bg-white flex items-center justify-center overflow-hidden">
                      {brokenImageUrls[img] ? (
                        <div className="flex flex-col items-center justify-center text-red-700 text-[8px] font-bold text-center px-1">
                          <AlertTriangle className="w-3.5 h-3.5 mb-0.5" />
                          Missing
                        </div>
                      ) : (
                        <img
                          src={img}
                          alt="Product frame"
                          onError={() => markImageBroken(img)}
                          className="w-full h-full object-contain object-center"
                        />
                      )}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px]">
                      {idx === 0 ? (
                        <span className="font-bold text-red-600 text-[9px] flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-red-600" />
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetQuickModalPrimary(idx)}
                          className="text-neutral-600 hover:text-neutral-900 text-[9px] underline font-medium cursor-pointer"
                        >
                          Set Cover
                        </button>
                      )}

                      {photoUploadTargetProd.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteQuickModalImage(idx)}
                          className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer"
                          title="Remove from database"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {img.startsWith('/uploads/') && (
                      <span className="absolute top-1 left-1 bg-neutral-900/85 text-white text-[7px] font-bold px-1 rounded-xs">
                        System
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-200 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsQuickPhotoModalOpen(false);
                  setPhotoUploadTargetProd(null);
                }}
                className="px-6 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ZOOMABLE OPTICAL PRESCRIPTION INSPECTOR (LAB TEAM) */}
      {rxPreviewOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-3xl w-full p-6 space-y-5 shadow-2xl border border-neutral-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base uppercase tracking-tight text-neutral-900">
                    Lab Prescription Inspector — {rxPreviewOrder.txnid}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Customer: <strong className="text-neutral-900">{rxPreviewOrder.custName}</strong> • +91 {rxPreviewOrder.custPhone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRxPreviewOrder(null)}
                className="text-neutral-400 hover:text-neutral-900 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {(rxPreviewOrder.items || []).map((item, idx) => {
                if (!item.rx) return null;
                const photoSrc = item.rx.rxUrl || item.rx.rxPhoto;
                return (
                  <div key={idx} className="border border-neutral-200 rounded-xs p-4 bg-neutral-50 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-black text-neutral-900">{item.qty}x {item.name}</span>
                        <span className="block text-[11px] text-red-600 font-bold">{item.lensType}</span>
                      </div>
                      <span className="font-mono text-[11px] bg-white border border-neutral-200 px-2.5 py-1 rounded-xs">
                        PD: {item.rx.pd || '63'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      <div className="bg-white p-2.5 border border-neutral-200 rounded-xs">
                        <span className="text-[10px] font-sans font-bold text-neutral-400 uppercase block">Right Eye (OD)</span>
                        <strong className="text-neutral-900">
                          SPH {item.rx.od?.sph} | CYL {item.rx.od?.cyl} | AXIS {item.rx.od?.axis}
                          {item.rx.od?.add && item.rx.od.add !== 'None' ? ` | ADD ${item.rx.od.add}` : ''}
                        </strong>
                      </div>
                      <div className="bg-white p-2.5 border border-neutral-200 rounded-xs">
                        <span className="text-[10px] font-sans font-bold text-neutral-400 uppercase block">Left Eye (OS)</span>
                        <strong className="text-neutral-900">
                          SPH {item.rx.os?.sph} | CYL {item.rx.os?.cyl} | AXIS {item.rx.os?.axis}
                          {item.rx.os?.add && item.rx.os.add !== 'None' ? ` | ADD ${item.rx.os.add}` : ''}
                        </strong>
                      </div>
                    </div>

                    {photoSrc && (
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                            Prescription Photo ({Math.round(rxZoomLevel * 100)}%)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRxZoomLevel((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                              className="px-2.5 py-1 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-xs text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <ZoomOut className="w-3.5 h-3.5" />
                              <span>Zoom Out</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setRxZoomLevel(1)}
                              className="px-2.5 py-1 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-xs text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Reset</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setRxZoomLevel((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                              className="px-2.5 py-1 bg-neutral-900 text-white hover:bg-neutral-800 rounded-xs text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>Zoom In</span>
                            </button>
                          </div>
                        </div>

                        <div className="w-full max-h-[420px] overflow-auto bg-white border border-neutral-300 rounded-xs p-3 flex items-center justify-center">
                          <img
                            src={photoSrc}
                            alt={`Prescription slip for ${rxPreviewOrder.txnid}`}
                            style={{ transform: `scale(${rxZoomLevel})`, transformOrigin: 'center center' }}
                            className="max-w-full max-h-96 object-contain transition-transform duration-150"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-neutral-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold uppercase rounded-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Lab Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => setRxPreviewOrder(null)}
                className="px-5 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {unauthorizedDomainModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-lg w-full p-6 space-y-4 shadow-2xl border border-neutral-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <h3 className="font-black text-sm uppercase text-neutral-900">
                  Authorize specslook.com in Firebase
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUnauthorizedDomainModal(false)}
                className="p-1 cursor-pointer text-neutral-500 hover:text-neutral-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-neutral-600 space-y-3">
              <p className="leading-relaxed">
                When using Google Sign-In on a production custom domain, Firebase requires that domain to be added to the <strong>Authorized domains</strong> list in your project.
              </p>

              <div className="bg-neutral-50 p-3.5 border border-neutral-200 rounded-xs space-y-2">
                <div className="font-bold text-neutral-900 uppercase text-[11px]">
                  30-Second Setup in Firebase Console:
                </div>
                <ol className="list-decimal list-inside space-y-2 pl-1 text-neutral-700 leading-relaxed">
                  <li>
                    Click <strong className="text-neutral-900">Open Firebase Console</strong> below.
                  </li>
                  <li>
                    Navigate to <strong className="text-neutral-900">Authentication &gt; Settings &gt; Authorized domains</strong>.
                  </li>
                  <li>
                    Click <strong className="text-neutral-900">Add domain</strong> and enter:
                    <div className="mt-1 flex flex-wrap gap-1.5 font-mono font-bold text-neutral-900">
                      <span className="bg-neutral-200 px-2 py-0.5 rounded text-[11px]">specslook.com</span>
                      <span className="bg-neutral-200 px-2 py-0.5 rounded text-[11px]">www.specslook.com</span>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xs text-[11px] leading-relaxed">
                <strong>Admin Console Active:</strong> Your admin session is 100% active and working right now. You can manage orders, fulfill shipments, edit products, and download feeds immediately without any interruption.
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-end gap-2">
              <a
                href="https://console.firebase.google.com/project/aqueous-reflector-ngmzr/authentication/settings"
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-2.5 px-4 uppercase tracking-wider rounded-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Open Firebase Console</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setUnauthorizedDomainModal(false)}
                className="w-full sm:w-auto bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold py-2.5 px-4 uppercase tracking-wider rounded-xs cursor-pointer"
              >
                Close &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Reviews & Ratings Manager Modal */}
      {reviewsModalProduct && (
        <AdminProductReviewsModal
          product={reviewsModalProduct}
          allProducts={adminProducts}
          onClose={() => setReviewsModalProduct(null)}
          onProductUpdated={(updated) => {
            setReviewsModalProduct(updated);
            setAdminProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            if (editingProductId === updated.id) {
              setProductFormData((prev) => ({
                ...prev,
                rating: Number(updated.rating) || 4.8,
                reviewsCount: Math.max(0, Number(updated.reviewsCount) || 0)
              }));
            }
            refreshProducts();
          }}
          updateProduct={updateProduct}
          ensureAdminSession={ensureAdminSession}
          githubPat={githubPat}
          githubRepo={githubRepo}
          firebaseUser={firebaseUser}
          showToast={showToast}
        />
      )}
    </div>
  );
};
