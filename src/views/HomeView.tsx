import React, { useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Award,
  Sparkles,
  Eye,
  ChevronRight,
  Star,
  Compass,
  CheckCircle,
  Snowflake,
  Copy,
  Check,
  Gift,
  Truck,
  MapPin
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { HeroBannerSlider } from '../components/HeroBannerSlider.tsx';
import { ProductSlider } from '../components/ProductSlider.tsx';
import { StoreLocatorForm } from '../components/StoreLocatorForm.tsx';
import { YouTubeFacade } from '../components/YouTubeFacade.tsx';
import { FactoryDirectSection } from '../components/FactoryDirectSection.tsx';

// AI-Generated Category Backgrounds (Matching Characters Looking Left - High-performance WebP)
import eyeglassManImg from '../assets/images/man_glasses_1789719136120.webp';
import eyeglassWomanImg from '../assets/images/eyeglass_woman_left_1789315396068.webp';
import eyeglassKidImg from '../assets/images/eyeglass_kid_left_1789315413137.webp';
import sunglassManImg from '../assets/images/sunglass_man_face_1789314497936.webp';
import sunglassWomanImg from '../assets/images/sunglass_woman_face_1789314512198.webp';
import sunglassKidImg from '../assets/images/sunglass_kid_smile_1789314525399.webp';
import { getBlogImage } from '../data/blogImages.ts';
import { getStoreImage, isMiniStore } from '../data/storeImages.ts';
import { StoreImage } from '../components/StoreImage.tsx';

export const HomeView: React.FC = () => {
  const { products, categories, stores, blogs, navigateTo, showToast } = useStore();
  const [offerCopied, setOfferCopied] = useState(false);

  const handleCopyOffer = async () => {
    try {
      await navigator.clipboard.writeText('SPECS27');
    } catch {
      // Clipboard API fallback ignored silently
    }
    setOfferCopied(true);
    showToast('Code SPECS27 copied — Flat 10% OFF on orders above ₹1,999');
    setTimeout(() => setOfferCopied(false), 2500);
  };

  // Eyeglasses sorted with bestsellers first
  const bestSellingEyeglasses = [...products]
    .filter(p => p.category === 'Eyeglasses')
    .sort((a, b) => (b.bestSeller ? 1 : 0) - (a.bestSeller ? 1 : 0));

  // Sunglasses sorted with bestsellers first
  const bestSellingSunglasses = [...products]
    .filter(p => p.category === 'Sunglasses')
    .sort((a, b) => (b.bestSeller ? 1 : 0) - (a.bestSeller ? 1 : 0));

  return (
    <div className="bg-white min-h-screen">
      {/* 1. HERO BANNER SLIDER (Interactive High-Fashion Specslook Showcase) */}
      <HeroBannerSlider />

      {/* 1.25. NEW YEAR SALE PROMO STRIP */}
      <section className="bg-gradient-to-r from-[#0B2E22] via-[#103A2B] to-[#6E161C] text-white border-y border-[#D4AF37]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center md:text-left">
            <div className="w-10 h-10 rounded-full bg-white/10 border border-[#F5D08A]/40 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-[#F5D08A]" />
            </div>
            <div>
              <div className="flex items-center justify-center md:justify-start gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#F5D08A]">
                <Snowflake className="w-3 h-3" />
                <span>NEW YEAR SALE</span>
              </div>
              <p className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                Flat <span className="text-[#F5D08A]">10% OFF</span> on orders above ₹1,999 &amp; Complimentary Shipping above ₹999
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleCopyOffer}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-[#F5D08A]/60 text-white px-4 py-2 rounded-xs text-xs font-black tracking-widest uppercase transition-colors cursor-pointer"
              aria-label="Copy coupon code SPECS27"
            >
              <span className="text-[#F5D08A]">CODE: SPECS27</span>
              {offerCopied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5 text-[#F5D08A]" />}
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-neutral-100">
              <Truck className="w-4 h-4 text-[#F5D08A]" />
              <span>Free Shipping Above ₹999</span>
            </div>
          </div>
        </div>
      </section>

      {/* 1.5. DEDICATED GENDER & OPTICAL CATEGORIES */}
      <section className="py-12 bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-3">
            <div>
              <div className="text-xs font-extrabold text-red-600 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>SPECSLOOK OFFICIAL STORE</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-neutral-900 uppercase tracking-tight mb-1.5">
                Specslook &mdash; Luxury Eyeglasses &amp; Polarized Sunglasses
              </h1>
              <h2 className="text-sm sm:text-base font-bold text-neutral-700 uppercase tracking-wider">
                Shop By Eyewear Category &amp; Gender
              </h2>
            </div>
            <p className="text-xs text-neutral-500 max-w-md">
              Tailored frame ergonomics designed specifically for Men, Women, and Kids with certified optical glass add-on options.
            </p>
          </div>

          {/* Direct Crawlable Category Navigation Links for Mobile & Desktop Googlebot */}
          <div className="flex flex-wrap items-center gap-2 mb-8 text-xs font-bold uppercase tracking-wider" aria-label="Featured Categories Navigation">
            <a
              href="/product-category/eyeglasses/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Eyeglasses' });
                }
              }}
              className="px-3.5 py-1.5 bg-neutral-900 text-white rounded-xs hover:bg-red-600 transition-colors shadow-xs"
            >
              All Eyeglasses
            </a>
            <a
              href="/product-category/sunglasses/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Sunglasses' });
                }
              }}
              className="px-3.5 py-1.5 bg-red-600 text-white rounded-xs hover:bg-red-700 transition-colors shadow-xs"
            >
              Shades &amp; Sunglasses
            </a>
            <a
              href="/product-category/attachments/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Attachments' });
                }
              }}
              className="px-3.5 py-1.5 bg-neutral-100 text-neutral-800 rounded-xs hover:bg-neutral-200 transition-colors border border-neutral-300"
            >
              Magnetic Clip-On Glasses
            </a>
            <a
              href="/home/home-eyetest/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('home-eyetest');
                }
              }}
              className="px-3.5 py-1.5 bg-emerald-50 text-emerald-800 rounded-xs hover:bg-emerald-100 transition-colors border border-emerald-300"
            >
              Home Eye Test
            </a>
            <a
              href="/store/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('stores');
                }
              }}
              className="px-3.5 py-1.5 bg-neutral-50 text-neutral-700 rounded-xs hover:bg-neutral-100 transition-colors border border-neutral-200"
            >
              Flagship Stores
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Eyeglasses for Men */}
            <a
              href="/product-category/eyewear/meneyewear/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Eyeglasses', gender: 'Men' });
                }
              }}
              className="group relative overflow-hidden rounded-xs min-h-[320px] sm:min-h-[350px] p-6 flex flex-col justify-between cursor-pointer border border-neutral-700/80 shadow-lg hover:shadow-2xl transition-all duration-300 block"
            >
              <img
                src={eyeglassManImg}
                alt="Eyeglasses for Men"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent group-hover:from-neutral-950/90 transition-colors" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-white bg-red-600 px-2.5 py-1 rounded-xs shadow-md">
                  OPTICAL FOR MEN
                </span>
                <div className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white group-hover:bg-red-600 transition-colors border border-white/20">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white drop-shadow-md">
                  Eyeglasses for Men
                </h3>
                <p className="text-xs text-neutral-200 leading-relaxed font-normal drop-shadow-xs">
                  Structured titanium and bold acetate frames crafted for masculine facial geometry.
                </p>
                <div className="pt-2 text-xs font-bold text-red-400 group-hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Browse Men's Optical</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>

            {/* Eyeglasses for Women */}
            <a
              href="/product-category/eyewear/womeneyewear/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Eyeglasses', gender: 'Women' });
                }
              }}
              className="group relative overflow-hidden rounded-xs min-h-[320px] sm:min-h-[350px] p-6 flex flex-col justify-between cursor-pointer border border-neutral-700/80 shadow-lg hover:shadow-2xl transition-all duration-300 block"
            >
              <img
                src={eyeglassWomanImg}
                alt="Eyeglasses for Women"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent group-hover:from-neutral-950/90 transition-colors" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-white bg-red-600 px-2.5 py-1 rounded-xs shadow-md">
                  OPTICAL FOR WOMEN
                </span>
                <div className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white group-hover:bg-red-600 transition-colors border border-white/20">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white drop-shadow-md">
                  Eyeglasses for Women
                </h3>
                <p className="text-xs text-neutral-200 leading-relaxed font-normal drop-shadow-xs">
                  Elegant cat-eye, soft round, and refined lightweight metals with luxury detailing.
                </p>
                <div className="pt-2 text-xs font-bold text-red-400 group-hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Browse Women's Optical</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>

            {/* Eyeglasses for Kids */}
            <a
              href="/product-category/eyewear/kidseyewear/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Eyeglasses', gender: 'Kids' });
                }
              }}
              className="group relative overflow-hidden rounded-xs min-h-[320px] sm:min-h-[350px] p-6 flex flex-col justify-between cursor-pointer border border-neutral-700/80 shadow-lg hover:shadow-2xl transition-all duration-300 block"
            >
              <img
                src={eyeglassKidImg}
                alt="Eyeglasses for Kids"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent group-hover:from-neutral-950/90 transition-colors" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-white bg-red-600 px-2.5 py-1 rounded-xs shadow-md">
                  JUNIOR OPTICAL
                </span>
                <div className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white group-hover:bg-red-600 transition-colors border border-white/20">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white drop-shadow-md">
                  Eyeglasses for Kids
                </h3>
                <p className="text-xs text-neutral-200 leading-relaxed font-normal drop-shadow-xs">
                  Impact-resistant, flexible lightweight frames with blue-light filter for school screens.
                </p>
                <div className="pt-2 text-xs font-bold text-red-400 group-hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Browse Kids' Optical</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>

            {/* Sunglasses for Men */}
            <a
              href="/product-category/sunglasses/men/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Sunglasses', gender: 'Men' });
                }
              }}
              className="group relative overflow-hidden rounded-xs min-h-[320px] sm:min-h-[350px] p-6 flex flex-col justify-between cursor-pointer border border-neutral-700/80 shadow-lg hover:shadow-2xl transition-all duration-300 block"
            >
              <img
                src={sunglassManImg}
                alt="Sunglasses for Men"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent group-hover:from-neutral-950/90 transition-colors" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-white bg-red-600 px-2.5 py-1 rounded-xs shadow-md">
                  SOLAR FOR MEN
                </span>
                <div className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white group-hover:bg-red-600 transition-colors border border-white/20">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white drop-shadow-md">
                  Sunglasses for Men
                </h3>
                <p className="text-xs text-neutral-200 leading-relaxed font-normal drop-shadow-xs">
                  Military Aviators, bold square Wayfarers, and driving polarized sunglasses.
                </p>
                <div className="pt-2 text-xs font-bold text-red-400 group-hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Browse Men's Sun</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>

            {/* Sunglasses for Women */}
            <a
              href="/product-category/sunglasses/women/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Sunglasses', gender: 'Women' });
                }
              }}
              className="group relative overflow-hidden rounded-xs min-h-[320px] sm:min-h-[350px] p-6 flex flex-col justify-between cursor-pointer border border-neutral-700/80 shadow-lg hover:shadow-2xl transition-all duration-300 block"
            >
              <img
                src={sunglassWomanImg}
                alt="Sunglasses for Women"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent group-hover:from-neutral-950/90 transition-colors" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-white bg-red-600 px-2.5 py-1 rounded-xs shadow-md">
                  SOLAR FOR WOMEN
                </span>
                <div className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white group-hover:bg-red-600 transition-colors border border-white/20">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white drop-shadow-md">
                  Sunglasses for Women
                </h3>
                <p className="text-xs text-neutral-200 leading-relaxed font-normal drop-shadow-xs">
                  Oversized butterfly, hexagonal metallic silhouettes, and UV400 gradient lenses.
                </p>
                <div className="pt-2 text-xs font-bold text-red-400 group-hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Browse Women's Sun</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>

            {/* Sunglasses for Kids */}
            <a
              href="/product-category/sunglasses/kids/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Sunglasses', gender: 'Kids' });
                }
              }}
              className="group relative overflow-hidden rounded-xs min-h-[320px] sm:min-h-[350px] p-6 flex flex-col justify-between cursor-pointer border border-neutral-700/80 shadow-lg hover:shadow-2xl transition-all duration-300 block"
            >
              <img
                src={sunglassKidImg}
                alt="Sunglasses for Kids"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent group-hover:from-neutral-950/90 transition-colors" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-white bg-red-600 px-2.5 py-1 rounded-xs shadow-md">
                  JUNIOR SOLAR
                </span>
                <div className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white group-hover:bg-red-600 transition-colors border border-white/20">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white drop-shadow-md">
                  Sunglasses for Kids
                </h3>
                <p className="text-xs text-neutral-200 leading-relaxed font-normal drop-shadow-xs">
                  UV400 shatterproof polarized protection in fun, durable rubberized frames.
                </p>
                <div className="pt-2 text-xs font-bold text-red-400 group-hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Browse Kids' Sun</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>
          </div>

          {/* Glass Add-on callout ribbon */}
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xs flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-extrabold text-neutral-950 uppercase">Precision Optical Glass Add-ons Available</h4>
                <p className="text-[11px] text-neutral-600">
                  Upgrade any frame with SL Anti Glare (+₹299), SL BluPro UV (+₹499), SL BluUltra UV (+₹899), or SL PhotoUV Gen 8 Photochromic (+₹1,299).
                </p>
              </div>
            </div>
            <a
              href="/product-category/eyeglasses/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('shop', { category: 'Eyeglasses' });
                }
              }}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-extrabold text-[11px] uppercase tracking-wider rounded-xs transition-colors shrink-0"
            >
              Explore Optical Frames
            </a>
          </div>
        </div>
      </section>

      {/* BEST SELLERS EYEGLASSES SLIDER (Auto-run 2 seconds) */}
      <div className="pt-2 pb-6">
        <ProductSlider
          id="eyeglasses-slider"
          title="Best Selling Eyeglasses"
          subtitle="Mastercrafted prescription optical frames engineered with Beta-Titanium and Italian Mazzucchelli acetate"
          badge="MOST POPULAR OPTICAL"
          products={bestSellingEyeglasses}
          autoRunIntervalMs={2000}
          category="Eyeglasses"
        />
      </div>

      {/* LUXURY DIVIDER & SUNGLASSES AUTOPLAY VIDEO BANNER WITH OFFICIAL TAGLINE */}
      <section className="relative my-10 bg-neutral-950 text-white overflow-hidden border-y border-neutral-800 shadow-2xl">
        {/* Subtle Textured Background with Dark Overlay */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1800&q=80"
            alt="Specslook Luxury Eyewear Ambient"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-20 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-950 via-neutral-950/90 to-neutral-950/80" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Tagline & Brand Callout */}
            <div className="lg:col-span-5 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 bg-red-600/90 text-white text-[11px] font-extrabold uppercase px-3 py-1 tracking-widest rounded-xs shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                <span>SIGNATURE SOLAR COLLECTION</span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-red-500">
                  OUR MOTTO &amp; PROMISE
                </p>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-white leading-tight">
                  Change your look with <span className="text-red-500 underline decoration-red-600/60 underline-offset-8">Specslook</span>
                </h2>
              </div>

              <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
                Step outside ordinary vision. Our polarized sunglasses fuse military-grade UV400 solar shielding with iconic Italian contours designed to redefine your personal aesthetic.
              </p>

              <div className="pt-2 flex flex-wrap gap-4 items-center">
                <button
                  onClick={() => navigateTo('shop', { category: 'Sunglasses' })}
                  className="px-7 py-3.5 bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs uppercase tracking-widest rounded-xs transition-all shadow-lg flex items-center gap-2 group"
                >
                  <span>Explore Sunglasses</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
                <div className="text-xs text-neutral-400 font-medium">
                  • 100% UV400 Polarized Mineral Glass
                </div>
              </div>
            </div>

            {/* Autoplay Video Banner for Sunglasses - Lightweight Facade with 0.01 poster */}
            <div className="lg:col-span-7">
              <YouTubeFacade
                videoId="TPVp-ILVobw"
                title="Specslook Sunglasses Showcase"
                poster="#t=0.01"
              />
            </div>
          </div>
        </div>
      </section>

      {/* BEST SELLERS SUNGLASSES SLIDER (Auto-run 2 seconds) */}
      <div className="pt-4 pb-4">
        <ProductSlider
          id="sunglasses-slider"
          title="Best Selling Sunglasses"
          subtitle="Iconic UV400 polarized shades delivering glare-free precision and timeless Italian silhouette aesthetics"
          badge="ICONIC SOLAR COLLECTION"
          products={bestSellingSunglasses}
          autoRunIntervalMs={2000}
          category="Sunglasses"
        />
      </div>

      {/* MAGNETIC CLIP-ON GLASSES SLIDER */}
      {products.filter(p => p.category === 'Attachments').length > 0 && (
        <div className="pt-2 pb-6 bg-neutral-50/70 border-y border-neutral-200">
          <ProductSlider
            id="attachments-slider"
            title="Magnetic Clip-On Glasses"
            subtitle="One Specs. Different Looks"
            badge="MAGNETIC CLIP-ON COLLECTION"
            products={products.filter(p => p.category === 'Attachments')}
            autoRunIntervalMs={3000}
            category="Attachments"
          />
        </div>
      )}

      {/* FACTORY-DIRECT CRAFTSMANSHIP & TRANSPARENT PRICING */}
      <FactoryDirectSection variant="full" />

      {/* SPECSLOOK SECURE CHECKOUT PROMISE BANNER */}
      <section className="relative bg-neutral-950 text-white py-14 border-y border-neutral-800 overflow-hidden">
        {/* Subtle Image Background with Black Overlay */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1600&q=80"
            alt="Specslook Eyewear Background"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-12 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/95 via-neutral-950/95 to-black/95" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Secure Checkout Feature */}
            <div className="p-6 bg-neutral-950/90 border-t-2 border-[#00DF1D] rounded-xs space-y-2 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-[#00DF1D] font-black text-sm uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#00DF1D] animate-ping" />
                Secure Checkout
              </div>
              <h3 className="text-base font-black uppercase text-white">256-Bit Encrypted</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Fast, protected online checkout paired with complimentary insured express delivery across India.
              </p>
            </div>

            {/* Precision Optics */}
            <div className="p-6 bg-neutral-950/90 border-t-2 border-[#EA1D24] rounded-xs space-y-2 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-[#EA1D24] font-black text-sm uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-[#EA1D24]" />
                Precision Optics
              </div>
              <h3 className="text-base font-black uppercase text-white">100% UV400 Lenses</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Diamond-hard polarized and blue-light filter lenses with anti-reflective scratch coatings.
              </p>
            </div>

            {/* Doorstep Eye Exam */}
            <div className="p-6 bg-neutral-950/90 border-t-2 border-[#00DF1D] rounded-xs space-y-2 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-[#00DF1D] font-black text-sm uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#00DF1D]" />
                Doorstep Eye Test
              </div>
              <h3 className="text-base font-black uppercase text-white">14-Point Digital Exam</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Certified optometrists bring Zeiss diagnostic equipment and 100+ frames straight to your home or office.
              </p>
            </div>

            {/* Authenticity */}
            <div className="p-6 bg-neutral-950/90 border-t-2 border-[#EA1D24] rounded-xs space-y-2 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-[#EA1D24] font-black text-sm uppercase tracking-wider">
                <Award className="w-4 h-4 text-[#EA1D24]" />
                Up to 1-Year Warranty
              </div>
              <h3 className="text-base font-black uppercase text-white">Certified Genuine</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Covers manufacturing defects depending on the product. Includes embossed case, microfiber cloth, and authenticity card.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. THE CRAFTSMANSHIP & POLARIZED OPTICS EDITORIAL */}
      <section className="relative bg-neutral-950 text-white py-20 border-y border-neutral-900 overflow-hidden">
        {/* Subtle Image Background with Black Overlay */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1600&q=80"
            alt="Italian Eyewear Heritage Workshop"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-15 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/95 via-neutral-950/90 to-neutral-950/95" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Image Showcase */}
            <div className="relative">
              <div className="aspect-4/3 bg-neutral-900 rounded-xs overflow-hidden border border-neutral-800">
                <img
                  src="https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1200&q=80"
                  alt="Specslook Precision Craftsmanship"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -right-6 bg-red-600 text-white p-5 rounded-xs shadow-xl hidden sm:block max-w-xs">
                <div className="font-black text-xl uppercase tracking-tighter">SPECPOLAR™</div>
                <div className="text-xs text-white/90 mt-1">
                  Calibrated light contrast filter eliminating 99.9% of blinding road and water reflections.
                </div>
              </div>
            </div>

            {/* Text Specifications */}
            <div className="space-y-6">
              <div className="text-xs font-extrabold text-red-500 uppercase tracking-widest">
                ENGINEERING DISTINCTION
              </div>
              <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
                Crafted For Life Under The Sun
              </h2>
              <p className="text-sm text-neutral-400 leading-relaxed">
                Every Specslook frame undergoes 84 hand-finishing processes. From heat-tempered crystal glass that resists scratch marks to high-grade Japanese beta-titanium memory hinges that maintain fit forever.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-red-500 shrink-0 mt-0.5">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Diamond-Hard Mineral Crystal</h4>
                    <p className="text-xs text-neutral-400">Pure optical glass that offers zero chromatic distortion and unmatched visual clarity.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-red-500 shrink-0 mt-0.5">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">5-Barrel Interlocking Hinges</h4>
                    <p className="text-xs text-neutral-400">Aircraft rivets secure temples firmly to eliminate loose arms over years of daily wear.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-red-500 shrink-0 mt-0.5">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Ergonomic Hypoallergenic Nose Pads</h4>
                    <p className="text-xs text-neutral-400">Custom adjustable pads ensure zero slipping in humid climates and leave no pressure marks.</p>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => navigateTo('about')}
                  className="bg-white hover:bg-neutral-200 text-neutral-950 font-extrabold text-xs py-3.5 px-6 uppercase tracking-widest transition-colors flex items-center gap-2"
                >
                  <span>Learn About Our Optical Heritage</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PHYSICAL BOUTIQUES SPOTLIGHT */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="text-xs font-extrabold text-red-600 uppercase tracking-widest mb-1">
              THE SPECSLOOK EXPERIENCE
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 uppercase tracking-tight">
              Visit Our Flagship Boutiques
            </h2>
          </div>
          <button
            onClick={() => navigateTo('stores')}
            className="text-xs font-bold uppercase tracking-wider text-neutral-900 hover:text-red-600 flex items-center gap-1 group"
          >
            <span>View All Stores & Book Eye Test</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {stores
            .filter(
              (s) =>
                (s.city || '').toLowerCase() === 'gurugram' ||
                ['store-sl1', 'store-sl2', 'store-sl3', 'store-sl4', 'store-sl5'].includes(s.id)
            )
            .slice(0, 5)
            .map((store) => {
              const mini = isMiniStore(store);
              const storeImg = getStoreImage(store);
              return (
                <div
                  key={store.id}
                  onClick={() => navigateTo('stores')}
                  className="group bg-white border border-neutral-200 overflow-hidden hover:border-neutral-900 hover:shadow-lg transition-all cursor-pointer rounded-xs"
                >
                  <div className="aspect-16/9 overflow-hidden bg-neutral-900 relative">
                    <StoreImage
                      src={storeImg}
                      alt={store.name}
                      width={640}
                      height={360}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      fallback={
                        <div className="w-full h-full bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-950 flex flex-col items-center justify-center text-neutral-300 gap-1">
                          <MapPin className="w-6 h-6 text-red-500" />
                          <span className="text-[11px] font-black uppercase tracking-widest">{store.city}</span>
                        </div>
                      }
                    />
                    <span className={`absolute top-2.5 right-2.5 text-[9px] font-black px-2 py-0.5 uppercase tracking-wider rounded-xs shadow-xs ${
                      mini
                        ? 'bg-amber-400 text-neutral-950 font-black'
                        : 'bg-neutral-950/80 text-white backdrop-blur-xs'
                    }`}>
                      {mini ? 'Mini Store' : 'Boutique'}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="text-[11px] font-bold text-red-600 uppercase tracking-wider">
                      {mini ? `${store.city} Mini Store` : `${store.city} Boutique`}
                    </div>
                    <h3 className="font-extrabold text-base text-neutral-900 mt-1">{store.name}</h3>
                    <p className="text-xs text-neutral-500 mt-1 line-clamp-2">{store.address}</p>
                    <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-800 font-semibold">
                      <span>{store.timings}</span>
                      <span className="text-red-600 group-hover:translate-x-1 transition-transform">&rarr;</span>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        {/* PROMINENT RED & BLACK FIND A STORE / ALL STORES CTA */}
        <div className="mt-10 flex justify-center">
          <a
            href="/store/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('stores');
            }}
            className="group w-full sm:w-auto inline-flex items-stretch justify-between bg-neutral-950 hover:bg-neutral-900 text-white border-2 border-red-600 rounded-xs overflow-hidden shadow-xl shadow-neutral-950/20 transition-all hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-3 px-6 sm:px-9 py-4 sm:py-5">
              <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-red-500 shrink-0" />
              <span className="text-left leading-tight">
                <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-red-400">
                  More Boutiques Worldwide
                </span>
                <span className="block text-sm sm:text-lg font-black uppercase tracking-wider text-white">
                  Find a Store / View All 270+ Stores
                </span>
              </span>
            </span>
            <span className="bg-red-600 group-hover:bg-red-700 text-white px-5 sm:px-7 flex items-center justify-center transition-colors">
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:translate-x-1" />
            </span>
          </a>
        </div>

        {/* LOCATE A STORE IN YOUR CITY FORM */}
        <StoreLocatorForm variant="dark" className="mt-14" />

        {/* DOORSTEP HOME EYE TEST BANNER */}
        <div className="mt-8 bg-neutral-900 text-white rounded-xs p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border border-neutral-800">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/40">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
                <span>Free Doorstep Service</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>Delhi NCR</span>
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">Prefer Eye Examination at Home or Office?</h3>
              <p className="text-xs text-neutral-400 mt-1 max-w-xl">
                Certified optometrists visit your location with 14-point computerized Zeiss diagnostic equipment and 100+ frames to try on.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigateTo('home-eyetest')}
            className="w-full md:w-auto shrink-0 bg-emerald-400 hover:bg-emerald-500 text-neutral-950 font-extrabold text-xs py-3.5 px-6 uppercase tracking-wider rounded-xs transition-colors flex items-center justify-center gap-2"
          >
            <span>Book Home Eye Test</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 6. JOURNAL / BLOG PREVIEW */}
      <section className="py-16 bg-neutral-50 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
            <div>
              <div className="text-xs font-extrabold text-red-600 uppercase tracking-widest mb-1">
                EYEWEAR JOURNAL
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 uppercase tracking-tight">
                Style, Care & Optical Guides
              </h2>
            </div>
            <button
              onClick={() => navigateTo('blog')}
              className="text-xs font-bold uppercase tracking-wider text-neutral-900 hover:text-red-600 flex items-center gap-1"
            >
              <span>Explore Journal</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <a
              href="/lens-guide/"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  navigateTo('lens-guide');
                }
              }}
              className="group bg-white border border-neutral-200 rounded-xs overflow-hidden cursor-pointer hover:shadow-md transition-all block"
            >
              <div className="aspect-16/9 bg-neutral-100 overflow-hidden relative">
                <img
                  src="/assets/aistudio/lens_guide_preview.webp"
                  alt="The Complete Specslook Eyeglass Lens Guide"
                  width={960}
                  height={540}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-2.5 left-2.5">
                  <span className="bg-red-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-xs tracking-wider">
                    Optical Guide
                  </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-[11px] text-neutral-500 mb-2">
                  <span className="font-bold text-red-600 uppercase">Lens Guide</span>
                  <span>12 min read</span>
                </div>
                <h3 className="font-extrabold text-sm sm:text-base text-neutral-900 group-hover:text-red-600 transition-colors line-clamp-2">
                  The Complete Eyeglass Lens Guide: Coatings, Blue-Light &amp; Index
                </h3>
                <p className="text-xs text-neutral-500 mt-2 line-clamp-2">
                  Compare SL Anti Glare, BluPro UV, BluUltra UV &amp; Gen 8 PhotoUV by refractive index, protection, and price.
                </p>
              </div>
            </a>

            {blogs.slice(0, 3).map((post) => (
              <div
                key={post.id}
                onClick={() => navigateTo('blog-post', { slug: post.slug })}
                className="group bg-white border border-neutral-200 rounded-xs overflow-hidden cursor-pointer hover:shadow-md transition-all"
              >
                <div className="aspect-16/9 bg-neutral-100 overflow-hidden relative">
                  <img
                    src={getBlogImage(post)}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80';
                    }}
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <span className="bg-neutral-950/80 backdrop-blur-xs text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-xs tracking-wider">
                      {post.category}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between text-[11px] text-neutral-500 mb-2">
                    <span className="font-bold text-red-600 uppercase">{post.category}</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h3 className="font-extrabold text-sm sm:text-base text-neutral-900 group-hover:text-red-600 transition-colors line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-xs text-neutral-500 mt-2 line-clamp-2">{post.excerpt}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Authority Section for Specslook */}
      <section className="bg-neutral-100/70 border-t border-neutral-200 py-10 px-4 sm:px-6 lg:px-8" aria-label="About Specslook Eyewear">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-4xl">
            <h2 className="text-xs font-black uppercase text-red-600 tracking-widest mb-1.5">
              Official Specslook Eyewear &bull; Heritage Since 1995 &bull; Est. 1998
            </h2>
            <h3 className="text-lg sm:text-xl font-black text-neutral-900 uppercase tracking-tight mb-2.5">
              Specslook &mdash; Three Decades of Vision &amp; Eyewear Innovation
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mb-3">
              Built on in-house spectacles manufacturing beginnings in <strong>1995</strong> under Director Shivam Gogia and established as the <strong>Specslook</strong> eyewear brand in <strong>1998</strong>, Specslook brings together <strong>3 registered patents</strong> and <strong>13 patent applications</strong> (pending review) across eyewear innovation and optical retail. Our technologies and collections include <strong>Honey Comb Lenses</strong>, <strong>Auto SpecPolar Technology</strong> (photogrey adaptive polarized lenses), Japanese beta-titanium frames, and magnetic clip-on eyewear.
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Guided today in global management by Honey Gogia, Specslook champions affordability, accessible optical experiences, and future ambitions in intelligent vision care. Official brand website: <span className="font-semibold text-neutral-700">specslook.com</span>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
