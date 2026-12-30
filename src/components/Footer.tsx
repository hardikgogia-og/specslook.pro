import React, { useState } from 'react';
import { ShieldCheck, Truck, RotateCcw, Award, Mail, Phone, MapPin, Instagram, Linkedin, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { SpecslookLogo } from './SpecslookLogo.tsx';
import { useStore } from '../context/StoreContext.tsx';

export const Footer: React.FC = () => {
  const { navigateTo } = useStore();
  const [priveEmail, setPriveEmail] = useState('');
  const [priveStatus, setPriveStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [priveMessage, setPriveMessage] = useState('');

  const handlePriveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = priveEmail.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setPriveStatus('error');
      setPriveMessage('Please enter a valid email address.');
      return;
    }

    setPriveStatus('submitting');
    setPriveMessage('');
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'prive_signup', email: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not complete signup. Please try again.');
      }
      setPriveStatus('success');
      setPriveMessage(
        data.customerEmailSent
          ? 'Welcome to Specslook Privé! Check your inbox for your exclusive ₹500 welcome code.'
          : 'Welcome to Specslook Privé! Your membership is confirmed — watch your inbox for exclusive offers.'
      );
      setPriveEmail('');
    } catch (err: any) {
      setPriveStatus('error');
      setPriveMessage(err?.message || 'Unable to join right now. Please try again.');
    }
  };

  return (
    <footer className="bg-[#071812] text-neutral-300 pt-16 pb-12 border-t-2 border-[#B45309]/70 relative overflow-hidden">
      {/* Subtle festive top shimmer hairline */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-[#7F1D1D] via-[#F5D08A] to-[#7F1D1D]" />
      {/* Brand Trust Feature Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 border-b border-emerald-950/80">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#0C2A20] border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider">Complimentary Shipping</h4>
              <p className="text-xs text-neutral-400 mt-1">Complimentary insured delivery on every order above ₹999 across India.</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-red-500 shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider">Easy Returns</h4>
              <p className="text-xs text-neutral-400 mt-1">Simple return requests subject to inspection &amp; team approval.</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-red-500 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider">100% UV400 Protection</h4>
              <p className="text-xs text-neutral-400 mt-1">Optical lab certified mineral crystal & polarized optics.</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-red-500 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider">Up to 1-Year Warranty</h4>
              <p className="text-xs text-neutral-400 mt-1">Covers manufacturing defects only (varies by product; no physical damage).</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">
          {/* Col 1: Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div onClick={() => navigateTo('home')} className="cursor-pointer inline-block">
              <SpecslookLogo variant="white" size="lg" />
            </div>
            <p className="text-xs leading-relaxed text-neutral-400 max-w-sm">
              Specslook is India's premier destination for luxury eyewear. Designed with iconic Italian craftsmanship, aerospace-grade Beta-Titanium and precision optical lenses that define individual distinction.
            </p>
            <div className="pt-2 flex items-center gap-4 text-neutral-400">
              <span className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">Join The Society:</span>
              <a
                href="https://instagram.com/specslookeyewear"
                target="_blank"
                rel="noreferrer"
                aria-label="Specslook on Instagram"
                className="hover:text-red-500 transition-colors flex items-center gap-1 text-xs"
              >
                <Instagram className="w-4 h-4" />
                <span className="text-[11px] font-medium">@specslookeyewear</span>
              </a>
              <a
                href="https://www.linkedin.com/company/specslook"
                target="_blank"
                rel="noreferrer"
                aria-label="Specslook on LinkedIn"
                className="hover:text-red-500 transition-colors flex items-center gap-1 text-xs"
              >
                <Linkedin className="w-4 h-4" />
                <span className="text-[11px] font-medium">LinkedIn</span>
              </a>
            </div>
          </div>

          {/* Col 2: The Icons */}
          <div>
            <h5 className="text-white font-bold text-xs tracking-widest uppercase mb-4">The Icons</h5>
            <ul className="space-y-2.5 text-xs text-neutral-400 font-medium">
              <li>
                <a
                  href="/shop?shape=Aviator"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { shape: 'Aviator' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Aviator Classic
                </a>
              </li>
              <li>
                <a
                  href="/shop?shape=Wayfarer"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { shape: 'Wayfarer' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Original Wayfarer
                </a>
              </li>
              <li>
                <a
                  href="/shop?shape=Clubmaster"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { shape: 'Clubmaster' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Clubmaster Browline
                </a>
              </li>
              <li>
                <a
                  href="/shop?shape=Round"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { shape: 'Round' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Round Metal Legend
                </a>
              </li>
              <li>
                <a
                  href="/shop?shape=Hexagonal"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { shape: 'Hexagonal' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Hexagonal Flat Lenses
                </a>
              </li>
              <li>
                <a
                  href="/product-category/polarized/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { polarized: true });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  SpecPolar Polarized
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Experience & Client Care */}
          <div>
            <h5 className="text-white font-bold text-xs tracking-widest uppercase mb-4">Client Care</h5>
            <ul className="space-y-2.5 text-xs text-neutral-400 font-medium">
              <li>
                <a
                  href="/home/home-eyetest/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('home-eyetest');
                    }
                  }}
                  className="hover:text-white transition-colors flex items-center gap-1.5 text-emerald-400"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  Home Eye Test (Doorstep)
                </a>
              </li>
              <li>
                <a
                  href="/product-category/eyeglasses/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { category: 'Eyeglasses' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Eyeglasses Collection
                </a>
              </li>
              <li>
                <a
                  href="/product-category/sunglasses/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { category: 'Sunglasses' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Shades &amp; Sunglasses
                </a>
              </li>
              <li>
                <a
                  href="/product-category/eyewear/womeneyewear/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('shop', { category: 'Eyeglasses', gender: 'Women' });
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Women's Eyewear Collection
                </a>
              </li>
              <li>
                <a
                  href="/tracking/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('tracking');
                    }
                  }}
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  Track Your Shipment
                </a>
              </li>
              <li>
                <a
                  href="/store/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('stores');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Our Flagship Stores
                </a>
              </li>
              <li>
                <a
                  href="/franchise/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('franchise');
                    }
                  }}
                  className="hover:text-white transition-colors flex items-center gap-1.5 text-amber-400 font-semibold"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  Franchise Partnerships (24M Buyback)
                </a>
              </li>
              <li>
                <a
                  href="/about/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('about');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Our Optical Lab &amp; Story
                </a>
              </li>
              <li>
                <a
                  href="/contact-us/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('contact');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Customer Concierge (Contact Us)
                </a>
              </li>
              <li>
                <a
                  href="/terms-and-conditions/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('terms');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a
                  href="/privacy-policy/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('privacy');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/return-exchange-warranty/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('return-policy');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Return, Exchange &amp; Warranty
                </a>
              </li>
              <li>
                <a
                  href="/blog/"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      navigateTo('blog');
                    }
                  }}
                  className="hover:text-white transition-colors block"
                >
                  Style Journal &amp; Guides
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          <div>
            <h5 className="text-white font-bold text-xs tracking-widest uppercase mb-4">VIP Newsletter</h5>
            <p className="text-xs text-neutral-400 mb-3">
              Subscribe to receive exclusive access to private vault drops and an invitation-only welcome privilege sent straight to your inbox.
            </p>
            <form onSubmit={handlePriveSubmit} className="space-y-2">
              <input
                type="email"
                required
                value={priveEmail}
                onChange={(e) => {
                  setPriveEmail(e.target.value);
                  if (priveStatus !== 'idle') {
                    setPriveStatus('idle');
                    setPriveMessage('');
                  }
                }}
                disabled={priveStatus === 'submitting'}
                placeholder="Your email address"
                className="w-full bg-[#0C241B] border border-emerald-900 text-xs px-3 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-400 font-medium disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={priveStatus === 'submitting'}
                className="w-full bg-[#8B1E24] hover:bg-[#73181D] disabled:bg-neutral-700 text-white text-xs font-bold py-2 tracking-wider uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-amber-400/25"
              >
                {priveStatus === 'submitting' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Joining...</span>
                  </>
                ) : (
                  'Join Privé'
                )}
              </button>
              {priveStatus === 'success' && (
                <p className="text-[11px] text-emerald-400 flex items-start gap-1.5 pt-1 leading-snug">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{priveMessage}</span>
                </p>
              )}
              {priveStatus === 'error' && (
                <p className="text-[11px] text-red-400 flex items-start gap-1.5 pt-1 leading-snug">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{priveMessage}</span>
                </p>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Bar & Payment Gateways */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>&copy; {new Date().getFullYear()} Specslook. All rights reserved.</span>
          <span className="hidden sm:inline text-neutral-800">&bull;</span>
          <a
            href="/terms-and-conditions/"
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                navigateTo('terms');
              }
            }}
            className="hover:text-neutral-300 transition-colors underline sm:no-underline"
          >
            Terms &amp; Conditions
          </a>
          <span className="text-neutral-800">&bull;</span>
          <a
            href="/privacy-policy/"
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                navigateTo('privacy');
              }
            }}
            className="hover:text-neutral-300 transition-colors underline sm:no-underline"
          >
            Privacy Policy
          </a>
          <span className="text-neutral-800">&bull;</span>
          <a
            href="/return-exchange-warranty/"
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                navigateTo('return-policy');
              }
            }}
            className="hover:text-neutral-300 transition-colors underline sm:no-underline"
          >
            Return, Exchange &amp; Warranty
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] text-neutral-400">
          <span className="bg-emerald-950/80 text-emerald-400 px-2.5 py-1 rounded-xs border border-emerald-800 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            256-Bit SSL Encrypted Checkout
          </span>
          <span className="bg-neutral-900 px-2 py-1 rounded-xs border border-neutral-800 font-semibold text-neutral-300">
            100% Genuine Eyewear
          </span>
          <span className="bg-neutral-900 px-2 py-1 rounded-xs border border-neutral-800 font-semibold text-neutral-300">
            Easy Returns
          </span>
        </div>
      </div>
    </footer>
  );
};
