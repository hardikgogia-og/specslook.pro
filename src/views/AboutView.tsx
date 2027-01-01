import React, { useState } from 'react';
import {
  ShieldCheck,
  Award,
  Gem,
  ArrowRight,
  Check,
  Eye
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StoreLocatorForm } from '../components/StoreLocatorForm.tsx';
import { FactoryDirectSection } from '../components/FactoryDirectSection.tsx';

interface EditorialImageProps {
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  priority?: boolean;
}

const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  caption,
  aspectClass = 'aspect-4/3',
  priority = false
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="space-y-3">
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-neutral-900 border border-neutral-800`}>
        {!failed ? (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : undefined}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-neutral-900 to-neutral-950 text-neutral-400 p-6 text-center">
            <Eye className="w-7 h-7 text-red-500" />
            <span className="text-xs font-medium">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="text-xs text-neutral-400 leading-relaxed">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

const EVOLUTION_TIMELINE = [
  {
    marker: '1995',
    title: 'The Foundation',
    description:
      'In-house spectacles manufacturing begins under the leadership of Shivam Gogia.'
  },
  {
    marker: '1998',
    title: 'Specslook Is Established',
    description:
      'Specslook begins its journey as an eyewear brand.'
  },
  {
    marker: 'Growth',
    title: 'Expanding Horizons',
    description:
      'Evolution across manufacturing, eyewear retail, product innovation and global market opportunities.'
  },
  {
    marker: 'Today',
    title: 'The Next Generation',
    description:
      'Honey Gogia leads global management, taking Specslook towards AI-driven technology, innovative eye-care solutions and the future of eyewear.'
  }
];

const ACCESSIBILITY_PRINCIPLES = [
  {
    number: '01',
    title: 'Affordability',
    description:
      'Making quality eyewear and optical solutions accessible at competitive prices.'
  },
  {
    number: '02',
    title: 'Accessibility',
    description:
      'Bringing optical experiences and vision-care services closer to communities.'
  },
  {
    number: '03',
    title: 'Social Responsibility',
    description:
      'Encouraging charitable and socially conscious initiatives that help make vision care accessible to underserved communities.'
  }
];

const FLAGSHIP_STORES = [
  {
    code: 'SPECSLOOK SL1',
    format: 'Mini',
    name: 'Dreamz Mall, Gurugram',
    address: 'Dreamz Mall, Sector 4 / 7, Gurugram, Haryana - 122001',
    phone: '+91 83688 53448',
    hours: '10:30 AM – 9:30 PM'
  },
  {
    code: 'SPECSLOOK SL2',
    format: 'Boutique',
    name: 'Sec 5 Circle, Gurugram',
    address: 'Sec 5 Circle, Railway Road, Gurugram, Haryana - 122006',
    phone: '+91 83688 53448',
    hours: '10:30 AM – 9:30 PM'
  },
  {
    code: 'SPECSLOOK SL3',
    format: 'Boutique',
    name: 'Sector 85, Gurugram',
    address: 'Sector 85, Multi-Brand Boulevard, Gurugram, Haryana - 122004',
    phone: '+91 83688 53448',
    hours: '10:30 AM – 9:30 PM'
  },
  {
    code: 'SPECSLOOK SL4',
    format: 'Boutique',
    name: 'Sector 103, Gurugram',
    address: 'Sector 103, Dwarka Expressway Corridor, Gurugram, Haryana - 122006',
    phone: '+91 83688 53448',
    hours: '10:30 AM – 9:30 PM'
  },
  {
    code: 'SPECSLOOK SL5',
    format: 'Boutique',
    name: 'Sector 89, Gurugram',
    address: 'Sector 89, New Gurugram Commercial Hub, Gurugram, Haryana - 122505',
    phone: '+91 83688 53448',
    hours: '10:30 AM – 9:30 PM'
  }
];

export const AboutView: React.FC = () => {
  const { navigateTo } = useStore();

  return (
    <div className="bg-white min-h-screen text-neutral-900 font-sans">
      {/* Dark Editorial Hero — inspired by brand identity sheet */}
      <header className="bg-neutral-950 text-white pt-10 pb-20 sm:pt-14 sm:pb-24 px-4 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-6xl mx-auto space-y-10">
          {/* Unboxed top brand identity line */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-5">
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
              Specslook
            </span>
            <p className="text-xs font-medium text-neutral-400 tracking-wide">
              Manufacturing heritage 1995 &nbsp;&middot;&nbsp; Specslook established 1998
            </p>
          </div>

          {/* Primary Editorial Photograph */}
          <EditorialImage
            src="/assets/about/about_hero_editorial.webp"
            alt="Specslook monochrome editorial campaign portrait featuring architectural eyeglasses"
            aspectClass="aspect-16/9 sm:aspect-[21/9]"
            priority
          />

          {/* Hero Headline */}
          <div className="space-y-4 max-w-4xl">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] [text-wrap:balance]">
              <span className="block text-white">Three Decades of Vision.</span>
              <span className="block text-red-500 mt-1">A Future Without Limits.</span>
            </h1>
            <p className="text-base sm:text-lg text-neutral-300 leading-relaxed max-w-2xl">
              An established eyewear brand with manufacturing roots dating back to 1995, formally established as Specslook in 1998, and driven today by intellectual property, optical technology, and accessible vision care.
            </p>
          </div>

          {/* 4-Column / 2x2 Monumental Facts Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 pt-10 border-t border-neutral-800">
            <div className="space-y-2">
              <div className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tabular-nums tracking-tight leading-none">
                1995
              </div>
              <p className="text-sm text-neutral-400">Manufacturing heritage</p>
            </div>
            <div className="space-y-2">
              <div className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tabular-nums tracking-tight leading-none">
                1998
              </div>
              <p className="text-sm text-neutral-400">Specslook established</p>
            </div>
            <div className="space-y-2">
              <div className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tabular-nums tracking-tight leading-none">
                03
              </div>
              <p className="text-sm text-neutral-400">Registered patents</p>
            </div>
            <div className="space-y-2">
              <div className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tabular-nums tracking-tight leading-none">
                13
              </div>
              <p className="text-sm text-neutral-400">Patent applications</p>
            </div>
          </div>

          <p className="text-xs text-neutral-500 leading-relaxed max-w-3xl">
            Innovation with a purpose: vision for everyone. Manufacturing beginnings in 1995 are distinct from the 1998 establishment of the Specslook brand, and the 3 registered patents are distinct from the 13 pending patent applications.
          </p>
        </div>
      </header>

      <article>
        {/* SECTION: Engineering the Future of Vision (IP Showcase + Optical Tech) */}
        <section
          aria-labelledby="engineering-future-heading"
          className="bg-neutral-950 text-white py-20 lg:py-28 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-6xl mx-auto space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-500">
                    Innovation is in our DNA
                  </p>
                  <h2
                    id="engineering-future-heading"
                    className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]"
                  >
                    Not Just Following Innovation. Creating It.
                  </h2>
                </div>

                <div className="space-y-5 text-[15px] sm:text-base text-neutral-300 leading-[1.75] max-w-[60ch]">
                  <p>
                    At Specslook, innovation is more than a philosophy. It is a commitment to continuously explore, develop and advance the world of eyewear and vision care.
                  </p>
                  <p>
                    With 3 registered patents and 13 patent applications, our journey reflects a sustained focus on intellectual property, research, product development and technological possibilities.
                  </p>
                  <p>
                    From innovative eyewear concepts to next-generation eye-care solutions, we believe the future belongs to those who dare to think differently.
                  </p>
                  <p className="text-white font-medium">
                    Our ambition is to bring meaningful innovation closer to everyday people.
                  </p>
                </div>
              </div>

              {/* Premium Intellectual Property Numerical Showcase */}
              <div className="lg:col-span-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
                  <div className="border border-neutral-800 bg-neutral-900/70 rounded-xl p-8 sm:p-10 flex flex-col justify-between gap-8">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red-500">
                        Granted IP
                      </p>
                      <div className="text-6xl sm:text-7xl lg:text-8xl font-bold text-white tabular-nums tracking-tight leading-none">
                        03
                      </div>
                    </div>
                    <div className="border-t border-neutral-800 pt-5 space-y-1.5">
                      <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-white">
                        Registered Patents
                      </h3>
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        Formally registered intellectual property filings held within our portfolio.
                      </p>
                    </div>
                  </div>

                  <div className="border border-neutral-800 bg-neutral-900/40 rounded-xl p-8 sm:p-10 flex flex-col justify-between gap-8">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">
                        Pending Review
                      </p>
                      <div className="text-6xl sm:text-7xl lg:text-8xl font-bold text-white tabular-nums tracking-tight leading-none">
                        13
                      </div>
                    </div>
                    <div className="border-t border-neutral-800 pt-5 space-y-1.5">
                      <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-white">
                        Patent Applications
                      </h3>
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        Pending patent applications reflecting ongoing research and product development.
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-neutral-500 leading-relaxed border-t border-neutral-800 pt-4">
                  Intellectual property note: Specslook maintains a clear distinction between its 3 registered patents and 13 patent applications. These are separate classifications and are not presented as 16 registered patents.
                </p>
              </div>
            </div>

            {/* Featured Optical Lens Technologies: Honey Comb Lenses & Auto SpecPolar Technology */}
            <div className="border-t border-neutral-800 pt-14 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-500">
                    Optical Technologies
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                    Signature Lens Engineering
                  </h3>
                </div>
                <p className="text-sm text-neutral-400 max-w-md leading-relaxed">
                  Exploring advanced optical surfaces and adaptive lens comfort crafted for real-world lighting and everyday clarity.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                <div className="border border-neutral-800 bg-neutral-900/40 rounded-xl p-6 sm:p-7 flex flex-col gap-6">
                  <EditorialImage
                    src="/assets/about/about_honeycomb_lens.webp"
                    alt="Macro studio photograph of Honey Comb Lens showing subtle geometric micro-hexagonal structure"
                    aspectClass="aspect-4/3"
                  />
                  <div className="space-y-2.5 flex-1">
                    <p className="text-xs font-medium text-neutral-400">
                      Lens Engineering &nbsp;&middot;&nbsp; Optical Comfort
                    </p>
                    <h4 className="text-xl font-bold text-white tracking-tight">
                      Honey Comb Lenses
                    </h4>
                    <p className="text-sm text-neutral-300 leading-relaxed">
                      Designed around a fine micro-hexagonal honeycomb lens architecture, Specslook&rsquo;s Honey Comb Lenses focus on refined light diffusion, glare balance, and comfortable everyday visual clarity across demanding lighting conditions.
                    </p>
                  </div>
                </div>

                <div className="border border-neutral-800 bg-neutral-900/40 rounded-xl p-6 sm:p-7 flex flex-col gap-6">
                  <EditorialImage
                    src="/assets/about/about_autospecpolar_lens.webp"
                    alt="Titanium eyeglasses fitted with Auto SpecPolar photochromic polarized lenses transitioning from clear to deep photogrey"
                    aspectClass="aspect-4/3"
                  />
                  <div className="space-y-2.5 flex-1">
                    <p className="text-xs font-medium text-neutral-400">
                      Adaptive Solar Optics &nbsp;&middot;&nbsp; Photogrey
                    </p>
                    <h4 className="text-xl font-bold text-white tracking-tight">
                      Auto SpecPolar Technology
                    </h4>
                    <p className="text-sm text-neutral-300 leading-relaxed">
                      Our finest version of photogrey adaptive eyewear technology. Auto SpecPolar pairs seamless light-responsive tinting — clear indoors and rich neutral photogrey outdoors — with polarized glare reduction for effortless transition from studio to sunlight.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: Our Heritage */}
        <section
          aria-labelledby="our-heritage-heading"
          className="bg-white py-20 lg:py-24 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-red-600 uppercase tracking-[0.18em]">
                  Our Heritage
                </p>
                <h2
                  id="our-heritage-heading"
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 leading-tight [text-wrap:balance]"
                >
                  Three Decades of Vision. One Journey of Innovation.
                </h2>
              </div>

              <div className="space-y-5 text-[15px] sm:text-base text-neutral-700 leading-[1.75] max-w-[65ch]">
                <p className="font-semibold text-neutral-950 text-base sm:text-lg">
                  Every great vision has a beginning.
                </p>
                <p>
                  The journey began in 1995 under the leadership of Shivam Gogia, Director of the organisation, with in-house spectacles manufacturing. Built on craftsmanship, optical expertise and an understanding of the eyewear industry, those early foundations shaped the future of the business.
                </p>
                <p>
                  In 1998, Specslook was established as an eyewear brand, bringing together manufacturing experience, eyewear retail and a commitment to making quality optical solutions accessible.
                </p>
                <p>
                  What began with spectacles manufacturing gradually evolved into a broader eyewear business, expanding its products, retail presence and reach across global markets.
                </p>
                <p>
                  Today, Specslook represents the evolution of that journey – combining its heritage with contemporary eyewear innovation, modern retail experiences and a vision for the future of eye care.
                </p>
              </div>
            </div>

            <aside
              aria-label="Key Founding Milestones"
              className="lg:col-span-5 bg-neutral-50 border border-neutral-200 rounded-xl p-8 sm:p-10 space-y-8"
            >
              <div className="space-y-1 border-b border-neutral-200 pb-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  Archival Record
                </p>
                <p className="text-sm text-neutral-700 leading-relaxed">
                  Two distinct milestones define the organisation&rsquo;s origins.
                </p>
              </div>

              <div className="space-y-2.5 border-b border-neutral-200 pb-7">
                <div className="text-5xl font-bold text-neutral-950 tabular-nums tracking-tight leading-none">
                  1995
                </div>
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-red-600">
                  Manufacturing Foundation
                </div>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  In-house spectacles manufacturing begins under the leadership of Shivam Gogia, Director of the organisation.
                </p>
              </div>

              <div className="space-y-2.5 border-b border-neutral-200 pb-7">
                <div className="text-5xl font-bold text-neutral-950 tabular-nums tracking-tight leading-none">
                  1998
                </div>
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-red-600">
                  Brand Establishment
                </div>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Specslook is formally established as an eyewear brand, uniting manufacturing heritage with accessible eyewear retail.
                </p>
              </div>

              <p className="text-xs text-neutral-500 leading-relaxed">
                Specslook honours this progression faithfully — distinguishing the organisation&rsquo;s 1995 manufacturing beginnings from the 1998 establishment of the Specslook brand.
              </p>
            </aside>
          </div>
        </section>

        {/* SECTION: Factory-Direct Craftsmanship Gallery */}
        <FactoryDirectSection variant="gallery" />

        {/* SECTION: Our Leadership */}
        <section
          aria-labelledby="our-leadership-heading"
          className="bg-white pb-20 lg:pb-24 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-6xl mx-auto border-t border-neutral-200 pt-20 space-y-12">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold text-red-600 uppercase tracking-[0.18em]">
                Our Leadership
              </p>
              <h2
                id="our-leadership-heading"
                className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 leading-tight [text-wrap:balance]"
              >
                Built on Legacy. Led by the Future.
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-2xl">
                Continuity between the founding leadership that established the manufacturing foundation and the leadership guiding Specslook&rsquo;s global management today.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
              <div className="border border-neutral-200 bg-white rounded-xl p-8 sm:p-10 flex flex-col h-full">
                <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-neutral-500">
                      Founding Leadership
                    </p>
                    <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
                      Shivam Gogia
                    </h3>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-red-600">
                      Director of the Organisation
                    </p>
                  </div>
                  <div
                    aria-hidden="true"
                    className="w-12 h-12 shrink-0 rounded-lg border border-neutral-900 flex items-center justify-center text-sm font-bold tracking-wider text-neutral-950"
                  >
                    SG
                  </div>
                </div>

                <div className="pt-6 space-y-4 flex-1 flex flex-col justify-between">
                  <p className="text-[15px] text-neutral-700 leading-[1.75]">
                    Recognised for establishing the organisation&rsquo;s in-house spectacles manufacturing foundation in 1995 and leading the subsequent establishment of Specslook as an eyewear brand in 1998.
                  </p>
                  <p className="text-xs font-medium text-neutral-500 pt-5 border-t border-neutral-100">
                    1995 Manufacturing Foundation &nbsp;&middot;&nbsp; 1998 Brand Establishment
                  </p>
                </div>
              </div>

              <div className="border border-neutral-800 bg-neutral-950 text-white rounded-xl p-8 sm:p-10 flex flex-col h-full">
                <div className="flex items-start justify-between gap-4 border-b border-neutral-800 pb-6">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-neutral-400">
                      Present Leadership
                    </p>
                    <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                      Honey Gogia
                    </h3>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-red-500">
                      Global Management
                    </p>
                  </div>
                  <div
                    aria-hidden="true"
                    className="w-12 h-12 shrink-0 rounded-lg border border-neutral-700 flex items-center justify-center text-sm font-bold tracking-wider text-white"
                  >
                    HG
                  </div>
                </div>

                <div className="pt-6 space-y-4 flex-1 flex flex-col justify-between">
                  <p className="text-[15px] text-neutral-200 leading-[1.75]">
                    &ldquo;Building on the foundation established over decades, Honey Gogia now leads Specslook&rsquo;s global management and its next phase of evolution, focusing on innovative eyewear, AI-driven technology, intelligent vision-care solutions and expanding opportunities across international markets.&rdquo;
                  </p>
                  <p className="text-xs font-medium text-neutral-400 pt-5 border-t border-neutral-800">
                    Global Management &nbsp;&middot;&nbsp; Next Phase of Evolution
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: Our Evolution Timeline */}
        <section
          aria-labelledby="evolution-timeline-heading"
          className="bg-neutral-50 border-y border-neutral-200 py-20 lg:py-24 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold text-red-600 uppercase tracking-[0.18em]">
                Our Evolution Timeline
              </p>
              <h2
                id="evolution-timeline-heading"
                className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 leading-tight [text-wrap:balance]"
              >
                From Manufacturing Roots to Global Ambitions
              </h2>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
              {EVOLUTION_TIMELINE.map((step, index) => (
                <li
                  key={step.marker}
                  className="border-t border-neutral-900 pt-6 space-y-3.5 flex flex-col"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 tabular-nums leading-none">
                      {step.marker}
                    </span>
                    <span className="text-xs font-semibold text-neutral-400 tabular-nums">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-red-600">
                    {step.title}
                  </h3>
                  <p className="text-sm text-neutral-700 leading-relaxed">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* SECTION: Reimagining Eye Care */}
        <section
          aria-labelledby="reimagining-eyecare-heading"
          className="bg-neutral-950 text-white py-20 lg:py-28 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-6xl mx-auto space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-500">
                    Technology with a Human Purpose
                  </p>
                  <h2
                    id="reimagining-eyecare-heading"
                    className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]"
                  >
                    Next-Level Technology. Accessible to Everyone.
                  </h2>
                </div>

                <div className="space-y-5 text-[15px] sm:text-base text-neutral-300 leading-[1.75] max-w-[60ch]">
                  <p className="text-white font-medium">
                    We believe advanced eye care should not be a privilege reserved for a few.
                  </p>
                  <p>
                    Specslook is working towards a future where innovative technology, intelligent solutions and accessible optical experiences come together to make vision care more affordable and convenient.
                  </p>
                  <p>
                    Our direction includes exploring AI-driven technologies, smarter eye-care experiences, innovative optical solutions and technology-led accessibility.
                  </p>
                  <p>
                    Because technological progress matters most when it makes a meaningful difference in people&rsquo;s lives.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                <EditorialImage
                  src="/assets/about/about_eyecare_tech.webp"
                  alt="Modern computerized optical examination environment"
                  caption="Optical examination environments and digital vision-care direction."
                  aspectClass="aspect-4/3"
                />
                <EditorialImage
                  src="/assets/about/about_consultation_human.webp"
                  alt="Optometrist guiding an attentive eyewear consultation with a customer"
                  caption="Human-centred optical consultation and personalized frame fittings."
                  aspectClass="aspect-4/3"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-neutral-800 pt-10">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                  Operational Today
                </p>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  Specslook eyewear retail stores in Gurugram, prescription lenses, optical fittings, nationwide online ordering, and certified doorstep computerized home eye testing.
                </p>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red-500">
                  Future Developments &amp; Ambitions
                </p>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  AI-driven technologies, smarter digital vision-care interfaces, and next-generation intelligent optical solutions are active ambitions and developments under exploration — not represented as live operational services today.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: Our Commitment to Accessibility */}
        <section
          aria-labelledby="accessibility-commitment-heading"
          className="bg-white py-20 lg:py-24 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-6xl mx-auto space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
              <div className="lg:col-span-5 space-y-3">
                <p className="text-xs font-semibold text-red-600 uppercase tracking-[0.18em]">
                  Vision Care for Everyone
                </p>
                <h2
                  id="accessibility-commitment-heading"
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 leading-tight [text-wrap:balance]"
                >
                  Better Vision Should Never Be a Luxury.
                </h2>
              </div>

              <div className="lg:col-span-7 space-y-5 text-[15px] sm:text-base text-neutral-700 leading-[1.75] max-w-[65ch]">
                <p>
                  We believe access to quality eyewear and vision care should not be determined by economic circumstances.
                </p>
                <p>
                  At Specslook, our philosophy is rooted in combining quality, innovation and affordability. We strive to make reliable optical solutions accessible to a wider section of Indian society.
                </p>
                <p>
                  Through an affordability-first approach, accessible optical experiences and a commitment to socially responsible initiatives, we aim to make a difference beyond business.
                </p>
                <p className="font-semibold text-neutral-950">
                  Our belief is simple: everyone deserves the opportunity to see better.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-neutral-200">
              {ACCESSIBILITY_PRINCIPLES.map((item) => (
                <div key={item.number} className="space-y-3">
                  <span className="text-xs font-bold text-red-600 tabular-nums">
                    {item.number}.
                  </span>
                  <h3 className="text-lg font-bold text-neutral-950 tracking-tight uppercase">
                    {item.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-neutral-500 leading-relaxed max-w-3xl">
              Transparency commitment: Specslook only publishes documented social-impact initiatives. No unverified charitable projects, beneficiary counts, donation figures, or partnerships are claimed here.
            </p>
          </div>
        </section>

        {/* FINAL INNOVATION BRAND STATEMENT */}
        <section
          aria-labelledby="final-brand-statement-heading"
          className="bg-neutral-950 text-white py-20 lg:py-28 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-5xl mx-auto space-y-10">
            <div className="space-y-6 text-base sm:text-lg text-neutral-300 leading-[1.8] max-w-3xl">
              <p>
                From manufacturing beginnings in 1995 to the establishment of Specslook in 1998, and now with 3 registered patents and 13 patent applications, our journey has always been about looking beyond what exists today.
              </p>
              <p>
                We are building towards a future where innovation meets affordability, technology meets humanity and better vision becomes accessible to more people.
              </p>
            </div>

            <div className="border-t border-neutral-800 pt-10 space-y-8">
              <h2
                id="final-brand-statement-heading"
                className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] [text-wrap:balance]"
              >
                <span className="block text-white">Inventing Better Possibilities.</span>
                <span className="block text-red-500 mt-1">Making Better Vision Accessible.</span>
              </h2>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={() => navigateTo('shop')}
                  className="px-7 py-3.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span>Explore The Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigateTo('stores')}
                  className="px-7 py-3.5 border border-neutral-700 hover:border-white text-white text-xs font-bold uppercase tracking-[0.14em] rounded-lg transition-colors cursor-pointer"
                >
                  Visit Our Stores
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Material Craftsmanship & Flagship Locations */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-20">
          <section className="bg-neutral-50 border border-neutral-200 rounded-xl p-8 sm:p-12 space-y-10">
            <div className="max-w-3xl space-y-2.5">
              <p className="text-xs font-semibold text-red-600 uppercase tracking-[0.18em]">
                Material Engineering
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 [text-wrap:balance]">
                Craftsmanship Built Into Every Frame
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Grounded in optical manufacturing expertise, our eyewear collections unite durable materials, comfort-led balance, and dependable visual clarity.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white p-6 border border-neutral-200 rounded-lg space-y-3.5">
                <div className="w-10 h-10 rounded-lg bg-neutral-950 text-white flex items-center justify-center">
                  <Gem className="w-4 h-4 text-red-500" />
                </div>
                <h3 className="font-bold text-sm text-neutral-950 tracking-tight">
                  Mazzucchelli Cellulose Acetate
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Extracted from organic cotton flock and sustainable European wood pulp, offering rich tonal depth and comfortable, hypoallergenic wear.
                </p>
                <ul className="text-[11px] text-neutral-500 space-y-1.5 pt-3 border-t border-neutral-100">
                  <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-red-600 shrink-0" /> 72-Hour Birchwood Barrel Tumbling</li>
                  <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-red-600 shrink-0" /> Hand-Formable Temple Cores</li>
                </ul>
              </div>

              <div className="bg-white p-6 border border-neutral-200 rounded-lg space-y-3.5">
                <div className="w-10 h-10 rounded-lg bg-neutral-950 text-white flex items-center justify-center">
                  <Award className="w-4 h-4 text-red-500" />
                </div>
                <h3 className="font-bold text-sm text-neutral-950 tracking-tight">
                  Japanese Beta-Titanium
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Lightweight aerospace-grade alloys deliver lasting tensile strength, flexural comfort, and resistance against corrosion from everyday wear.
                </p>
                <ul className="text-[11px] text-neutral-500 space-y-1.5 pt-3 border-t border-neutral-100">
                  <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-red-600 shrink-0" /> Screw-Locked 5-Barrel Hinges</li>
                  <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-red-600 shrink-0" /> Soft Silicone Nosepads</li>
                </ul>
              </div>

              <div className="bg-white p-6 border border-neutral-200 rounded-lg space-y-3.5">
                <div className="w-10 h-10 rounded-lg bg-neutral-950 text-white flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-red-500" />
                </div>
                <h3 className="font-bold text-sm text-neutral-950 tracking-tight">
                  SpecPolar™ UV400 Polarized Optics
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Solar lenses engineered with polarization films to cut road and water glare, paired with anti-reflective coatings and UV400 protection.
                </p>
                <ul className="text-[11px] text-neutral-500 space-y-1.5 pt-3 border-t border-neutral-100">
                  <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-red-600 shrink-0" /> High-Contrast Polarized Clarity</li>
                  <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-red-600 shrink-0" /> Scratch-Resistant Surface Coating</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Gurugram Retail Presence */}
          <section className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-red-600 uppercase tracking-[0.18em]">
                  Retail Presence &nbsp;&middot;&nbsp; Gurugram
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
                  Experience Specslook In Person
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-neutral-600 max-w-md leading-relaxed">
                Visit our 5 dedicated optical locations across Gurugram for computerized eye tests, frame profiling, and personalized optical fittings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FLAGSHIP_STORES.map((store) => (
                <div
                  key={store.code}
                  className="p-6 bg-white border border-neutral-200 rounded-lg space-y-2.5 hover:border-neutral-900 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs font-bold tracking-wide text-neutral-950">
                      {store.code}
                    </span>
                    <span className="text-[11px] font-medium text-neutral-500">
                      {store.format}
                    </span>
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wide text-red-600">
                    {store.name}
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">{store.address}</p>
                  <div className="text-[11px] text-neutral-700 pt-3 border-t border-neutral-100 font-medium">
                    {store.phone} &nbsp;&middot;&nbsp; {store.hours}
                  </div>
                </div>
              ))}

              <div className="p-6 bg-neutral-950 text-white border border-neutral-800 rounded-lg flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red-500">
                    Nationwide Access
                  </p>
                  <h3 className="text-lg font-bold text-white tracking-tight">
                    Live Outside Gurugram?
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Enjoy complimentary express shipping across India, easy eligible returns, and certified optical support online.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('stores')}
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-2.5 text-xs font-bold uppercase tracking-[0.14em] rounded-lg transition-colors cursor-pointer"
                >
                  View Store Directory
                </button>
              </div>
            </div>
          </section>

          <section>
            <StoreLocatorForm variant="dark" />
          </section>

          <section className="bg-neutral-950 text-white rounded-xl p-8 sm:p-12 space-y-8">
            <div className="max-w-3xl space-y-2">
              <p className="text-xs font-semibold text-red-500 uppercase tracking-[0.18em]">
                The Specslook Standard
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Commitment Beyond Every Frame
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="border border-neutral-800 rounded-lg p-5 space-y-2 bg-neutral-900/50">
                <div className="text-red-500 font-bold text-xs uppercase tracking-wider">01. Easy Returns</div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Eligible unused frames can be requested for return within 7 days, subject to physical quality verification and final Specslook team approval.
                </p>
              </div>

              <div className="border border-neutral-800 rounded-lg p-5 space-y-2 bg-neutral-900/50">
                <div className="text-red-500 font-bold text-xs uppercase tracking-wider">02. Express Delivery</div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Complimentary insured express shipping on qualifying orders across India, paired with encrypted online checkout.
                </p>
              </div>

              <div className="border border-neutral-800 rounded-lg p-5 space-y-2 bg-neutral-900/50">
                <div className="text-red-500 font-bold text-xs uppercase tracking-wider">03. Store Maintenance</div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Visit any Specslook boutique for complimentary lens cleaning, frame realignment, and screw tightening.
                </p>
              </div>

              <div className="border border-neutral-800 rounded-lg p-5 space-y-2 bg-neutral-900/50">
                <div className="text-red-500 font-bold text-xs uppercase tracking-wider">04. Optical Accuracy</div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Precision lens edging and prescription verification overseen by qualified optical professionals.
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-neutral-400">
                Manufacturing heritage 1995 &nbsp;&middot;&nbsp; Specslook established 1998 &nbsp;&middot;&nbsp; 3 registered patents &nbsp;&middot;&nbsp; 13 patent applications. Follow{' '}
                <a
                  href="https://instagram.com/specslookeyewear"
                  target="_blank"
                  rel="noreferrer"
                  className="text-red-500 underline font-semibold"
                >
                  @specslookeyewear
                </a>
              </div>
            </div>
          </section>
        </div>
      </article>
    </div>
  );
};
