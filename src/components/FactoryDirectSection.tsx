import React, { useState } from 'react';
import { ArrowRight, Check, Factory, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

import factoryFloorImg from '../assets/images/specslook_factory_floor_1798816394622.jpg';
import framePolishingImg from '../assets/images/specslook_frame_polishing_1798816395268.jpg';
import lensEdgingImg from '../assets/images/specslook_lens_edging_1798816396835.jpg';
import qcInspectionImg from '../assets/images/specslook_qc_inspection_1798816395104.jpg';

export interface FactoryGalleryItem {
  src: string;
  alt: string;
  stage: string;
  title: string;
  caption: string;
  aspectClass: string;
}

export const FACTORY_GALLERY_ITEMS: FactoryGalleryItem[] = [
  {
    src: factoryFloorImg,
    alt: 'Specslook eyewear manufacturing workshop floor with precision milling and optical crafting benches',
    stage: '01',
    title: 'In-House Manufacturing Workshop',
    caption: 'Precision CNC milling, frame assembly, and dedicated crafting benches rooted in our 1995 manufacturing heritage.',
    aspectClass: 'aspect-16/9'
  },
  {
    src: framePolishingImg,
    alt: 'Skilled optical craftsman hand-polishing an acetate eyeglass frame on a cotton buffing wheel',
    stage: '02',
    title: 'Hand-Polished Finishing',
    caption: 'Every acetate silhouette is hand-finished on cotton buffing wheels for smooth bevels and lasting tonal depth.',
    aspectClass: 'aspect-4/3'
  },
  {
    src: lensEdgingImg,
    alt: 'Optical technician inspecting a clear prescription lens beside an automated precision edging station',
    stage: '03',
    title: 'Precision Lens Edging & Lab Checks',
    caption: 'Anti-reflective and prescription lenses are carefully edged and inspected under focused optical task lighting.',
    aspectClass: 'aspect-4/3'
  },
  {
    src: qcInspectionImg,
    alt: 'Final quality-control inspection bench checking finished eyeglasses and clip-on frames with a vernier caliper',
    stage: '04',
    title: 'Final Quality-Control Inspection',
    caption: 'Hinge alignment, bridge symmetry, and dimensions are caliper-checked before every frame leaves for delivery.',
    aspectClass: 'aspect-4/3'
  }
];

interface SafeFactoryImageProps {
  src: string;
  alt: string;
  className?: string;
}

const SafeFactoryImage: React.FC<SafeFactoryImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-neutral-900 text-neutral-400 p-4 text-center ${className}`}>
        <Factory className="w-6 h-6 text-red-500" />
        <span className="text-[11px] font-medium max-w-[20ch] leading-snug">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover object-center ${className}`}
    />
  );
};

interface FactoryDirectSectionProps {
  variant?: 'full' | 'gallery' | 'compact' | 'checkout' | 'shop';
  className?: string;
}

export const FactoryDirectSection: React.FC<FactoryDirectSectionProps> = ({
  variant = 'full',
  className = ''
}) => {
  const { navigateTo } = useStore();

  if (variant === 'checkout') {
    return (
      <div className={`border border-neutral-200 bg-neutral-50 rounded-xs p-3.5 flex items-center gap-3 ${className}`}>
        <div className="w-12 h-12 rounded-xs overflow-hidden bg-neutral-900 shrink-0 border border-neutral-200">
          <SafeFactoryImage src={qcInspectionImg} alt="Specslook quality inspection bench" />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-950">
            Factory-Direct Craftsmanship
          </p>
          <p className="text-[11px] text-neutral-600 leading-snug">
            Direct from our 1995 manufacturing heritage with no distributor markups — every pair is inspected before dispatch.
          </p>
        </div>
      </div>
    );
  }

  if (variant === 'shop') {
    return (
      <div className={`bg-neutral-950 text-white rounded-xs border border-neutral-800 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 ${className}`}>
        <div className="flex items-center gap-4 min-w-0">
          <div className="hidden sm:block w-24 aspect-4/3 rounded-xs overflow-hidden bg-neutral-900 border border-neutral-800 shrink-0">
            <SafeFactoryImage src={factoryFloorImg} alt="Specslook eyewear manufacturing workshop" />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-red-500">
              Factory-Direct Pricing
            </p>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Why are premium Specslook frames priced honestly?
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed max-w-2xl">
              No importers, wholesale brokers, or luxury licensing fees. Built from our 1995 manufacturing roots and delivered directly from workshop to your eyes.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigateTo('about')}
          className="shrink-0 text-xs font-bold uppercase tracking-[0.12em] text-white border border-neutral-700 hover:border-white px-4 py-2.5 rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <span>See Our Factory</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <section
        aria-labelledby="pdp-factory-direct-heading"
        className={`border border-neutral-200 bg-neutral-50 rounded-xs overflow-hidden ${className}`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 grid grid-cols-2 gap-px bg-neutral-200">
            <div className="aspect-4/3 md:aspect-auto md:h-full bg-neutral-900 overflow-hidden">
              <SafeFactoryImage src={framePolishingImg} alt="Hand-polishing Specslook acetate frame" />
            </div>
            <div className="aspect-4/3 md:aspect-auto md:h-full bg-neutral-900 overflow-hidden">
              <SafeFactoryImage src={qcInspectionImg} alt="Final caliper quality check on finished frames" />
            </div>
          </div>

          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-red-600">
                Factory-Direct Craftsmanship
              </p>
              <h3
                id="pdp-factory-direct-heading"
                className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 leading-tight [text-wrap:balance]"
              >
                Premium eyewear without retail middleman markups.
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-[60ch]">
                Grounded in in-house spectacles manufacturing since <strong className="text-neutral-900 tabular-nums">1995</strong>, we bypass importers, wholesale distributors, and brand licensing fees — putting your money into frame materials, optical clarity, and precision finishing rather than retail markups.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-neutral-200 text-xs">
              <div className="flex items-start gap-2 text-neutral-500">
                <X className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                <span>No licensing fees or distributor layers</span>
              </div>
              <div className="flex items-start gap-2 text-neutral-900 font-medium">
                <Check className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                <span>Workshop-checked &amp; shipped direct</span>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => navigateTo('about')}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-neutral-950 hover:text-red-600 transition-colors cursor-pointer"
              >
                <span>Explore Our Manufacturing Story</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'gallery') {
    const [lead, ...stages] = FACTORY_GALLERY_ITEMS;
    return (
      <section
        aria-labelledby="about-factory-direct-heading"
        className={`bg-neutral-950 text-white py-20 lg:py-24 px-4 sm:px-6 lg:px-8 border-y border-neutral-800 ${className}`}
      >
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-500">
                Factory-Direct Craftsmanship
              </p>
              <h2
                id="about-factory-direct-heading"
                className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]"
              >
                Direct From the Workshop. Priced Honestly for Everyone.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm sm:text-[15px] text-neutral-300 leading-relaxed">
                With manufacturing roots beginning in <span className="text-white font-semibold tabular-nums">1995</span>, Specslook eliminates unnecessary retail intermediaries — distributors, importers, and licensing markups — so quality optical eyewear stays genuinely accessible.
              </p>
            </div>
          </div>

          <figure className="space-y-3">
            <div className="aspect-16/9 sm:aspect-[21/9] w-full overflow-hidden rounded-xl bg-neutral-900 border border-neutral-800">
              <SafeFactoryImage src={lead.src} alt={lead.alt} />
            </div>
            <figcaption className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-xs text-neutral-400">
              <span className="font-semibold text-white">
                <span className="text-red-500 tabular-nums mr-2">{lead.stage}.</span>
                {lead.title}
              </span>
              <span className="max-w-2xl">{lead.caption}</span>
            </figcaption>
          </figure>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stages.map((item) => (
              <figure key={item.stage} className="space-y-3">
                <div className="aspect-4/3 w-full overflow-hidden rounded-xl bg-neutral-900 border border-neutral-800">
                  <SafeFactoryImage src={item.src} alt={item.alt} />
                </div>
                <figcaption className="space-y-1">
                  <p className="text-sm font-bold text-white tracking-tight">
                    <span className="text-red-500 text-xs tabular-nums mr-2">{item.stage}.</span>
                    {item.title}
                  </p>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {item.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-neutral-800">
            <div className="border border-neutral-800 bg-neutral-900/40 rounded-xl p-6 sm:p-8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
                Traditional Eyewear Supply Chain
              </p>
              <ul className="space-y-2.5 text-sm text-neutral-400">
                <li className="flex items-start gap-2.5"><X className="w-4 h-4 text-neutral-600 shrink-0 mt-0.5" /> External contract factories and brand licensing fees</li>
                <li className="flex items-start gap-2.5"><X className="w-4 h-4 text-neutral-600 shrink-0 mt-0.5" /> Importers, brokers, and regional wholesale distributors</li>
                <li className="flex items-start gap-2.5"><X className="w-4 h-4 text-neutral-600 shrink-0 mt-0.5" /> Stacked retail margins passed directly onto the buyer</li>
              </ul>
            </div>

            <div className="border border-red-600/40 bg-neutral-900/70 rounded-xl p-6 sm:p-8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red-500">
                The Specslook Factory-Direct Model
              </p>
              <ul className="space-y-2.5 text-sm text-neutral-200">
                <li className="flex items-start gap-2.5"><Check className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /> Built on in-house spectacles manufacturing heritage since 1995</li>
                <li className="flex items-start gap-2.5"><Check className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /> Direct optical inspection, lens edging, and hinge calibration</li>
                <li className="flex items-start gap-2.5"><Check className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /> Honest direct-to-customer pricing across online &amp; own stores</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Default: variant="full" (Homepage conversion showcase)
  const [lead, ...stages] = FACTORY_GALLERY_ITEMS;
  return (
    <section
      aria-labelledby="home-factory-direct-heading"
      className={`bg-white py-16 sm:py-20 border-b border-neutral-200 ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">
              Factory-Direct Craftsmanship
            </p>
            <h2
              id="home-factory-direct-heading"
              className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 leading-[1.12] [text-wrap:balance]"
            >
              Why Specslook Costs Far Less Without Compromising Quality.
            </h2>
          </div>
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm text-neutral-600 leading-relaxed">
              Our manufacturing roots began in <strong className="text-neutral-950 tabular-nums">1995</strong> — three years before Specslook launched as a brand in <strong className="text-neutral-950 tabular-nums">1998</strong>. By going straight from workshop crafting to your eyes, we cut out retail middlemen so you pay for eyewear craftsmanship, not markups.
            </p>
          </div>
        </div>

        {/* Photographic Evidence Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <figure className="lg:col-span-7 flex flex-col gap-2.5">
            <div className="aspect-16/9 lg:flex-1 lg:min-h-[340px] w-full overflow-hidden rounded-xs bg-neutral-900 border border-neutral-200">
              <SafeFactoryImage src={lead.src} alt={lead.alt} />
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-neutral-600">
              <span className="font-bold text-neutral-950">
                <span className="text-red-600 tabular-nums mr-1.5">{lead.stage}.</span>
                {lead.title}
              </span>
              <span className="text-neutral-500">In-house manufacturing heritage since 1995</span>
            </figcaption>
          </figure>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-5">
            {stages.map((item) => (
              <div
                key={item.stage}
                className="flex flex-col sm:flex-col lg:flex-row gap-3.5 items-stretch border border-neutral-200 bg-neutral-50 rounded-xs p-3"
              >
                <div className="w-full lg:w-36 aspect-4/3 shrink-0 overflow-hidden rounded-xs bg-neutral-900 border border-neutral-200">
                  <SafeFactoryImage src={item.src} alt={item.alt} />
                </div>
                <div className="min-w-0 flex flex-col justify-center space-y-1">
                  <p className="text-xs font-bold text-neutral-950 tracking-tight">
                    <span className="text-red-600 tabular-nums mr-1.5">{item.stage}.</span>
                    {item.title}
                  </p>
                  <p className="text-[11px] text-neutral-600 leading-relaxed">
                    {item.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Transparent Value Chain Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-neutral-200 rounded-xs overflow-hidden">
          <div className="bg-neutral-50 p-6 sm:p-8 space-y-4 border-b md:border-b-0 md:border-r border-neutral-200">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
                Traditional Optical Retail
              </p>
              <span className="text-[11px] font-semibold text-neutral-500">Multiple Markups</span>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Before reaching the display shelf, a conventional frame passes through several paid hands:
            </p>
            <div className="flex flex-wrap items-center gap-y-2 gap-x-2 text-xs font-medium text-neutral-500 pt-1">
              <span>Factory</span>
              <span className="text-neutral-300">&rarr;</span>
              <span>Brand Licensing</span>
              <span className="text-neutral-300">&rarr;</span>
              <span>Importer</span>
              <span className="text-neutral-300">&rarr;</span>
              <span>Distributor</span>
              <span className="text-neutral-300">&rarr;</span>
              <span className="text-neutral-800 font-semibold">High Retail Price</span>
            </div>
          </div>

          <div className="bg-neutral-950 text-white p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-500">
                Specslook Factory-Direct
              </p>
              <span className="text-[11px] font-semibold text-emerald-400">Zero Middlemen</span>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              Direct production roots and self-run retail let us keep durable materials genuinely affordable:
            </p>
            <div className="flex flex-wrap items-center gap-y-2 gap-x-2 text-xs font-semibold text-white pt-1">
              <span>In-House Roots (1995)</span>
              <span className="text-red-500">&rarr;</span>
              <span>Quality Control</span>
              <span className="text-red-500">&rarr;</span>
              <span className="text-emerald-400">Direct Honest Price</span>
            </div>
          </div>
        </div>

        {/* Action row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-neutral-500 max-w-xl leading-relaxed">
            Manufacturing heritage 1995 &nbsp;&middot;&nbsp; Specslook established 1998 &nbsp;&middot;&nbsp; <span className="tabular-nums">3</span> registered patents &nbsp;&middot;&nbsp; <span className="tabular-nums">13</span> patent applications.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="px-5 py-3 border border-neutral-900 text-neutral-950 hover:bg-neutral-950 hover:text-white text-xs font-bold uppercase tracking-[0.14em] rounded-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <span>See Our Story &amp; Factory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('shop')}
              className="px-5 py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-xs transition-colors cursor-pointer"
            >
              Shop Factory-Direct
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
