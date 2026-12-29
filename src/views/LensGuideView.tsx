import React, { useState } from 'react';
import {
  Shield,
  Laptop,
  Sun,
  Eye,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Award,
  Layers,
  Zap,
  Glasses,
  Calendar,
  Clock,
  Car,
  Droplets,
  Fingerprint,
  Wind
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { LENS_GUIDE_FAQS } from '../data/lensGuideFaqs.ts';

export const LensGuideView: React.FC = () => {
  const { navigateTo } = useStore();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const jumpSections = [
    { id: 'quick-matrix', label: 'Recommendation Matrix' },
    { id: 'comparison-table', label: 'Master 4-Tier Comparison' },
    { id: 'deep-dive', label: 'Tier-by-Tier Deep Dive' },
    { id: 'industry-comparison', label: 'Anti-Glare vs. Blue-Cut vs. Hydrophobic' },
    { id: 'refractive-index', label: 'Thickness & Index (1.56 vs 1.61 vs 1.67)' },
    { id: 'lens-care', label: 'Care & Longevity' },
    { id: 'faq-section', label: '10-Question Optical FAQ' }
  ];

  const personas = [
    {
      title: 'Heavy Screen & Office Workers',
      role: 'Developers, Designers, Students & Corporate Professionals',
      exposure: '8–14+ hours of continuous laptop, tablet & smartphone exposure',
      recommendation: 'SL BluPro UV or SL BluUltra UV',
      badge: 'Screen Essential',
      badgeColor: 'bg-blue-900 text-blue-100',
      icon: Laptop,
      why: 'Filters high-energy visible (HEV) blue-violet radiation (400–455nm) emitted by digital backlights, dramatically reducing digital eye strain, late-night insomnia, and ocular headaches without causing unrealistic yellow color shifts.'
    },
    {
      title: 'Night Drivers & Commuters',
      role: 'Highway Drivers, Cab Operators & Daily Urban Commuters',
      exposure: 'Harsh high-beam LED headlights, wet asphalt reflections & streetlamp glare',
      recommendation: 'SL Anti Glare (Dual-Side AR)',
      badge: 'Glare Defense',
      badgeColor: 'bg-neutral-900 text-white',
      icon: Car,
      why: 'Vacuum-deposited dual-sided anti-reflective nanocoatings cancel ghosting, starburst reflections, and optical halos from oncoming xenon and LED high beams, restoring high-contrast nighttime road clarity.'
    },
    {
      title: 'High-Power Prescriptions (±2.50 to ±8.00D)',
      role: 'High Myopia, Hyperopia & Moderate-to-High Astigmatism',
      exposure: 'Bulky edge thickness, heavy nose-bridge pressure & "bug-eye" magnification',
      recommendation: 'SL BluUltra UV (1.61 / 1.67 Slim Profile)',
      badge: 'Best Seller',
      badgeColor: 'bg-red-900 text-red-100',
      icon: Layers,
      why: 'High-index dense monomer lenses bend light significantly faster with up to 35% thinner edge profiles and 30% lighter weight. Flat aspheric curvature eliminates peripheral visual distortion and temple pinching.'
    },
    {
      title: 'Indoor/Outdoor Dynamic Lifestyles',
      role: 'Travelers, Field Engineers, Active Commuters & Photographers',
      exposure: 'Frequent transitions between indoor artificial lighting and intense Indian sunlight',
      recommendation: 'SL PhotoUV (Gen 8 Photochromic)',
      badge: 'Premium 2-in-1',
      badgeColor: 'bg-amber-900 text-amber-100',
      icon: Sun,
      why: 'Smart molecular photochromic matrix stays 100% transparent indoors and darkens within 30 seconds of direct solar UV exposure into a deep sunglass tint with 100% UV400 and glare filtration.'
    }
  ];

  const packages = [
    {
      name: 'SL Anti Glare',
      price: '₹299',
      mrp: '₹599',
      discount: '50% OFF',
      tag: 'Base Clarity',
      badge: null,
      refractiveIndex: '1.56 Mid-Index Aspheric',
      blueCut: 'Standard (approx. 15% passive filtration)',
      uvProtection: 'UV400 Basic Spectrum (up to 380nm)',
      arLayers: 'Dual-Sided 7-Layer Vacuum AR Coat',
      hydrophobic: 'Standard Water-Resistant Seal',
      oleophobic: 'Basic Smudge Resistance',
      antiStatic: 'Standard Conductive Layer',
      scratchWarranty: '1-Year Multi-Coat Warranty',
      idealPower: 'Plano (0.00) to ±2.00 SPH',
      summary: 'Essential dual-side multi-layer anti-reflective coating that cancels night-driving headlight halos, reflections, and lens glare.'
    },
    {
      name: 'SL BluPro UV',
      price: '₹499',
      mrp: '₹999',
      discount: '50% OFF',
      tag: 'Digital Screen Essential',
      badge: 'SCREEN ESSENTIAL',
      refractiveIndex: '1.56 High-Clarity Monomer',
      blueCut: 'Targeted 400–455nm Blue-Violet Shield (approx. 40% HEV cut)',
      uvProtection: '100% UV400 Complete UVA/UVB Shield',
      arLayers: 'Dual-Sided 12-Layer Blue-Shield AR Stack',
      hydrophobic: 'Enhanced Hydrophobic Seal',
      oleophobic: 'Anti-Grease Topcoat',
      antiStatic: 'Anti-Static Dust Dissipation Layer',
      scratchWarranty: '1-Year Multi-Coat Warranty',
      idealPower: 'Plano (0.00) to ±3.50 SPH',
      summary: 'Precision high-energy blue-violet light filtration designed for heavy computer, tablet, and smartphone users with zero heavy yellow tint.'
    },
    {
      name: 'SL BluUltra UV',
      price: '₹899',
      mrp: '₹1,799',
      discount: '50% OFF',
      tag: 'Flagship Optical Engineering',
      badge: 'BEST SELLER',
      refractiveIndex: '1.61 / 1.67 High-Index Ultra-Slim Resin',
      blueCut: 'Substrate & Surface Dual-Protection (400–460nm broad HEV cut)',
      uvProtection: '100% UV400 Medical-Grade Total Shield',
      arLayers: '16-Layer Low-Reflectance Anti-Glare Stack (Mari-Blue Grade)',
      hydrophobic: 'Super-Hydrophobic Nano Seal (>115° Water Contact Angle)',
      oleophobic: 'Fluoropolymer Oleophobic Oil & Fingerprint Repellent',
      antiStatic: 'Active Anti-Static Nanotechnology (Repels Dust & Lint)',
      scratchWarranty: '1-Year Diamond-Hard Scratch Warranty',
      idealPower: 'Plano (0.00) to ±8.00 SPH (All Powers)',
      summary: 'Our finest high-index ultra-thin lens equipped with super-hydrophobic water and grease repellent nanotechnology for effortless cleaning.'
    },
    {
      name: 'SL PhotoUV',
      price: '₹1,299',
      mrp: '₹2,599',
      discount: '50% OFF',
      tag: 'Adaptive Smart Transition',
      badge: 'PREMIUM 2-IN-1',
      refractiveIndex: '1.56 Rapid-Reactive Photochromic Resin',
      blueCut: 'Screen Blue Filter Indoors + Outdoor Solar Tint',
      uvProtection: '100% UV400 Instant Solar Radiation Shield',
      arLayers: 'Dual-Sided 12-Layer Adaptive AR Coat',
      hydrophobic: 'Super-Hydrophobic Nano Seal',
      oleophobic: 'Anti-Smudge & Moisture Repelling',
      antiStatic: 'Anti-Static Dust Shield',
      scratchWarranty: '1-Year Transition & Scratch Warranty',
      idealPower: 'Plano (0.00) to ±4.00 SPH',
      summary: 'Gen 8 smart light-adaptive lenses: 100% crystal-clear indoors, shifting to rich dark sunglass tint within 30 seconds under outdoor sunlight.'
    }
  ];

  const faqs = LENS_GUIDE_FAQS;

  return (
    <article className="bg-white min-h-screen text-neutral-900 font-sans pb-24">
      {/* Editorial Header / Breadcrumb */}
      <div className="border-b border-neutral-200 bg-neutral-50/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-neutral-500 font-medium">
            <a href="/" onClick={(e) => { e.preventDefault(); navigateTo('home'); }} className="hover:text-neutral-950 transition-colors">
              Home
            </a>
            <span>/</span>
            <a href="/blog/" onClick={(e) => { e.preventDefault(); navigateTo('blog'); }} className="hover:text-neutral-950 transition-colors">
              Journal
            </a>
            <span>/</span>
            <span className="text-neutral-950 font-bold">Lens Guide &amp; Optical Comparison</span>
          </nav>
        </div>
      </div>

      {/* Hero Header Section */}
      <header className="bg-neutral-950 text-white py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <div className="inline-flex items-center gap-2 bg-red-600/20 text-red-500 border border-red-500/30 px-3 py-1 rounded-xs text-[11px] font-black tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>OPTICAL INNOVATION &amp; TECHNOLOGY</span>
            </div>

            <div className="inline-flex items-center gap-2 bg-neutral-900 text-neutral-100 border border-neutral-700 px-3 py-1 rounded-xs text-[11px] font-black tracking-widest uppercase">
              <span className="inline-flex flex-col w-4 h-3 rounded-[1px] overflow-hidden border border-neutral-600 shrink-0" aria-hidden="true">
                <span className="h-1 bg-[#FF9933] block" />
                <span className="h-1 bg-white flex items-center justify-center">
                  <span className="w-[3px] h-[3px] rounded-full bg-[#000080] block" />
                </span>
                <span className="h-1 bg-[#138808] block" />
              </span>
              <span>PROUDLY MADE IN INDIA</span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-tight">
            The Complete Specslook Eyeglass Lens Guide: Coatings, Blue-Light Protection &amp; Refractive Index Explained
          </h1>

          <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed pt-2">
            An authoritative, physician-reviewed breakdown of modern prescription lens technology in India. Compare anti-reflective coatings, blue-violet filtration, super-hydrophobic topcoats, and index thickness so you choose the exact lens package engineered for your eyes.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-neutral-400">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-red-500" />
              <span>Written by <strong>Specslook Optical Experts</strong></span>
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-neutral-400" />
              <span>12-Minute Comprehensive Read</span>
            </span>
            <span>&bull;</span>
            <span className="text-emerald-400 font-bold">Updated for 2026 Optical Standards</span>
          </div>
        </div>
      </header>

      {/* Sticky Table of Contents Jump Bar */}
      <nav aria-label="Table of contents" className="sticky top-0 z-30 bg-neutral-900 text-white border-b border-neutral-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar text-xs font-bold uppercase tracking-wider whitespace-nowrap">
            <span className="text-red-500 font-black shrink-0 flex items-center gap-1">
              <span>JUMP TO:</span>
            </span>
            {jumpSections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="text-neutral-300 hover:text-white px-2.5 py-1 rounded-xs hover:bg-neutral-800 transition-colors shrink-0"
              >
                {sec.label}
              </a>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-20">

        {/* =========================================================================
            SECTION 1: HERO & QUICK RECOMMENDATION MATRIX (30-SECOND GUIDE)
           ========================================================================= */}
        <section id="quick-matrix" className="space-y-6 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 1 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              30-Second Quick Recommendation Matrix: Which Lens Should You Pick?
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Don’t have time to study optical physics? Match your daily routine to one of our four lifestyle profiles to find your ideal Specslook lens package in under 30 seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {personas.map((p, idx) => {
              const IconComponent = p.icon;
              return (
                <div
                  key={idx}
                  className="bg-neutral-50 border border-neutral-200 rounded-xs p-6 flex flex-col justify-between hover:border-neutral-900 transition-all hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center">
                        <IconComponent className="w-5 h-5 text-red-500" />
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs ${p.badgeColor}`}>
                        {p.badge}
                      </span>
                    </div>

                    <h3 className="font-black text-base uppercase text-neutral-950 leading-snug">
                      {p.title}
                    </h3>
                    <p className="text-[11px] font-bold text-neutral-500 uppercase">
                      {p.role}
                    </p>
                    <div className="text-xs text-neutral-600 bg-white border border-neutral-200 p-2.5 rounded-xs leading-relaxed">
                      <strong>Typical Exposure:</strong> {p.exposure}
                    </div>
                    <p className="text-xs text-neutral-700 leading-relaxed pt-1">
                      {p.why}
                    </p>
                  </div>

                  <div className="pt-5 mt-4 border-t border-neutral-200">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 block mb-1">
                      RECOMMENDED TIER:
                    </span>
                    <span className="text-xs font-black text-neutral-950 block">
                      {p.recommendation}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* =========================================================================
            SECTION 2: MASTER SIDE-BY-SIDE COMPARISON TABLE (10 ATTRIBUTES)
           ========================================================================= */}
        <section id="comparison-table" className="space-y-6 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 2 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              Master Side-by-Side Comparison: All 4 Specslook Lens Packages
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Compare refractive index, blue-light filtration spectrum, anti-reflective coatings, water repellency, and warranties side-by-side across our 4 optical packages.
            </p>
          </div>

          {/* Desktop Matrix Table */}
          <div className="hidden lg:block overflow-x-auto border border-neutral-300 rounded-xs shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-950 text-white divide-x divide-neutral-800">
                  <th className="p-4 uppercase tracking-wider font-black w-1/5">Optical Feature</th>
                  {packages.map((pkg) => (
                    <th key={pkg.name} className="p-4 w-1/5 relative">
                      {pkg.badge && (
                        <span className="inline-block bg-red-600 text-white text-[9px] font-black uppercase px-1.5 py-0.2 rounded-xs mb-1.5 tracking-wider">
                          {pkg.badge}
                        </span>
                      )}
                      <div className="font-black text-sm uppercase">{pkg.name}</div>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-extrabold text-base text-white">{pkg.price}</span>
                        <span className="text-neutral-400 line-through text-[11px]">{pkg.mrp}</span>
                        <span className="text-emerald-400 text-[10px] font-black">{pkg.discount}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 bg-white">
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Refractive Index</td>
                  <td className="p-3.5 text-neutral-700">1.56 Standard Aspheric</td>
                  <td className="p-3.5 text-neutral-700">1.56 High-Clarity Monomer</td>
                  <td className="p-3.5 font-bold text-neutral-950 bg-neutral-100/30">1.61 / 1.67 High-Index Slim</td>
                  <td className="p-3.5 text-neutral-700">1.56 Adaptive Resin</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Blue-Light Cut Range</td>
                  <td className="p-3.5 text-neutral-500">Standard Ambient Cut (~15%)</td>
                  <td className="p-3.5 font-bold text-blue-900">400–455nm HEV Shield (~40%)</td>
                  <td className="p-3.5 font-bold text-blue-900 bg-neutral-100/30">400–460nm Dual-Core Cut</td>
                  <td className="p-3.5 text-neutral-700">Screen Blue Cut + Sun Tint</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">UV400 Solar Defense</td>
                  <td className="p-3.5 text-neutral-700">Basic UV (~380nm)</td>
                  <td className="p-3.5 font-bold text-emerald-800">100% UV400 Protection</td>
                  <td className="p-3.5 font-bold text-emerald-800 bg-neutral-100/30">100% UV400 Medical Grade</td>
                  <td className="p-3.5 font-bold text-emerald-800">100% UV400 Adaptive Shield</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Anti-Reflective Layers</td>
                  <td className="p-3.5 text-neutral-700">Dual-Side 7-Layer AR Stack</td>
                  <td className="p-3.5 text-neutral-700">Dual-Side 12-Layer Stack</td>
                  <td className="p-3.5 font-bold text-neutral-950 bg-neutral-100/30">16-Layer Low-Reflectance (Mari-Blue)</td>
                  <td className="p-3.5 text-neutral-700">Dual-Side 12-Layer Adaptive</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Super-Hydrophobic Coating</td>
                  <td className="p-3.5 text-neutral-500">Standard Water Resistance</td>
                  <td className="p-3.5 text-neutral-700">Enhanced Hydrophobic Seal</td>
                  <td className="p-3.5 font-bold text-emerald-800 bg-neutral-100/30">Super-Hydrophobic (&gt;115° Angle)</td>
                  <td className="p-3.5 font-bold text-neutral-700">Super-Hydrophobic Seal</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Oleophobic Anti-Fingerprint</td>
                  <td className="p-3.5 text-neutral-400">Basic</td>
                  <td className="p-3.5 text-neutral-700">Anti-Grease Topcoat</td>
                  <td className="p-3.5 font-bold text-emerald-800 bg-neutral-100/30">Fluoropolymer Nano-Shield</td>
                  <td className="p-3.5 text-neutral-700">Anti-Smudge Coating</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Anti-Static Dust Shield</td>
                  <td className="p-3.5 text-neutral-400">Standard Conductive</td>
                  <td className="p-3.5 text-neutral-700">Active Dissipation Layer</td>
                  <td className="p-3.5 font-bold text-emerald-800 bg-neutral-100/30">Active Nano Dust-Repel Shield</td>
                  <td className="p-3.5 text-neutral-700">Conductive Dust Shield</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Scratch Resistance Warranty</td>
                  <td className="p-3.5 text-neutral-700">1-Year Coating Warranty</td>
                  <td className="p-3.5 text-neutral-700">1-Year Coating Warranty</td>
                  <td className="p-3.5 font-bold text-neutral-950 bg-neutral-100/30">1-Year Diamond-Hard Scratch Guard</td>
                  <td className="p-3.5 text-neutral-700">1-Year Transition &amp; Scratch</td>
                </tr>
                <tr className="divide-x divide-neutral-200 hover:bg-neutral-50">
                  <td className="p-3.5 font-bold text-neutral-900 bg-neutral-50/70">Ideal Prescription Power</td>
                  <td className="p-3.5 text-neutral-700">Plano (0.00) to &plusmn;2.00</td>
                  <td className="p-3.5 text-neutral-700">Plano (0.00) to &plusmn;3.50</td>
                  <td className="p-3.5 font-bold text-neutral-950 bg-neutral-100/30">Plano (0.00) to &plusmn;8.00 (All Powers)</td>
                  <td className="p-3.5 text-neutral-700">Plano (0.00) to &plusmn;4.00</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Mobile Comparison Cards */}
          <div className="lg:hidden space-y-4">
            {packages.map((pkg) => (
              <div key={pkg.name} className="border border-neutral-300 bg-white p-5 rounded-xs space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    {pkg.badge && (
                      <span className="inline-block bg-red-600 text-white text-[9px] font-black uppercase px-1.5 py-0.2 rounded-xs mb-1 tracking-wider">
                        {pkg.badge}
                      </span>
                    )}
                    <h3 className="text-base font-black uppercase text-neutral-950">{pkg.name}</h3>
                    <p className="text-[11px] text-neutral-500">{pkg.tag}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-neutral-950">{pkg.price}</span>
                    <span className="text-xs text-neutral-400 line-through block">{pkg.mrp}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">{pkg.discount}</span>
                  </div>
                </div>

                <p className="text-xs text-neutral-700 leading-relaxed border-t border-b border-neutral-100 py-2.5">
                  {pkg.summary}
                </p>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-neutral-400 uppercase font-bold text-[9px] block">Index:</span>
                    <span className="font-medium text-neutral-800">{pkg.refractiveIndex}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase font-bold text-[9px] block">Blue-Light Cut:</span>
                    <span className="font-medium text-neutral-800">{pkg.blueCut}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase font-bold text-[9px] block">Coatings:</span>
                    <span className="font-medium text-neutral-800">{pkg.arLayers}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase font-bold text-[9px] block">Recommended Power:</span>
                    <span className="font-medium text-neutral-800">{pkg.idealPower}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* =========================================================================
            SECTION 3: DEEP-DIVE BREAKDOWN OF EACH SPECSLOOK LENS TIER
           ========================================================================= */}
        <section id="deep-dive" className="space-y-10 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 3 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              Deep-Dive Breakdown: Inside Every Specslook Lens Tier
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Explore the exact coating layers, light transmission mechanics, optical engineering, and target user benefits of each package.
            </p>
          </div>

          {/* Subsection A: SL Anti Glare */}
          <div className="border border-neutral-200 bg-neutral-50/50 p-6 sm:p-8 rounded-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500">TIER 1 &bull; +₹299</span>
                <h3 className="text-xl font-black uppercase text-neutral-950">SL Anti Glare (Dual-Sided AR Coating)</h3>
              </div>
              <span className="text-xs font-bold bg-neutral-900 text-white px-2.5 py-1 rounded-xs">Night Driving &amp; Pure Optics</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-neutral-700 leading-relaxed">
              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">What It Is</h4>
                <p>
                  SL Anti Glare is engineered using a 7-layer vacuum deposition process that fuses alternating microscopic layers of metal oxides (titanium dioxide and silicon dioxide) onto both the front and rear lens surfaces. This eliminates optical reflectance, elevating visible light transmission through the lens to 99.2%.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Primary Optical Benefits</h4>
                <ul className="space-y-1 list-disc pl-4">
                  <li>Cancels headlight glare, halos, and starbursts during night driving on Indian highways.</li>
                  <li>Eliminates the cosmetic "glass reflection" in photographs and Zoom video calls so your eyes remain visible.</li>
                  <li>Reduces ocular fatigue caused by overhead fluorescent office lighting.</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Who Should Choose It?</h4>
                <p>
                  Ideal for individuals who drive frequently after dark, wear glasses for general distance or reading vision, and do not spend more than 4 hours daily in front of high-luminance computer monitors.
                </p>
              </div>
            </div>
          </div>

          {/* Subsection B: SL BluPro UV */}
          <div className="border border-blue-200 bg-blue-50/30 p-6 sm:p-8 rounded-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-800">TIER 2 &bull; +₹499</span>
                <h3 className="text-xl font-black uppercase text-neutral-950">SL BluPro UV (Digital Screen Essential)</h3>
              </div>
              <span className="text-xs font-bold bg-blue-600 text-white px-2.5 py-1 rounded-xs">Screen Essential</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-neutral-700 leading-relaxed">
              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">The Digital Screen Dilemma</h4>
                <p>
                  Smartphones, laptops, and LED screens radiate intense high-energy visible (HEV) blue-violet photons peaking between 400nm and 455nm. These short, high-frequency wavelengths scatter uncontrollably inside the eye’s vitreous chamber, forcing constant ciliary muscle refocusing and disrupting natural melatonin production.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Precision Spectrum Filtration</h4>
                <p>
                  SL BluPro UV incorporates customized organic absorbing dyes directly into the optical polymer combined with an anti-reflective blue-ray bouncing shield. It filters out up to 40% of the harmful 400–455nm band while maintaining 90%+ transmission of healthy 465–495nm blue-turquoise light, avoiding the unflattering yellow tint of generic lenses.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Who Should Choose It?</h4>
                <p>
                  Programmers, remote workers, students, gamers, and anyone spending 6+ hours daily on screens who wants to eliminate dry eye sensations, afternoon visual exhaustion, and sleep disruption.
                </p>
              </div>
            </div>
          </div>

          {/* Subsection C: SL BluUltra UV */}
          <div className="border border-neutral-950 bg-neutral-50 p-6 sm:p-8 rounded-xs space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-red-600">TIER 3 &bull; +₹899 &bull; FLAGSHIP</span>
                <h3 className="text-xl font-black uppercase text-neutral-950">SL BluUltra UV (High-Index &amp; Super-Hydrophobic Nano)</h3>
              </div>
              <span className="text-xs font-bold bg-red-600 text-white px-2.5 py-1 rounded-xs">Best Seller</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-neutral-700 leading-relaxed">
              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">16-Layer Optical Nanotechnology</h4>
                <p>
                  Our flagship clear lens utilizes high-refractive-index polymer (1.61/1.67) coated with a 16-layer stack. The outermost layer is an ultra-dense fluoropolymer matrix that creates a super-hydrophobic contact angle exceeding 115 degrees—higher than automotive ceramic coatings.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Self-Cleaning &amp; Anti-Static</h4>
                <ul className="space-y-1 list-disc pl-4">
                  <li><strong>Super-Hydrophobic:</strong> Moisture, sweat, and rainwater bead into tight droplets and slide off instantly.</li>
                  <li><strong>Oleophobic:</strong> Skin oils and cosmetic creams cannot adhere, preventing smeared fingerprints.</li>
                  <li><strong>Anti-Static Nano Layer:</strong> Neutralizes electrostatic charges so airborne lint and dust particles do not cling to the surface.</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Who Should Choose It?</h4>
                <p>
                  Anyone seeking the ultimate "effortless maintenance" experience. You clean your glasses 70% less often, enjoy razor-sharp optical contrast, and get a featherlight lens profile even for higher powers (up to &plusmn;8.00).
                </p>
              </div>
            </div>
          </div>

          {/* Subsection D: SL PhotoUV */}
          <div className="border border-amber-300 bg-amber-50/40 p-6 sm:p-8 rounded-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-800">TIER 4 &bull; +₹1,299</span>
                <h3 className="text-xl font-black uppercase text-neutral-950">SL PhotoUV (Gen 8 Light-Adaptive Transition)</h3>
              </div>
              <span className="text-xs font-bold bg-amber-600 text-white px-2.5 py-1 rounded-xs">Premium 2-in-1</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-neutral-700 leading-relaxed">
              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">How Gen 8 Transition Works</h4>
                <p>
                  Millions of photochromic organic dye molecules are distributed across the matrix. Under indoor artificial light, these molecules remain closed, allowing 95%+ of light through. When exposed to outdoor solar UV wavelengths, the molecular bonds instantly swivel open, absorbing visible light and darkening into a deep, polarized-like sunglass tint.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Indoor Clarity + Outdoor Protection</h4>
                <p>
                  Transitions in under 30 seconds outdoors. When you step back inside, the matrix re-closes, restoring transparent clarity in 2 to 3 minutes. Equipped with complete 100% UV400 solar shielding and blue-light filtration for computer work.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-neutral-950 uppercase text-xs">Who Should Choose It?</h4>
                <p>
                  Active commuters, golfers, drivers, and professionals who frequently move between indoors and outdoors and do not want the hassle of carrying separate prescription eyeglasses and prescription sunglasses.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 4: INDUSTRY COMPARISONS: ANTI-GLARE VS BLUE-CUT VS HYDROPHOBIC
           ========================================================================= */}
        <section id="industry-comparison" className="space-y-6 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 4 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              Industry Comparisons: Demystifying Optical Jargon &amp; Marketing Buzzwords
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Local optical shops often confuse customers with terms like "Mari Blue", "Crizal Class", "Blue Block", and "Green AR". Here is what those terms actually mean in real optical science.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="border border-neutral-200 p-6 rounded-xs bg-white space-y-3">
              <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center font-black text-neutral-900">
                01
              </div>
              <h3 className="font-black text-sm uppercase text-neutral-950">Dual-Coat Anti-Glare (Green AR)</h3>
              <p className="text-neutral-600 leading-relaxed">
                Traditional entry-level AR lenses show a subtle green reflex when tilted under a lamp. This indicates a multi-layer magnesium fluoride or titanium oxide coating optimized for 550nm green light (where the human eye is most sensitive). It excels at cancelling night reflections, but <strong>does not block high-frequency blue light</strong>.
              </p>
              <div className="pt-2 border-t border-neutral-100 text-[11px] font-bold text-neutral-700">
                Specslook Equivalent: <strong>SL Anti Glare (+₹299)</strong>
              </div>
            </div>

            <div className="border border-blue-200 p-6 rounded-xs bg-blue-50/20 space-y-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center font-black text-blue-900">
                02
              </div>
              <h3 className="font-black text-sm uppercase text-neutral-950">Blue-Cut / Blue-Blocker Lenses</h3>
              <p className="text-neutral-600 leading-relaxed">
                Blue-cut lenses show a faint violet-blue reflex on their surface because their top dielectric layers specifically reflect wavelengths between 400nm and 455nm. They dramatically reduce screen glare and dry eyes during prolonged computer sessions, though lower-end versions can exhibit a faint yellow cast.
              </p>
              <div className="pt-2 border-t border-blue-100 text-[11px] font-bold text-blue-950">
                Specslook Equivalent: <strong>SL BluPro UV (+₹499)</strong>
              </div>
            </div>

            <div className="border border-neutral-900 p-6 rounded-xs bg-neutral-50 space-y-3">
              <div className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center font-black">
                03
              </div>
              <h3 className="font-black text-sm uppercase text-neutral-950">Super-Hydrophobic ("Mari Blue" Class)</h3>
              <p className="text-neutral-600 leading-relaxed">
                Often branded by luxury optical labs as "Mari Blue" or premium hydrophobic grade, these lenses combine high-index monomer substrates with a low-reflectance neutral blue reflex and an ultra-slick fluorinated nano-seal. Water beads off at 115°+ angles, oil fingerprints wipe away with zero smears, and dust doesn’t stick.
              </p>
              <div className="pt-2 border-t border-neutral-200 text-[11px] font-bold text-neutral-950">
                Specslook Equivalent: <strong>SL BluUltra UV (+₹899)</strong>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 5: REFRACTIVE INDEX & LENS THICKNESS GUIDE
           ========================================================================= */}
        <section id="refractive-index" className="space-y-6 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 5 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              Refractive Index &amp; Lens Thickness: 1.56 vs. 1.61 vs. 1.67 High-Index
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Understanding refractive index is the key to preventing thick "Coke-bottle" edges, minimizing temple weight, and ensuring your glasses look sleek and proportionate in thin metal frames.
            </p>
          </div>

          {/* Visual Thickness Matrix */}
          <div className="border border-neutral-200 bg-white p-6 sm:p-8 rounded-xs space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              <div className="border border-neutral-200 p-5 rounded-xs space-y-2 bg-neutral-50/50">
                <div className="flex items-center justify-between">
                  <span className="font-black text-neutral-950 text-sm">1.56 Standard Index</span>
                  <span className="text-[10px] bg-neutral-200 text-neutral-800 font-bold px-2 py-0.5 rounded-xs">Standard Clarity</span>
                </div>
                <div className="h-4 bg-neutral-300 rounded-full w-full my-2 relative">
                  <span className="text-[9px] font-black absolute inset-0 flex items-center justify-center text-neutral-800">
                    BASELINE THICKNESS (100%)
                  </span>
                </div>
                <ul className="space-y-1 text-neutral-600 list-disc pl-4">
                  <li>Abbe Value: <strong>58 (Exceptional optical clarity)</strong></li>
                  <li>Edge Thickness: Standard profile</li>
                  <li>Ideal For: <strong>Plano (0.00) to &plusmn;2.00 SPH</strong></li>
                  <li>Frame Compatibility: Full-rim acetate and metal frames</li>
                </ul>
              </div>

              <div className="border border-neutral-200 p-5 rounded-xs space-y-2 bg-neutral-50/50">
                <div className="flex items-center justify-between">
                  <span className="font-black text-neutral-950 text-sm">1.61 High-Index Slim</span>
                  <span className="text-[10px] bg-blue-100 text-blue-900 font-bold px-2 py-0.5 rounded-xs">20% Thinner</span>
                </div>
                <div className="h-4 bg-blue-200 rounded-full w-4/5 my-2 relative">
                  <span className="text-[9px] font-black absolute inset-0 flex items-center justify-center text-blue-900">
                    20% SLIMMER PROFILE
                  </span>
                </div>
                <ul className="space-y-1 text-neutral-600 list-disc pl-4">
                  <li>Abbe Value: <strong>42 (High clarity &amp; high tensile strength)</strong></li>
                  <li>Edge Thickness: 20% thinner than 1.56</li>
                  <li>Ideal For: <strong>&plusmn;2.25 to &plusmn;4.50 SPH</strong></li>
                  <li>Frame Compatibility: Excellent for half-rim and wire frames</li>
                </ul>
              </div>

              <div className="border border-neutral-900 p-5 rounded-xs space-y-2 bg-neutral-50">
                <div className="flex items-center justify-between">
                  <span className="font-black text-neutral-950 text-sm">1.67 Ultra-Thin High-Index</span>
                  <span className="text-[10px] bg-red-600 text-white font-bold px-2 py-0.5 rounded-xs">35% Thinner</span>
                </div>
                <div className="h-4 bg-red-200 rounded-full w-3/5 my-2 relative">
                  <span className="text-[9px] font-black absolute inset-0 flex items-center justify-center text-red-950">
                    35% ULTRA-SLIM
                  </span>
                </div>
                <ul className="space-y-1 text-neutral-600 list-disc pl-4">
                  <li>Abbe Value: <strong>32 (Dense MR-7 optical resin)</strong></li>
                  <li>Edge Thickness: Up to 35% thinner, 30% lighter</li>
                  <li>Ideal For: <strong>&plusmn;4.50 to &plusmn;8.00+ SPH</strong></li>
                  <li>Frame Compatibility: Perfect for rimless titanium frames</li>
                </ul>
              </div>
            </div>

            {/* Prescription Power Guidance Table */}
            <div className="overflow-x-auto border-t border-neutral-200 pt-6">
              <h4 className="font-black text-sm uppercase text-neutral-950 mb-3">
                Recommended Lens Index by Prescription Sphere (SPH)
              </h4>
              <table className="w-full text-left text-xs border border-neutral-200">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-900 uppercase font-bold text-[10px]">
                    <th className="p-3 border-r border-neutral-200">Your Prescription (SPH)</th>
                    <th className="p-3 border-r border-neutral-200">Recommended Index</th>
                    <th className="p-3 border-r border-neutral-200">Specslook Package</th>
                    <th className="p-3">Why This Index Matters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  <tr>
                    <td className="p-3 font-bold border-r border-neutral-200">&plusmn;0.00 to &plusmn;2.00 D</td>
                    <td className="p-3 border-r border-neutral-200">1.56 Standard</td>
                    <td className="p-3 border-r border-neutral-200">SL Anti Glare / SL BluPro UV</td>
                    <td className="p-3 text-neutral-600">Low powers have minimal natural edge thickness; 1.56 offers high Abbe clarity.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold border-r border-neutral-200">&plusmn;2.25 to &plusmn;4.00 D</td>
                    <td className="p-3 border-r border-neutral-200">1.61 High-Index</td>
                    <td className="p-3 border-r border-neutral-200">SL BluUltra UV</td>
                    <td className="p-3 text-neutral-600">Reduces peripheral edge thickness so lenses fit flush inside thin titanium wires.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold border-r border-neutral-200">&plusmn;4.25 to &plusmn;8.00+ D</td>
                    <td className="p-3 border-r border-neutral-200">1.67 Ultra-Thin</td>
                    <td className="p-3 border-r border-neutral-200">SL BluUltra UV (Custom 1.67)</td>
                    <td className="p-3 text-neutral-600">Eliminates heavy lens bulge, reduces facial distortion, and ensures rimless safety.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 6: LENS CARE & LONGEVITY BEST PRACTICES
           ========================================================================= */}
        <section id="lens-care" className="space-y-6 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 6 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              Lens Care &amp; Longevity: Protecting Your Multi-Layer Nanocoatings
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Even diamond-hard anti-reflective coatings can be damaged by improper cleaning habits. Follow our laboratory care protocol to ensure your lenses stay scratch-free for years.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
            {/* The Right Way (DOs) */}
            <div className="border border-emerald-200 bg-emerald-50/20 p-6 rounded-xs space-y-4">
              <div className="flex items-center gap-2 text-emerald-800 font-black text-sm uppercase">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>The Correct Optical Cleaning Ritual</span>
              </div>
              <ul className="space-y-3 text-neutral-700">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-900 font-bold flex items-center justify-center shrink-0 text-[10px]">1</span>
                  <span><strong>Rinse under lukewarm tap water first:</strong> Always rinse under running water to flush away microscopic abrasive grit and dust before wiping.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-900 font-bold flex items-center justify-center shrink-0 text-[10px]">2</span>
                  <span><strong>Use pH-neutral lens spray or mild soap:</strong> A gentle droplet of lotion-free dish soap or certified optical cleaning solution safely dissolves facial oils.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-900 font-bold flex items-center justify-center shrink-0 text-[10px]">3</span>
                  <span><strong>Wipe with a clean microfiber cloth:</strong> Use only the high-density Specslook microfiber cloth provided in your case. Wash the cloth weekly with warm water.</span>
                </li>
              </ul>
            </div>

            {/* The Wrong Way (DON'Ts) */}
            <div className="border border-red-200 bg-red-50/20 p-6 rounded-xs space-y-4">
              <div className="flex items-center gap-2 text-red-800 font-black text-sm uppercase">
                <XCircle className="w-5 h-5 text-red-600" />
                <span>Habits That Destroy Lens Coatings</span>
              </div>
              <ul className="space-y-3 text-neutral-700">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-red-100 text-red-900 font-bold flex items-center justify-center shrink-0 text-[10px]">&times;</span>
                  <span><strong>Never wipe dry with shirt hems or tissues:</strong> Cotton fibers and wood-pulp paper towels contain microscopic abrasive grains that leave permanent swirl scratches.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-red-100 text-red-900 font-bold flex items-center justify-center shrink-0 text-[10px]">&times;</span>
                  <span><strong>Avoid household glass cleaners (Colin / Ammonia):</strong> Ammonia and alcohol degrade the adhesive bonding of multi-layer anti-reflective coatings, causing "crazing".</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-red-100 text-red-900 font-bold flex items-center justify-center shrink-0 text-[10px]">&times;</span>
                  <span><strong>Never leave glasses on a hot car dashboard:</strong> Temperatures inside an Indian car parked in the sun exceed 70°C, causing the plastic monomer to expand and crack the AR stack.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 7: COMPREHENSIVE 10-QUESTION OPTICAL FAQ ACCORDION
           ========================================================================= */}
        <section id="faq-section" className="space-y-6 scroll-mt-20">
          <div className="border-b border-neutral-200 pb-4">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest block">SECTION 7 OF 7</span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 mt-1">
              Frequently Asked Optical Questions: Expert Answers
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-3xl">
              Answers to the top 10 optical comparison and eyecare questions asked by our Indian customers and optometrist clients.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="border border-neutral-200 rounded-xs bg-white overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-neutral-50 transition-colors cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span className="font-extrabold text-xs sm:text-sm text-neutral-900 flex items-center gap-2.5">
                      <HelpCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{faq.q}</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-500 transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180 text-neutral-900' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="p-4 sm:p-5 pt-0 text-xs text-neutral-700 leading-relaxed border-t border-neutral-100 bg-neutral-50/50">
                      <p>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* =========================================================================
            BOTTOM CONVERSION BANNER (HOME EYE TEST LINK)
           ========================================================================= */}
        <section className="bg-neutral-950 text-white p-8 sm:p-12 rounded-xs border border-neutral-800 text-center space-y-5 relative overflow-hidden">
          <div className="inline-flex items-center gap-2 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-xs">
            <Sparkles className="w-3 h-3" />
            <span>SPECIAL DOORSTEP OPTICAL INITIATIVE</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white max-w-2xl mx-auto">
            Not Sure About Your Eye Power?
          </h2>

          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
            Avoid guessing your optical prescription. Book a comprehensive 14-point computerized eye exam by a certified master optometrist at your doorstep across Delhi NCR.
          </p>

          <div className="pt-2">
            <a
              href="/home/home-eyetest/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('home-eyetest');
              }}
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-black uppercase tracking-widest px-8 py-4 rounded-xs transition-colors shadow-lg cursor-pointer"
            >
              <span>Book an At-Home Eye Test for just ₹49 (90% OFF)</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <p className="text-[11px] text-neutral-400">
            Available in Delhi, Gurugram, Noida, Ghaziabad &amp; Faridabad &bull; 100+ Designer Frames Included for Home Trial
          </p>
        </section>

      </div>
    </article>
  );
};
