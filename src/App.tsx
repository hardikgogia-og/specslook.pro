import React, { useEffect, Suspense, lazy, Component, type ErrorInfo, type ReactNode } from 'react';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { SnowfallOverlay } from './components/SnowfallOverlay.tsx';

function isChunkErrorMessage(msg: string): boolean {
  return (
    /Loading chunk [\w-]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /ChunkLoadError/i.test(msg)
  );
}

class AppErrorBoundary extends Component<
  { children: ReactNode; compact?: boolean },
  { hasError: boolean; message: string }
> {
  declare props: { children: ReactNode; compact?: boolean };
  state: { hasError: boolean; message: string } = { hasError: false, message: '' };

  constructor(props: { children: ReactNode; compact?: boolean }) {
    super(props);
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Specslook ErrorBoundary caught:', error, info);
    if (isChunkErrorMessage(error?.message || '') && typeof window !== 'undefined') {
      try {
        const key = 'specslook_chunk_reload_ts';
        const last = Number(sessionStorage.getItem(key) || '0');
        if (Date.now() - last > 30000) {
          sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  render() {
    if (this.state.hasError) {
      const containerClass = this.props.compact
        ? 'min-h-[60vh] bg-neutral-50 flex items-center justify-center p-6'
        : 'min-h-screen bg-neutral-50 flex items-center justify-center p-6';
      return (
        <div className={containerClass}>
          <div className="bg-white border border-neutral-200 rounded-xs p-6 max-w-md w-full text-center space-y-4 shadow-sm">
            <h2 className="text-lg font-black uppercase text-neutral-900">Something went wrong</h2>
            <p className="text-xs text-neutral-600">
              We hit a temporary hiccup while loading this page. Your shopping bag is safe.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-5 py-2.5 uppercase tracking-wider cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold px-5 py-2.5 uppercase tracking-wider cursor-pointer"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

class SectionErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  declare props: { children: ReactNode };
  state: { hasError: boolean } = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('Specslook non-critical widget caught:', error?.message || error);
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function safeScrollTop() {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo({ top: 0, behavior: 'auto' });
  } catch {
    try {
      window.scrollTo(0, 0);
    } catch {}
  }
}

// Eager view for instant homepage first paint
import { HomeView } from './views/HomeView.tsx';

// Code-split dynamic views for superfast page loads
const ShopView = lazy(() => import('./views/ShopView.tsx').then(m => ({ default: m.ShopView })));
const ProductDetailView = lazy(() => import('./views/ProductDetailView.tsx').then(m => ({ default: m.ProductDetailView })));
const CheckoutView = lazy(() => import('./views/CheckoutView.tsx').then(m => ({ default: m.CheckoutView })));
const OrderConfirmationView = lazy(() => import('./views/OrderConfirmationView.tsx').then(m => ({ default: m.OrderConfirmationView })));
const OrderTrackingView = lazy(() => import('./views/OrderTrackingView.tsx').then(m => ({ default: m.OrderTrackingView })));
const CustomerAccountView = lazy(() => import('./views/CustomerAccountView.tsx').then(m => ({ default: m.CustomerAccountView })));
const StoresView = lazy(() => import('./views/StoresView.tsx').then(m => ({ default: m.StoresView })));
const FranchiseView = lazy(() => import('./views/FranchiseView.tsx').then(m => ({ default: m.FranchiseView })));
const AboutView = lazy(() => import('./views/AboutView.tsx').then(m => ({ default: m.AboutView })));
const ContactView = lazy(() => import('./views/ContactView.tsx').then(m => ({ default: m.ContactView })));
const BlogView = lazy(() => import('./views/BlogView.tsx').then(m => ({ default: m.BlogView })));
const AdminView = lazy(() => import('./views/AdminView.tsx').then(m => ({ default: m.AdminView })));
const HomeEyeTestView = lazy(() => import('./views/HomeEyeTestView.tsx').then(m => ({ default: m.HomeEyeTestView })));
const LensGuideView = lazy(() => import('./views/LensGuideView.tsx').then(m => ({ default: m.LensGuideView })));
const TermsView = lazy(() => import('./views/TermsView.tsx').then(m => ({ default: m.TermsView })));
const PrivacyPolicyView = lazy(() => import('./views/PrivacyPolicyView.tsx').then(m => ({ default: m.PrivacyPolicyView })));
const ReturnPolicyView = lazy(() => import('./views/ReturnPolicyView.tsx').then(m => ({ default: m.ReturnPolicyView })));
const NotFoundView = lazy(() => import('./views/NotFoundView.tsx').then(m => ({ default: m.NotFoundView })));

// Non-critical floating customer widgets lazy loaded in background
const WhatsAppWidget = lazy(() => import('./components/WhatsAppWidget.tsx').then(m => ({ default: m.WhatsAppWidget })));
const RecentPurchasePopup = lazy(() => import('./components/RecentPurchasePopup.tsx').then(m => ({ default: m.RecentPurchasePopup })));

import { updateSEO } from './utils/seo.ts';
import { LENS_GUIDE_META, buildLensGuideSchemas } from './data/lensGuideFaqs.ts';

const ViewLoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center p-12">
    <div className="fixed top-0 inset-x-0 h-0.5 bg-neutral-100 z-50 overflow-hidden">
      <div className="h-full bg-red-600 animate-pulse w-full" />
    </div>
    <div className="w-8 h-8 border-2 border-neutral-200 border-t-red-600 rounded-full animate-spin mb-3" />
    <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Loading...</span>
  </div>
);

const AppContent: React.FC = () => {
  const { currentView, viewParams, toasts } = useStore();
  const latestToast = toasts && toasts.length > 0 ? toasts[toasts.length - 1] : null;

  // Scroll to top on view or category param change (safe for older mobile WebViews)
  useEffect(() => {
    safeScrollTop();
  }, [currentView, viewParams]);

  // Prefetch frequent customer views on idle to make route transitions instant (swallow network errors)
  useEffect(() => {
    const prefetchRoutes = () => {
      import('./views/ShopView.tsx').catch(() => {});
      import('./views/ProductDetailView.tsx').catch(() => {});
      import('./views/StoresView.tsx').catch(() => {});
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as any).requestIdleCallback(prefetchRoutes, { timeout: 2500 });
    } else {
      const timer = setTimeout(prefetchRoutes, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Dynamic SEO metadata updates across pages
  useEffect(() => {
    if (currentView === 'product') {
      // Handled with fine-grained product details inside ProductDetailView
      return;
    }

    if (currentView === 'home') {
      updateSEO({
        title: 'Specslook | Premium Eyewear, Prescription Glasses & Sunglasses',
        description: 'Official Specslook online store. Handcrafted luxury eyeglasses, titanium spectacles, designer sunglasses, polarized shades, and computerized home eye testing across India.',
        canonicalPath: '/',
        breadcrumbs: [{ name: 'Home', url: '/' }]
      });
    } else if (currentView === 'about') {
      updateSEO({
        title: 'About Specslook | Heritage Since 1995, Est. 1998, Patents & Vision',
        description: 'Explore Specslook’s journey from spectacles manufacturing in 1995 under Shivam Gogia to Specslook’s establishment in 1998, leadership by Honey Gogia, 3 registered patents, 13 patent applications, Honey Comb Lenses, Auto SpecPolar Technology, and accessible vision care.',
        canonicalPath: '/about/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'About Us', url: '/about/' }
        ]
      });
    } else if (currentView === 'stores') {
      updateSEO({
        title: 'Specslook Flagship Stores & Optical Ateliers | Delhi NCR',
        description: 'Locate Specslook flagship boutiques in Gurugram, Delhi NCR with master optometrists, Zeiss lens fittings, and personal styling.',
        canonicalPath: '/store/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Stores', url: '/store/' }
        ]
      });
    } else if (currentView === 'franchise') {
      updateSEO({
        title: 'Specslook Franchise Opportunities | Mini Store FOFO & Flagship Models',
        description: 'Partner with Specslook optical chain. Explore Mini Store FOFO (₹7-10L) and Flagship (₹20L) models with 24-month buyback guarantee and fast ROI.',
        canonicalPath: '/franchise/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Franchise', url: '/franchise/' }
        ]
      });
    } else if (currentView === 'home-eyetest') {
      updateSEO({
        title: 'Specslook Home Eye Test | Certified Optometrist at Doorstep',
        description: 'Book a professional 14-point computerized eye examination at your home or office with 100+ designer frames to try on.',
        canonicalPath: '/home/home-eyetest/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Home Eye Test', url: '/home/home-eyetest/' }
        ]
      });
    } else if (currentView === 'contact') {
      updateSEO({
        title: 'Contact Specslook | Concierge Care & Optical Support',
        description: 'Get in touch with Specslook eyewear concierge team for prescription guidance, orders, appointments, and warranty assistance.',
        canonicalPath: '/contact-us/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Contact Us', url: '/contact-us/' }
        ]
      });
    } else if (currentView === 'shop') {
      const isWomenEyewear = viewParams.category === 'Eyeglasses' && viewParams.gender === 'Women';
      const isMenEyewear = viewParams.category === 'Eyeglasses' && viewParams.gender === 'Men';
      const isSunglasses = viewParams.category === 'Sunglasses';
      const isEyeglasses = viewParams.category === 'Eyeglasses' && !viewParams.gender;
      const isAttachments = viewParams.category === 'Attachments';

      if (isWomenEyewear) {
        updateSEO({
          title: "Women's Eyewear & Designer Frames | Specslook",
          description: "Shop exquisite women's eyeglasses, cat-eye frames, round spectacles, and titanium opticals with prescription lenses.",
          canonicalPath: '/product-category/eyewear/womeneyewear/',
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Eyewear', url: '/product-category/eyeglasses/' },
            { name: 'Women Eyewear', url: '/product-category/eyewear/womeneyewear/' }
          ]
        });
      } else if (isMenEyewear) {
        updateSEO({
          title: "Men's Eyewear & Executive Optical Frames | Specslook",
          description: "Shop handcrafted men's spectacles, titanium browlines, and classic rectangular optical frames.",
          canonicalPath: '/product-category/eyewear/meneyewear/',
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Eyewear', url: '/product-category/eyeglasses/' },
            { name: 'Men Eyewear', url: '/product-category/eyewear/meneyewear/' }
          ]
        });
      } else if (isSunglasses) {
        updateSEO({
          title: 'Designer Sunglasses & Polarized Shades | Specslook',
          description: 'Shop luxury aviator sunglasses, wayfarers, and hexagonal polarized shades with 100% UV400 protection.',
          canonicalPath: '/product-category/sunglasses/',
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Sunglasses', url: '/product-category/sunglasses/' }
          ]
        });
      } else if (isEyeglasses) {
        updateSEO({
          title: 'Designer Eyeglasses & Optical Frames | Specslook',
          description: 'Browse handcrafted optical frames, blue-light blocking glasses, and prescription spectacles.',
          canonicalPath: '/product-category/eyeglasses/',
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Eyeglasses', url: '/product-category/eyeglasses/' }
          ]
        });
      } else if (isAttachments) {
        updateSEO({
          title: 'Magnetic Clip-On Glasses – One Specs. Different Looks | Specslook',
          description: 'One Specs. Different Looks. Explore magnetic clip-on glasses that switch effortlessly between optical frames and sunglasses.',
          canonicalPath: '/product-category/attachments/',
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Magnetic Clip-On Glasses', url: '/product-category/attachments/' }
          ]
        });
      } else {
        updateSEO({
          title: 'Eyewear Collection & Designer Frames | Specslook',
          description: 'Explore Specslook complete collection of luxury spectacles, designer sunglasses, and clip-on attachments.',
          canonicalPath: '/shop/',
          breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Shop', url: '/shop/' }
          ]
        });
      }
    } else if (currentView === 'lens-guide') {
      updateSEO({
        title: LENS_GUIDE_META.title,
        description: LENS_GUIDE_META.description,
        canonicalPath: LENS_GUIDE_META.canonicalUrl,
        ogType: 'article',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Lens Guide', url: '/lens-guide/' }
        ],
        customSchemas: buildLensGuideSchemas()
      });
    } else if (currentView === 'blog') {
      updateSEO({
        title: 'Eyewear Journal & Style Guides | Specslook',
        description: 'Read optical guides, eyewear styling advice, sunglasses history, and lens technology insights by Specslook specialists.',
        canonicalPath: '/blog/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Journal', url: '/blog/' }
        ]
      });
    } else if (currentView === 'checkout') {
      updateSEO({
        title: 'Secure Checkout | Specslook',
        description: 'Complete your luxury eyewear order securely with free insured shipping across India.',
        canonicalPath: '/checkout/',
        noIndex: true
      });
    } else if (currentView === 'confirmation') {
      updateSEO({
        title: 'Order Confirmed | Specslook',
        description: 'Thank you for your order with Specslook. Your handcrafted eyewear order has been secured.',
        canonicalPath: '/order-confirmation/',
        noIndex: true
      });
    } else if (currentView === 'account') {
      updateSEO({
        title: 'My Account & Orders | Specslook',
        description: 'Access your Specslook account, track orders, view saved prescriptions, and manage personal preferences.',
        canonicalPath: '/account/',
        noIndex: true
      });
    } else if (currentView === 'tracking') {
      updateSEO({
        title: 'Track Your Shipment | Specslook',
        description: 'Live order tracking and dispatch status for your Specslook handcrafted glasses.',
        canonicalPath: '/tracking/'
      });
    } else if (currentView === 'terms') {
      updateSEO({
        title: 'Terms & Conditions | Specslook',
        description: 'Read the official Terms and Conditions governing eyewear purchases, custom prescription lenses, Home Eye Test appointments, and warranties at Specslook.',
        canonicalPath: '/terms-and-conditions/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Terms and Conditions', url: '/terms-and-conditions/' }
        ]
      });
    } else if (currentView === 'privacy') {
      updateSEO({
        title: 'Privacy Policy & Data Protection Charter | Specslook',
        description: 'Discover how Specslook protects your personal information, optical prescriptions, and transaction data under Indian data protection regulations.',
        canonicalPath: '/privacy-policy/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Privacy Policy', url: '/privacy-policy/' }
        ]
      });
    } else if (currentView === 'return-policy') {
      updateSEO({
        title: 'Return, Exchange & Warranty Policy | Specslook',
        description: 'Official Specslook Return, Exchange, Cancellation, Store Credit & Limited Manufacturing Warranty Policy governing all eyewear orders in India.',
        canonicalPath: '/return-exchange-warranty/',
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: 'Return, Exchange & Warranty', url: '/return-exchange-warranty/' }
        ]
      });
    } else if (currentView === 'admin') {
      updateSEO({
        title: 'Specslook Management Suite',
        description: 'Specslook administrator and catalog control suite.',
        canonicalPath: '/admin',
        noIndex: true
      });
    } else if (currentView === 'not-found') {
      updateSEO({
        title: 'Page Not Found (404) | Specslook Official Store',
        description: 'The requested page was not found on Specslook. Explore our handcrafted eyeglasses, polarized sunglasses, and doorstep home eye tests.',
        canonicalPath: '/404.html',
        noIndex: true
      });
    }
  }, [currentView, viewParams]);

  const renderCurrentView = () => {
    switch (currentView) {
      case 'home':
        return <HomeView />;
      case 'shop':
        return <ShopView />;
      case 'product':
      case 'product-detail':
        return <ProductDetailView />;
      case 'cart':
      case 'checkout':
        return <CheckoutView />;
      case 'confirmation':
        return <OrderConfirmationView />;
      case 'tracking':
        return <OrderTrackingView />;
      case 'account':
        return <CustomerAccountView />;
      case 'stores':
        return <StoresView />;
      case 'franchise':
        return <FranchiseView />;
      case 'home-eyetest':
        return <HomeEyeTestView />;
      case 'lens-guide':
        return <LensGuideView />;
      case 'about':
        return <AboutView />;
      case 'contact':
        return <ContactView />;
      case 'blog':
      case 'blog-post':
        return <BlogView />;
      case 'terms':
        return <TermsView />;
      case 'privacy':
        return <PrivacyPolicyView />;
      case 'return-policy':
        return <ReturnPolicyView />;
      case 'admin':
        return <AdminView />;
      case 'not-found':
        return <NotFoundView />;
      default:
        return <NotFoundView />;
    }
  };

  const isAdmin = currentView === 'admin';
  const isProductPage = currentView === 'product' || currentView === 'product-detail';

  return (
    <div className="min-h-screen flex flex-col bg-white selection:bg-[#8B1E24] selection:text-white">
      {/* Subtle Luxury Christmas Snowfall Overlay */}
      {!isAdmin && (
        <SectionErrorBoundary>
          <SnowfallOverlay />
        </SectionErrorBoundary>
      )}

      {/* Toast Notification Banner */}
      {latestToast && (
        <div className={`fixed right-6 z-50 bg-neutral-900 text-white text-xs font-semibold px-4 py-3 rounded-xs shadow-2xl border border-neutral-700 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200 ${isProductPage ? 'bottom-24' : 'bottom-6'}`}>
          <div className={`w-2 h-2 rounded-full animate-pulse ${latestToast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`} />
          <span>{latestToast.message}</span>
        </div>
      )}

      {/* Slide-out Cart Drawer */}
      <SectionErrorBoundary>
        <CartDrawer />
      </SectionErrorBoundary>

      {/* Customer Navigation Bar (Hidden in Admin for dedicated focus) */}
      {!isAdmin && <Navbar />}

      {/* Dynamic View Body wrapped in route-keyed ErrorBoundary + Suspense */}
      <main className="flex-1">
        <React.Fragment key={`${currentView}:${viewParams?.slug || viewParams?.id || ''}`}>
          <AppErrorBoundary compact>
            <Suspense fallback={<ViewLoadingFallback />}>
              {renderCurrentView()}
            </Suspense>
          </AppErrorBoundary>
        </React.Fragment>
      </main>

      {/* Customer Footer (Hidden in Admin) */}
      {!isAdmin && <Footer />}

      {/* Floating WhatsApp Orders Widget (+91 83688 53448) - Hidden on product pages to keep glass selection clean */}
      {!isAdmin && !isProductPage && (
        <SectionErrorBoundary>
          <Suspense fallback={null}>
            <WhatsAppWidget phoneNumber="918368853448" />
          </Suspense>
        </SectionErrorBoundary>
      )}

      {/* Premium Recent Purchase Notification Popup */}
      {!isAdmin && (
        <SectionErrorBoundary>
          <Suspense fallback={null}>
            <RecentPurchasePopup />
          </Suspense>
        </SectionErrorBoundary>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <AppContent />
      </StoreProvider>
    </AppErrorBoundary>
  );
}
