import type { Product, StoreLocation } from '../types.ts';
import { resolvePublicImageUrl } from './merchantFeed.ts';
import { LENS_GUIDE_FAQS, LENS_GUIDE_META, buildLensGuideSchemas } from '../data/lensGuideFaqs.ts';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';
import { initialStores } from '../data/seedData.ts';

const SITE_DOMAIN = 'https://www.specslook.com';
const LOGO_URL = `${SITE_DOMAIN}/shop-logopng.png`;

/**
 * Safely replaces the entire <div id="root">...</div> container using balanced tag depth
 * so nested <div> elements inside prerendered HTML never leak outside #root.
 */
export function replaceRootContainer(html: string, innerHtml: string): string {
  const rootMatch = /<div\s+id=["']root["']\s*>/i.exec(html);
  if (!rootMatch) return html;

  const openStart = rootMatch.index;
  const contentStart = openStart + rootMatch[0].length;
  const tagRegex = /<\/?div\b[^>]*>/gi;
  tagRegex.lastIndex = contentStart;

  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    if (match[0].startsWith('</')) {
      depth--;
      if (depth === 0) {
        return `${html.slice(0, openStart)}<div id="root">${innerHtml}</div>${html.slice(match.index + match[0].length)}`;
      }
    } else if (!match[0].endsWith('/>')) {
      depth++;
    }
  }

  return html;
}

export interface CategoryPageConfig {
  categoryKey: string;
  slug: string;
  canonicalPath: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  breadcrumbName: string;
  filterFn: (p: Product) => boolean;
}

export const CATEGORY_CONFIGS: Record<string, CategoryPageConfig> = {
  eyeglasses: {
    categoryKey: 'eyeglasses',
    slug: 'eyeglasses',
    canonicalPath: '/product-category/eyeglasses/',
    title: 'Designer Eyeglasses & Optical Frames | Specslook',
    description: 'Shop handcrafted luxury eyeglasses, Japanese titanium frames, cat-eye spectacles, and blue-light lenses for men, women, and kids with doorstep eye test.',
    h1: 'Handcrafted Eyeglasses & Precision Optical Frames',
    intro: 'Engineered for exceptional clarity and featherlight comfort. Explore bespoke optical frames crafted with aerospace-grade Japanese titanium, Italian acetate, and anti-reflective blue-light protection.',
    breadcrumbName: 'Eyeglasses',
    filterFn: (p: Product) => p.category?.toLowerCase() === 'eyeglasses'
  },
  sunglasses: {
    categoryKey: 'sunglasses',
    slug: 'sunglasses',
    canonicalPath: '/product-category/sunglasses/',
    title: 'Designer Sunglasses, Polarized Shades & Aviators | Specslook',
    description: 'Explore luxury aviator sunglasses, classic wayfarers, and hexagonal polarized shades with 100% UV400 protection. Premium frames with doorstep home try-on.',
    h1: 'Designer Sunglasses & Polarized Shades',
    intro: 'Iconic silhouettes engineered with SpecPolar™ polarized lenses and 100% UV400 protection. From timeless aviators to bold wayfarers, discover luxury sunglasses built to stand out in the sun.',
    breadcrumbName: 'Shades & Sunglasses',
    filterFn: (p: Product) => p.category?.toLowerCase() === 'sunglasses'
  },
  'eyewear-men': {
    categoryKey: 'eyewear-men',
    slug: 'eyewear/meneyewear',
    canonicalPath: '/product-category/eyewear/meneyewear/',
    title: "Men's Eyeglasses & Executive Optical Frames | Specslook",
    description: "Shop handcrafted men's spectacles, titanium browlines, and classic rectangular optical frames with prescription lenses and home eye testing.",
    h1: "Men's Designer Eyeglasses & Executive Frames",
    intro: "Distinguished eyewear crafted for modern professionals. Explore ultralight titanium, classic wayfarer, and browline silhouettes.",
    breadcrumbName: "Men's Eyeglasses",
    filterFn: (p: Product) => p.category?.toLowerCase() === 'eyeglasses' && (p.specifications?.gender === 'Men' || p.specifications?.gender === 'Unisex')
  },
  'eyewear-women': {
    categoryKey: 'eyewear-women',
    slug: 'eyewear/womeneyewear',
    canonicalPath: '/product-category/eyewear/womeneyewear/',
    title: "Women's Eyewear & Designer Frames | Specslook",
    description: "Shop exquisite women's eyeglasses, cat-eye frames, round spectacles, and champagne crystal opticals with premium prescription lenses.",
    h1: "Women's Designer Eyeglasses & Fashion Frames",
    intro: "Refined, featherweight optical frames designed to flatter every face shape. Featuring feminine cat-eye, champagne crystal, and rose gold accents.",
    breadcrumbName: "Women's Eyeglasses",
    filterFn: (p: Product) => p.category?.toLowerCase() === 'eyeglasses' && (p.specifications?.gender === 'Women' || p.specifications?.gender === 'Unisex')
  },
  'eyewear-kids': {
    categoryKey: 'eyewear-kids',
    slug: 'eyewear/kidseyewear',
    canonicalPath: '/product-category/eyewear/kidseyewear/',
    title: "Kids' Eyeglasses & Flexible TR90 Frames | Specslook",
    description: "Shop shatterproof kids' spectacles, flexible TR90 study glasses, and blue-light screen protective eyeglasses with anti-slip silicone ear-grips.",
    h1: "Kids' Flexible Eyeglasses & Study Frames",
    intro: "Bendy, unbreakable TR90 optical frames built for active young learners with certified blue-light filter lenses.",
    breadcrumbName: "Kids' Eyeglasses",
    filterFn: (p: Product) => p.category?.toLowerCase() === 'eyeglasses' && p.specifications?.gender === 'Kids'
  },
  'sunglasses-men': {
    categoryKey: 'sunglasses-men',
    slug: 'sunglasses/men',
    canonicalPath: '/product-category/sunglasses/men/',
    title: "Men's Sunglasses & Polarized Aviator Shades | Specslook",
    description: "Shop masculine aviator sunglasses, square shades, matte black wayfarers, and polarized driving glasses with UV400 defense.",
    h1: "Men's Polarized Sunglasses & Pilot Shades",
    intro: "Engineered for road, sky, and sea. Rugged polarized lenses with anti-glare coatings and timeless masculine styling.",
    breadcrumbName: "Men's Sunglasses",
    filterFn: (p: Product) => p.category?.toLowerCase() === 'sunglasses' && (p.specifications?.gender === 'Men' || p.specifications?.gender === 'Unisex')
  },
  'sunglasses-women': {
    categoryKey: 'sunglasses-women',
    slug: 'sunglasses/women',
    canonicalPath: '/product-category/sunglasses/women/',
    title: "Women's Sunglasses & Glamour Butterfly Shades | Specslook",
    description: "Shop oversized butterfly sunglasses, hexagonal rose gold shades, and gradient polarized women's eyewear with 100% UV400 protection.",
    h1: "Women's Designer Sunglasses & Fashion Shades",
    intro: "Statement sunglasses crafted with luxury metalwork, gradient tint lenses, and glamorous oversized profiles.",
    breadcrumbName: "Women's Sunglasses",
    filterFn: (p: Product) => p.category?.toLowerCase() === 'sunglasses' && (p.specifications?.gender === 'Women' || p.specifications?.gender === 'Unisex')
  },
  'sunglasses-kids': {
    categoryKey: 'sunglasses-kids',
    slug: 'sunglasses/kids',
    canonicalPath: '/product-category/sunglasses/kids/',
    title: "Kids' Sunglasses & UV400 Beach Shades | Specslook",
    description: "Shop shatterproof polarized sunglasses for children, junior aviator shades, and colorful beach wayfarers with full UV400 eye safety.",
    h1: "Kids' UV400 Polarized Sunglasses",
    intro: "Certified 100% UV protection and glare elimination for developing eyes in impact-resistant, kid-friendly materials.",
    breadcrumbName: "Kids' Sunglasses",
    filterFn: (p: Product) => p.category?.toLowerCase() === 'sunglasses' && p.specifications?.gender === 'Kids'
  },
  attachments: {
    categoryKey: 'attachments',
    slug: 'attachments',
    canonicalPath: '/product-category/attachments/',
    title: 'Magnetic Clip-On Eyeglasses & Polarized Attachments | Specslook',
    description: 'Explore 6-in-1 magnetic clip-on frames and polarized clip-on sunglass attachments for optical eyeglasses. Convert clear frames into dark sunglasses instantly.',
    h1: 'Magnetic Clip-On Glasses & Optical Attachments',
    intro: 'Innovative 2-in-1 and 6-in-1 optical frames featuring seamless magnetic polarized attachments for instant sunglass transformation.',
    breadcrumbName: 'Attachments & Clip-Ons',
    filterFn: (p: Product) => (p.category || '').toLowerCase() === 'attachments' || (p.name || '').toLowerCase().includes('clip-on')
  },
  polarized: {
    categoryKey: 'polarized',
    slug: 'polarized',
    canonicalPath: '/product-category/polarized/',
    title: 'Polarized Sunglasses & Glare-Free Optics | Specslook',
    description: 'Shop SpecPolar™ high-definition polarized sunglasses. Eliminate reflective surface glare from water, snow, and asphalt with 100% UV400 filters.',
    h1: 'SpecPolar™ High-Definition Polarized Shades',
    intro: 'Precision multi-layer polarized lenses that neutralize horizontal glare while enhancing natural contrast and color clarity.',
    breadcrumbName: 'Polarized Shades',
    filterFn: (p: Product) => ((p.category || '').toLowerCase() === 'sunglasses' && ((p.name || '').toLowerCase().includes('polar') || (p.description || '').toLowerCase().includes('polar'))) || (p.slug || '').includes('polar')
  },
  'blue-light-blockers': {
    categoryKey: 'blue-light-blockers',
    slug: 'blue-light-blockers',
    canonicalPath: '/product-category/blue-light-blockers/',
    title: 'Blue Light Blocking Glasses & Computer Screen Optics | Specslook',
    description: 'Shop certified anti-reflective blue-light filter eyeglasses and computer screen lenses. Alleviate digital eyestrain and sleep fatigue.',
    h1: 'Blue Light Blocking Glasses & Screen Optics',
    intro: 'Engineered for digital screens and intense monitor sessions. Certified blue-light blocking lenses designed to reduce eye strain, headaches, and glare.',
    breadcrumbName: 'Blue Light Blockers',
    filterFn: (p: Product) => ((p.category || '').toLowerCase() === 'eyeglasses' && ((p.name || '').toLowerCase().includes('blue') || (p.description || '').toLowerCase().includes('blue'))) || (p.slug || '').includes('blue')
  }
};

/**
 * Replace HTML head tags (Title, Description, Canonical, OpenGraph, Twitter, Schema) cleanly
 */
function replaceHeadMetadata(
  baseHtml: string,
  meta: {
    title: string;
    description: string;
    canonicalUrl: string;
    jsonLd: any;
    ogImage?: string;
  }
): string {
  let html = baseHtml;
  const ogImg = meta.ogImage || `${SITE_DOMAIN}/shop-logopng.png`;

  // 1. Title
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${meta.title}</title>`);
  } else {
    html = html.replace('</head>', `<title>${meta.title}</title>\n</head>`);
  }

  // 2. Description
  if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${meta.description}" />`);
  } else {
    html = html.replace('</head>', `<meta name="description" content="${meta.description}" />\n</head>`);
  }

  // 3. Canonical
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
    html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${meta.canonicalUrl}" />`);
  } else {
    html = html.replace('</head>', `<link rel="canonical" href="${meta.canonicalUrl}" />\n</head>`);
  }

  // 4. OpenGraph
  if (/<meta\s+property=["']og:title["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${meta.title}" />`);
  }
  if (/<meta\s+property=["']og:description["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${meta.description}" />`);
  }
  if (/<meta\s+property=["']og:url["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${meta.canonicalUrl}" />`);
  }
  if (/<meta\s+property=["']og:image["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${ogImg}" />`);
  }

  // 5. Twitter Card
  if (/<meta\s+name=["']twitter:title["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${meta.title}" />`);
  }
  if (/<meta\s+name=["']twitter:description["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${meta.description}" />`);
  }
  if (/<meta\s+name=["']twitter:image["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']twitter:image["'][^>]*>/i, `<meta name="twitter:image" content="${ogImg}" />`);
  }

  // 6. Schema JSON-LD
  const scriptTag = `<script type="application/ld+json" id="specslook-schema">\n${JSON.stringify(meta.jsonLd, null, 2)}\n</script>`;
  if (/<script[^>]*id=["']specslook-schema["'][^>]*>[\s\S]*?<\/script>/i.test(html)) {
    html = html.replace(/<script[^>]*id=["']specslook-schema["'][^>]*>[\s\S]*?<\/script>/i, scriptTag);
  } else {
    html = html.replace('</head>', `${scriptTag}\n</head>`);
  }

  return html;
}

/**
 * Prerender Homepage with SiteNavigationElement schema for Google Sitelinks
 */
export function renderHomeHtml(baseHtml: string, products: Product[]): string {
  const canonicalUrl = `${SITE_DOMAIN}/`;
  const pageTitle = 'Specslook | Premium Eyewear, Prescription Glasses & Sunglasses';
  const pageDesc = 'Official Specslook online store. Handcrafted luxury eyeglasses, titanium spectacles, designer sunglasses, polarized shades, and computerized home eye testing across India.';

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Brand',
        '@id': `${SITE_DOMAIN}/#brand`,
        name: 'Specslook',
        alternateName: ['Specslook Eyewear'],
        url: canonicalUrl,
        logo: LOGO_URL,
        slogan: 'Handcrafted Luxury Eyewear & Master Optics',
        description: 'Specslook is an authentic Indian luxury eyewear brand offering handcrafted titanium spectacles, polarized sunglasses, and doorstep home eye tests.'
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_DOMAIN}/#organization`,
        name: 'Specslook',
        legalName: 'Specslook',
        alternateName: ['Specslook Eyewear'],
        slogan: 'Three Decades of Vision. A Future Without Limits.',
        foundingDate: '1998',
        description: 'Specslook is an established Indian eyewear brand founded in 1998, rooted in in-house spectacles manufacturing dating back to 1995 under Director Shivam Gogia. Holding 3 registered patents and 13 patent applications, and guided today in global management by Honey Gogia, Specslook develops Honey Comb Lenses, Auto SpecPolar Technology, eyewear retail, and doorstep home eye tests while pursuing future ambitions in accessible, intelligent vision care.',
        knowsAbout: ['Eyewear', 'Eyeglasses', 'Sunglasses', 'Optics', 'Prescription Glasses', 'Blue Light Lenses', 'Polarized Shades'],
        brand: {
          '@id': `${SITE_DOMAIN}/#brand`
        },
        url: canonicalUrl,
        logo: LOGO_URL,
        telephone: '+91-8368853448',
        email: 'info@specslook.com',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Specslook, Dreamz Mall, Sec 4-7 Circle',
          addressLocality: 'Gurugram',
          addressRegion: 'Haryana',
          postalCode: '122001',
          addressCountry: 'IN'
        },
        sameAs: [
          'https://www.instagram.com/specslook',
          'https://www.facebook.com/specslook',
          'https://twitter.com/specslook',
          'https://www.youtube.com/@specslook',
          'https://www.linkedin.com/company/specslook',
          'https://pinterest.com/specslook',
          'https://wa.me/918368853448'
        ]
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_DOMAIN}/#website`,
        name: 'Specslook',
        alternateName: ['Specslook Eyewear'],
        url: canonicalUrl,
        description: pageDesc,
        publisher: {
          '@id': `${SITE_DOMAIN}/#organization`
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_DOMAIN}/shop?search={search_term_string}`
          },
          'query-input': 'required name=search_term_string'
        }
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_DOMAIN}/#brand-faq`,
        name: 'Specslook Eyewear & Optics FAQ',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is Specslook?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Specslook (specslook.com) is India\'s premier luxury optical and eyewear brand, known for handcrafted Japanese titanium eyeglasses, designer polarized sunglasses, blue-light block spectacles, and 14-point computerized doorstep home eye tests across India.'
            }
          },
          {
            '@type': 'Question',
            name: 'What products does Specslook offer?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Specslook offers handcrafted luxury optical frames, titanium eyeglasses, polarized sunglasses with UV400 protection, 6-in-1 magnetic clip-on attachments, anti-reflective computer lenses, and doorstep home eye examinations.'
            }
          },
          {
            '@type': 'Question',
            name: 'What is the official website of Specslook?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'The official and verified website for Specslook is https://www.specslook.com. Shop authentic frames, customize prescription lenses with certified standards, and book home eye tests directly on specslook.com.'
            }
          },
          {
            '@type': 'Question',
            name: 'Where can I buy authentic Specslook eyewear?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Authentic Specslook eyewear is available exclusively through our official online store at https://www.specslook.com and our flagship optical ateliers in Gurugram, Delhi NCR.'
            }
          },
          {
            '@type': 'Question',
            name: 'Does Specslook provide doorstep home eye testing?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, Specslook provides certified 14-point computerized home eye examinations conducted by licensed optometrists equipped with portable digital refractometers and over 100 designer frames to try at home.'
            }
          }
        ]
      },
      // Google Sitelinks Navigation Schema
      {
        '@type': 'ItemList',
        '@id': `${SITE_DOMAIN}/#sitelinks`,
        name: 'Specslook Sitelinks Navigation',
        itemListElement: [
          {
            '@type': 'SiteNavigationElement',
            position: 1,
            name: 'Eyeglasses',
            description: 'Handcrafted optical frames, titanium spectacles, and blue-light lenses',
            url: `${SITE_DOMAIN}/product-category/eyeglasses/`
          },
          {
            '@type': 'SiteNavigationElement',
            position: 2,
            name: 'Shades & Sunglasses',
            description: 'Luxury aviator sunglasses, polarized shades, and UV400 eyewear',
            url: `${SITE_DOMAIN}/product-category/sunglasses/`
          },
          {
            '@type': 'SiteNavigationElement',
            position: 3,
            name: 'Home Eye Test',
            description: 'Certified 14-point computerized eye examination at your doorstep',
            url: `${SITE_DOMAIN}/home/home-eyetest/`
          },
          {
            '@type': 'SiteNavigationElement',
            position: 4,
            name: 'About Us',
            description: 'Manufacturing heritage since 1995, Specslook established 1998, leadership and vision',
            url: `${SITE_DOMAIN}/about/`
          },
          {
            '@type': 'SiteNavigationElement',
            position: 5,
            name: 'Flagship Stores',
            description: 'Visit Specslook optical boutiques and styling showrooms in Gurugram',
            url: `${SITE_DOMAIN}/store/`
          },
          {
            '@type': 'SiteNavigationElement',
            position: 6,
            name: 'Franchise Opportunities',
            description: 'Turnkey optical store ownership with 24-month buyback guarantee',
            url: `${SITE_DOMAIN}/franchise/`
          },
          {
            '@type': 'SiteNavigationElement',
            position: 7,
            name: 'All Eyewear Shop',
            description: 'Browse the complete Specslook luxury collection',
            url: `${SITE_DOMAIN}/shop/`
          }
        ]
      }
    ]
  };

  const eyeglassesSample = products.filter(p => p.category?.toLowerCase() === 'eyeglasses').slice(0, 4);
  const sunglassesSample = products.filter(p => p.category?.toLowerCase() === 'sunglasses').slice(0, 4);

  const semanticHomeContent = `
    <div id="specslook-home-prerender" class="max-w-7xl mx-auto px-4 py-8 text-neutral-900 font-sans">
      <!-- Top Site Header & Navigation Bar -->
      <nav class="border-b border-neutral-200 pb-4 mb-8 flex flex-wrap items-center justify-between gap-4" aria-label="Main Navigation">
        <a href="/" class="text-2xl font-black tracking-tight text-neutral-950 uppercase flex items-center gap-2">
          <img src="/shop-logopng.png" alt="Specslook Logo" width="140" height="36" class="h-9 w-auto inline-block" />
          <span>Specslook</span>
        </a>
        <div class="flex flex-wrap items-center gap-4 text-xs font-bold tracking-wider uppercase text-neutral-800">
          <a href="/" class="text-red-600 hover:text-red-700">Home</a>
          <a href="/product-category/eyeglasses/" class="hover:text-red-600">Eyeglasses</a>
          <a href="/product-category/sunglasses/" class="hover:text-red-600">Shades &amp; Sunglasses</a>
          <a href="/product-category/attachments/" class="hover:text-red-600">Clip-On Attachments</a>
          <a href="/home/home-eyetest/" class="hover:text-red-600">Home Eye Test</a>
          <a href="/store/" class="hover:text-red-600">Stores</a>
          <a href="/about/" class="hover:text-red-600">About Us</a>
          <a href="/franchise/" class="hover:text-red-600 text-amber-700">Franchise</a>
        </div>
      </nav>

      <!-- Hero Header Section -->
      <header class="text-center py-10 bg-neutral-100 rounded-sm mb-12 px-4">
        <p class="text-xs font-black uppercase text-red-600 tracking-widest mb-2">Specslook Official Online Store &bull; Master Optics</p>
        <h1 class="text-3xl sm:text-5xl font-black uppercase tracking-tight text-neutral-950 mb-4">Specslook &mdash; Luxury Eyeglasses &amp; Polarized Sunglasses</h1>
        <p class="text-base sm:text-lg text-neutral-700 max-w-3xl mx-auto mb-6">
          Official store for Specslook designer eyewear. Handcrafted with Japanese titanium and Italian Mazzucchelli acetate. Book a computerized 14-point home eye exam or explore iconic polarized sunglasses across India.
        </p>
        <div class="flex flex-wrap justify-center gap-4 text-xs font-bold uppercase">
          <a href="/product-category/eyeglasses/" class="bg-neutral-950 text-white px-6 py-3 rounded-xs hover:bg-neutral-800 transition-colors">Shop Eyeglasses</a>
          <a href="/product-category/sunglasses/" class="bg-red-600 text-white px-6 py-3 rounded-xs hover:bg-red-700 transition-colors">Shop Shades &amp; Sunglasses</a>
          <a href="/home/home-eyetest/" class="bg-white text-neutral-900 border border-neutral-300 px-6 py-3 rounded-xs hover:border-neutral-900 transition-colors">Book Home Eye Test</a>
        </div>
      </header>

      <!-- Primary Categories Navigation Grid -->
      <section class="mb-14" aria-labelledby="featured-categories-heading">
        <h2 id="featured-categories-heading" class="text-xl sm:text-2xl font-black uppercase tracking-tight text-neutral-950 mb-6 text-center">Explore By Eyewear Category</h2>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <a href="/product-category/eyeglasses/" class="p-6 border border-neutral-200 rounded-sm hover:border-red-600 transition-all bg-white group">
            <h3 class="font-bold text-neutral-950 group-hover:text-red-600 uppercase text-sm mb-1">Eyeglasses</h3>
            <p class="text-xs text-neutral-500">Prescription frames &amp; titanium optics</p>
          </a>
          <a href="/product-category/sunglasses/" class="p-6 border border-neutral-200 rounded-sm hover:border-red-600 transition-all bg-white group">
            <h3 class="font-bold text-neutral-950 group-hover:text-red-600 uppercase text-sm mb-1">Shades &amp; Sunglasses</h3>
            <p class="text-xs text-neutral-500">Polarized aviators &amp; wayfarers</p>
          </a>
          <a href="/product-category/attachments/" class="p-6 border border-neutral-200 rounded-sm hover:border-red-600 transition-all bg-white group">
            <h3 class="font-bold text-neutral-950 group-hover:text-red-600 uppercase text-sm mb-1">Clip-On Attachments</h3>
            <p class="text-xs text-neutral-500">Magnetic 6-in-1 sunglass clips</p>
          </a>
          <a href="/home/home-eyetest/" class="p-6 border border-red-200 bg-red-50/40 rounded-sm hover:border-red-600 transition-all group">
            <h3 class="font-bold text-red-700 uppercase text-sm mb-1">Home Eye Test</h3>
            <p class="text-xs text-neutral-600">14-point exam at your doorstep</p>
          </a>
        </div>
      </section>

      <!-- Featured Eyeglasses Showcase -->
      <section class="mb-14" aria-labelledby="eyeglasses-showcase-heading">
        <div class="flex items-center justify-between mb-6">
          <h2 id="eyeglasses-showcase-heading" class="text-xl sm:text-2xl font-black uppercase tracking-tight text-neutral-950">Featured Eyeglasses</h2>
          <a href="/product-category/eyeglasses/" class="text-xs font-bold text-red-600 hover:underline uppercase">View All Eyeglasses &rarr;</a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          ${eyeglassesSample.map(p => `
            <article class="border border-neutral-200 rounded-sm p-4 bg-white flex flex-col justify-between">
              <a href="/product/${encodeURIComponent(p.slug)}/">
                <img src="${resolvePublicImageUrl(p.images?.[0] || null)}" alt="${p.name}" width="300" height="200" class="w-full h-44 object-contain object-center mb-3 bg-white p-1 rounded-xs" loading="lazy" />
                <h3 class="font-bold text-sm text-neutral-900 hover:text-red-600 line-clamp-1 mb-1">${p.name}</h3>
              </a>
              <p class="text-xs text-neutral-500 line-clamp-2 mb-3">${plainTextFromDescription(p.shortDescription || p.description)}</p>
              <div class="flex items-center justify-between pt-2 border-t border-neutral-100">
                <span class="font-black text-sm text-neutral-950">&#8377;${(p.salePrice || p.price).toFixed(2)}</span>
                <a href="/product/${encodeURIComponent(p.slug)}/" class="text-[11px] font-bold text-red-600 uppercase hover:underline">View Specs &rarr;</a>
              </div>
            </article>
          `).join('')}
        </div>
      </section>

      <!-- Featured Sunglasses & Shades Showcase -->
      <section class="mb-14" aria-labelledby="sunglasses-showcase-heading">
        <div class="flex items-center justify-between mb-6">
          <h2 id="sunglasses-showcase-heading" class="text-xl sm:text-2xl font-black uppercase tracking-tight text-neutral-950">Featured Shades &amp; Sunglasses</h2>
          <a href="/product-category/sunglasses/" class="text-xs font-bold text-red-600 hover:underline uppercase">View All Shades &rarr;</a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          ${sunglassesSample.map(p => `
            <article class="border border-neutral-200 rounded-sm p-4 bg-white flex flex-col justify-between">
              <a href="/product/${encodeURIComponent(p.slug)}/">
                <img src="${resolvePublicImageUrl(p.images?.[0] || null)}" alt="${p.name}" width="300" height="200" class="w-full h-44 object-contain object-center mb-3 bg-white p-1 rounded-xs" loading="lazy" />
                <h3 class="font-bold text-sm text-neutral-900 hover:text-red-600 line-clamp-1 mb-1">${p.name}</h3>
              </a>
              <p class="text-xs text-neutral-500 line-clamp-2 mb-3">${plainTextFromDescription(p.shortDescription || p.description)}</p>
              <div class="flex items-center justify-between pt-2 border-t border-neutral-100">
                <span class="font-black text-sm text-neutral-950">&#8377;${(p.salePrice || p.price).toFixed(2)}</span>
                <a href="/product/${encodeURIComponent(p.slug)}/" class="text-[11px] font-bold text-red-600 uppercase hover:underline">Explore Shades &rarr;</a>
              </div>
            </article>
          `).join('')}
        </div>
      </section>

      <!-- Official Brand Entity Statement for Specslook -->
      <section class="mb-14 p-6 bg-neutral-100/80 rounded-sm border border-neutral-200 text-xs text-neutral-700 leading-relaxed" aria-label="About Specslook Eyewear">
        <h2 class="text-xs font-black uppercase text-red-600 tracking-widest mb-1.5">Official Brand Authority &bull; Specslook</h2>
        <h3 class="text-sm font-extrabold uppercase text-neutral-950 mb-2">Specslook: India's Direct-to-Consumer Luxury Eyewear &amp; Optics Chain</h3>
        <p class="mb-2">
          <strong>Specslook</strong> is India's leading direct-to-consumer luxury eyewear brand operating online at <strong>specslook.com</strong> and through optical boutiques and flagship showrooms headquartered in Gurugram, Delhi NCR.
        </p>
        <p>
          Specslook specializes in precision prescription optical frames, featherlight aerospace-grade titanium spectacles, 100% UV400 SpecPolar™ polarized sunglasses, and magnetic clip-on attachments. In addition to in-store optometrist consultations, Specslook delivers certified 14-point computerized doorstep home eye tests and frame trials across Indian cities.
        </p>
      </section>

      <!-- Official Brand Guide & FAQ Section -->
      <section class="mb-14 p-6 bg-white rounded-sm border border-neutral-200 text-xs text-neutral-800" aria-label="Specslook Brand Frequently Asked Questions">
        <h2 class="text-xs font-black uppercase text-red-600 tracking-widest mb-1.5">Official Brand Guide &amp; Search Authority</h2>
        <h3 class="text-base font-black uppercase text-neutral-950 mb-4">Specslook Eyewear &bull; Questions &amp; Answers</h3>
        
        <div class="space-y-4">
          <article class="border-b border-neutral-100 pb-3">
            <h4 class="font-bold text-sm text-neutral-900 mb-1">What is Specslook?</h4>
            <p class="text-neutral-600 leading-relaxed">
              <strong>Specslook</strong> (official domain: <strong>specslook.com</strong>) is India's premier luxury optical brand specializing in handcrafted Japanese titanium eyeglasses, polarized sunglasses, blue-light blocking spectacles, and certified 14-point computerized doorstep home eye examinations.
            </p>
          </article>
          <article class="border-b border-neutral-100 pb-3">
            <h4 class="font-bold text-sm text-neutral-900 mb-1">What products does Specslook offer?</h4>
            <p class="text-neutral-600 leading-relaxed">
              Specslook offers handcrafted luxury optical frames, titanium eyeglasses, polarized sunglasses with UV400 protection, 6-in-1 magnetic clip-on attachments, anti-reflective computer lenses, and doorstep home eye examinations.
            </p>
          </article>
          <article class="border-b border-neutral-100 pb-3">
            <h4 class="font-bold text-sm text-neutral-900 mb-1">What is the official website for Specslook?</h4>
            <p class="text-neutral-600 leading-relaxed">
              The verified official website is <a href="https://www.specslook.com/" class="text-red-600 font-bold hover:underline">https://www.specslook.com</a>. Customers should always place orders directly through specslook.com to receive genuine frames backed by our up to 1-year manufacturing-defect warranty (depending on the product).
            </p>
          </article>
          <article class="border-b border-neutral-100 pb-3">
            <h4 class="font-bold text-sm text-neutral-900 mb-1">Does Specslook provide doorstep home eye testing?</h4>
            <p class="text-neutral-600 leading-relaxed">
              Yes, Specslook provides certified 14-point computerized eye examinations right at your doorstep. Licensed optometrists arrive with portable digital refractometers and over 100 designer frames for in-person home try-on across Delhi NCR.
            </p>
          </article>
          <article class="pb-1">
            <h4 class="font-bold text-sm text-neutral-900 mb-1">What are Specslook's shipping, returns, and pre-booking policies?</h4>
            <p class="text-neutral-600 leading-relaxed">
              Specslook offers complimentary express insured shipping on every order above &#8377;999 across India (2-4 days delivery) and easy returns subject to Specslook team inspection. Sold-out frames can be pre-booked online at full payment with a fixed restock and dispatch date. Active public offer (NEW YEAR SALE): code <strong>SPECS27</strong> gives flat 10% off on orders above &#8377;1,999.
            </p>
          </article>
        </div>
      </section>

      <!-- Site Footer Navigation -->
      <footer class="mt-14 pt-8 border-t border-neutral-200 text-xs text-neutral-600">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-8">
          <div>
            <h4 class="font-bold uppercase text-neutral-900 mb-2">Eyewear Catalog</h4>
            <ul class="space-y-1">
              <li><a href="/product-category/eyeglasses/" class="hover:text-red-600">All Eyeglasses</a></li>
              <li><a href="/product-category/eyewear/meneyewear/" class="hover:text-red-600">Men's Optical</a></li>
              <li><a href="/product-category/eyewear/womeneyewear/" class="hover:text-red-600">Women's Eyeglasses</a></li>
              <li><a href="/product-category/eyewear/kidseyewear/" class="hover:text-red-600">Kids' Frames</a></li>
            </ul>
          </div>
          <div>
            <h4 class="font-bold uppercase text-neutral-900 mb-2">Shades &amp; Sun</h4>
            <ul class="space-y-1">
              <li><a href="/product-category/sunglasses/" class="hover:text-red-600">All Sunglasses</a></li>
              <li><a href="/product-category/sunglasses/men/" class="hover:text-red-600">Men's Shades</a></li>
              <li><a href="/product-category/sunglasses/women/" class="hover:text-red-600">Women's Shades</a></li>
              <li><a href="/product-category/polarized/" class="hover:text-red-600">SpecPolar™ Polarized</a></li>
            </ul>
          </div>
          <div>
            <h4 class="font-bold uppercase text-neutral-900 mb-2">Services &amp; Index</h4>
            <ul class="space-y-1">
              <li><a href="/home/home-eyetest/" class="hover:text-red-600">Home Eye Test</a></li>
              <li><a href="/store/" class="hover:text-red-600">Flagship Boutiques</a></li>
              <li><a href="/franchise/" class="hover:text-red-600">Franchise Program</a></li>
              <li><a href="/blog/" class="hover:text-red-600">Eyewear Journal</a></li>
              <li><a href="/llms.txt" class="hover:text-red-600">AI Summary (llms.txt)</a></li>
              <li><a href="/llms-full.txt" class="hover:text-red-600">Full Catalog &amp; Reviews</a></li>
            </ul>
          </div>
          <div>
            <h4 class="font-bold uppercase text-neutral-900 mb-2">Specslook Ateliers</h4>
            <p>Dreamz Mall, Sec 4-7 Circle, Gurugram, Haryana 122001</p>
            <p class="mt-1">Phone: +91 83688 53448</p>
            <p>Email: info@specslook.com</p>
          </div>
        </div>
        <p class="text-center text-neutral-500 pt-4 border-t border-neutral-100">&copy; 2026 Specslook. All rights reserved.</p>
      </footer>
    </div>
  `;

  let html = replaceHeadMetadata(baseHtml, {
    title: pageTitle,
    description: pageDesc,
    canonicalUrl,
    jsonLd: homeJsonLd
  });

  return replaceRootContainer(html, semanticHomeContent);
}

/**
 * Prerender Category Pages (Eyeglasses, Sunglasses/Shades, Subcategories)
 */
export function renderCategoryHtml(baseHtml: string, config: CategoryPageConfig, allProducts: Product[]): string {
  const categoryProducts = allProducts.filter(config.filterFn);
  const canonicalUrl = `${SITE_DOMAIN}${config.canonicalPath}`;

  const categoryJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_DOMAIN}/#organization`,
        name: 'Specslook',
        url: `${SITE_DOMAIN}/`,
        logo: LOGO_URL
      },
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: config.title,
        description: config.description,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${SITE_DOMAIN}/#website`,
          name: 'Specslook',
          url: `${SITE_DOMAIN}/`
        },
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${SITE_DOMAIN}/`
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: config.breadcrumbName,
              item: canonicalUrl
            }
          ]
        },
        mainEntity: {
          '@type': 'ItemList',
          name: config.h1,
          numberOfItems: categoryProducts.length,
          itemListElement: categoryProducts.map((p, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${SITE_DOMAIN}/product/${encodeURIComponent(p.slug)}/`,
            name: p.name,
            image: resolvePublicImageUrl(p.images?.[0] || null)
          }))
        }
      }
    ]
  };

  const semanticCategoryContent = `
    <div id="specslook-category-prerender" class="max-w-7xl mx-auto px-4 py-8 text-neutral-900 font-sans">
      <!-- Breadcrumbs -->
      <nav class="text-xs text-neutral-500 mb-6 flex items-center gap-2" aria-label="Breadcrumb">
        <a href="/" class="hover:text-red-600">Home</a>
        <span>&bull;</span>
        <span class="text-neutral-900 font-semibold">${config.breadcrumbName}</span>
      </nav>

      <!-- Category Header -->
      <header class="mb-10 text-center sm:text-left border-b border-neutral-200 pb-8">
        <p class="text-xs font-black uppercase text-red-600 tracking-widest mb-1.5">Specslook Collection</p>
        <h1 class="text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-950 mb-3">${config.h1}</h1>
        <p class="text-sm sm:text-base text-neutral-600 max-w-3xl">${config.intro}</p>
        <div class="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span class="bg-neutral-100 text-neutral-800 px-3 py-1 rounded-xs">${categoryProducts.length} Premium Designs</span>
          <span class="bg-neutral-100 text-neutral-800 px-3 py-1 rounded-xs">Free Insured Shipping</span>
          <span class="bg-neutral-100 text-neutral-800 px-3 py-1 rounded-xs">Doorstep Try-On Available</span>
        </div>
      </header>

      <!-- Product Catalog Grid -->
      <section aria-label="${config.breadcrumbName} Products">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          ${categoryProducts.map(p => {
            const price = p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;
            const originalPrice = p.salePrice && p.salePrice < p.price ? p.price : null;
            const imgUrl = resolvePublicImageUrl(p.images?.[0] || null);
            return `
              <article class="border border-neutral-200 rounded-sm p-4 bg-white flex flex-col justify-between hover:border-neutral-400 transition-colors">
                <a href="/product/${encodeURIComponent(p.slug)}/" class="block">
                  <div class="w-full h-48 bg-neutral-50 rounded-xs mb-3 flex items-center justify-center overflow-hidden">
                    <img src="${imgUrl}" alt="${p.name}" width="320" height="220" class="w-full h-full object-contain object-center" loading="lazy" />
                  </div>
                  <div class="text-[10px] font-bold uppercase text-red-600 tracking-wider mb-1">${p.specifications?.gender || p.category}</div>
                  <h2 class="font-bold text-sm text-neutral-900 hover:text-red-600 line-clamp-1 mb-1.5">${p.name}</h2>
                </a>
                <p class="text-xs text-neutral-500 line-clamp-2 mb-4">${plainTextFromDescription(p.shortDescription || p.description)}</p>
                <div class="pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <div>
                    <span class="font-black text-sm text-neutral-950">&#8377;${price.toFixed(2)}</span>
                    ${originalPrice ? `<span class="text-xs text-neutral-400 line-through ml-2">&#8377;${originalPrice.toFixed(2)}</span>` : ''}
                  </div>
                  <a href="/product/${encodeURIComponent(p.slug)}/" class="text-xs font-bold text-red-600 hover:underline uppercase">View Details &rarr;</a>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Additional Navigation Links for Crawlers -->
      <section class="mt-14 pt-8 border-t border-neutral-200">
        <h3 class="text-sm font-bold uppercase text-neutral-900 mb-3">Explore Related Eyewear Categories</h3>
        <div class="flex flex-wrap gap-2 text-xs">
          <a href="/product-category/eyeglasses/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">All Eyeglasses</a>
          <a href="/product-category/sunglasses/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">Shades &amp; Sunglasses</a>
          <a href="/product-category/eyewear/meneyewear/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">Men's Eyeglasses</a>
          <a href="/product-category/eyewear/womeneyewear/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">Women's Eyeglasses</a>
          <a href="/product-category/sunglasses/men/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">Men's Sunglasses</a>
          <a href="/product-category/sunglasses/women/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">Women's Sunglasses</a>
          <a href="/product-category/polarized/" class="px-3 py-1.5 border border-neutral-200 hover:border-red-600 rounded-xs">SpecPolar™ Polarized</a>
          <a href="/home/home-eyetest/" class="px-3 py-1.5 border border-red-200 bg-red-50 text-red-700 rounded-xs">Book Home Eye Test</a>
        </div>
      </section>
    </div>
  `;

  let html = replaceHeadMetadata(baseHtml, {
    title: config.title,
    description: config.description,
    canonicalUrl,
    jsonLd: categoryJsonLd
  });

  return replaceRootContainer(html, semanticCategoryContent);
}

/**
 * Prerender Key Content Pages (About, Home Eye Test, Stores, Contact, Shop)
 */
export function renderStaticPageHtml(
  baseHtml: string,
  pageKey: 'about' | 'home-eyetest' | 'lens-guide' | 'stores' | 'contact' | 'shop' | 'blog' | 'terms' | 'privacy' | 'return-policy' | 'blog-aviator' | 'blog-polarized' | 'blog-face-shape',
  allProducts: Product[],
  allStores?: StoreLocation[]
): string {
  const storesList = Array.isArray(allStores) && allStores.length > 0 ? allStores : initialStores;
  const escHtml = (val?: string): string =>
    String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  let title = 'Specslook | Luxury Eyewear & Sunglasses';
  let description = 'Handcrafted luxury optical frames and designer sunglasses with doorstep home eye test.';
  let canonicalPath = '/';
  let h1 = 'Specslook Eyewear';
  let content = '';

  if (pageKey === 'lens-guide') {
    title = LENS_GUIDE_META.title;
    description = LENS_GUIDE_META.description;
    canonicalPath = '/lens-guide/';
    h1 = 'The Complete Specslook Eyeglass Lens Guide: Coatings, Blue-Light Protection & Refractive Index Explained';
    content = `
      <p class="text-base text-neutral-700 leading-relaxed mb-6">${LENS_GUIDE_META.description}</p>
      <section class="my-8">
        <h2 class="text-xl font-black uppercase mb-3">Compare All 4 Specslook Lens Packages</h2>
        <ul class="space-y-2 text-sm text-neutral-700">
          <li><strong>SL Anti Glare (+₹299, MRP ₹599, 50% OFF)</strong> — Dual-side multi-layer anti-reflective coating for night driving and crystal-clear vision.</li>
          <li><strong>SL BluPro UV (+₹499, MRP ₹999, 50% OFF — SCREEN ESSENTIAL)</strong> — Precision blue-violet light filtration with 100% UV400 protection.</li>
          <li><strong>SL BluUltra UV (+₹899, MRP ₹1,799, 50% OFF — BEST SELLER)</strong> — High-index ultra-thin profile, super-hydrophobic, oleophobic, anti-static, and scratch-resistant shield.</li>
          <li><strong>SL PhotoUV Gen 8 (+₹1,299, MRP ₹2,599, 50% OFF — PREMIUM 2-IN-1)</strong> — Clear indoors, rapidly darkens outdoors in sunlight with full UV400 &amp; glare blocking.</li>
        </ul>
      </section>
      <section class="my-8">
        <h2 class="text-xl font-black uppercase mb-3">Refractive Index &amp; Lens Thickness Guide (1.56 vs 1.61 vs 1.67)</h2>
        <p class="text-sm text-neutral-700">Use 1.56 index for powers ±0.25 to ±2.00, 1.61 high-index for ±2.25 to ±4.00, and 1.67 ultra-thin high-index for ±4.25 to ±6.00+.</p>
      </section>
      <section class="my-8">
        <h2 class="text-xl font-black uppercase mb-3">Frequently Asked Optical Questions</h2>
        ${LENS_GUIDE_FAQS.map(f => `<div class="mb-4"><h3 class="font-bold text-sm text-neutral-900">${f.q}</h3><p class="text-sm text-neutral-600 mt-1">${f.a}</p></div>`).join('\n')}
      </section>
      <div class="my-8 p-6 bg-neutral-950 text-white rounded-xs">
        <p class="font-bold">Not sure about your eye power? <a href="/home/home-eyetest/" class="text-red-400 underline">Book an At-Home Eye Test for just ₹49 (90% OFF)</a></p>
      </div>
    `;
  } else if (pageKey === 'about') {
    title = 'About Specslook | Heritage Since 1995, Est. 1998, Patents & Vision';
    description = 'Explore Specslook’s journey from spectacles manufacturing in 1995 under Shivam Gogia to Specslook’s establishment in 1998, leadership by Honey Gogia, 3 registered patents, 13 patent applications, Honey Comb Lenses, Auto SpecPolar Technology, and accessible vision care.';
    canonicalPath = '/about/';
    h1 = 'Three Decades of Vision. A Future Without Limits.';
    content = `
      <section class="mb-10 space-y-4">
        <p class="text-xs font-bold uppercase tracking-widest text-red-600">Innovation is in our DNA &bull; 1995 Manufacturing Heritage &bull; 1998 Specslook Established</p>
        <h2 class="text-2xl font-bold text-neutral-950">Not Just Following Innovation. Creating It.</h2>
        <p class="text-base text-neutral-700 leading-relaxed">
          At Specslook, innovation is more than a philosophy. It is a commitment to continuously explore, develop and advance the world of eyewear and vision care. With <strong>3 registered patents</strong> and <strong>13 patent applications</strong> (pending review — distinct from registered patents), our journey reflects a sustained focus on intellectual property, research, product development and technological possibilities.
        </p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="border border-neutral-200 p-6">
            <h3 class="text-xl font-bold text-neutral-950">03 — Registered Patents</h3>
            <p class="text-sm text-neutral-600 mt-2">Formally registered intellectual property filings held within our portfolio.</p>
          </div>
          <div class="border border-neutral-200 p-6">
            <h3 class="text-xl font-bold text-neutral-950">13 — Patent Applications</h3>
            <p class="text-sm text-neutral-600 mt-2">Pending patent applications reflecting ongoing research and product development.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          <div class="border border-neutral-200 p-6">
            <h3 class="text-lg font-bold text-neutral-950">Honey Comb Lenses</h3>
            <p class="text-sm text-neutral-600 mt-2">Designed around a fine micro-hexagonal honeycomb lens architecture focused on refined light diffusion, glare balance, and everyday visual clarity.</p>
          </div>
          <div class="border border-neutral-200 p-6">
            <h3 class="text-lg font-bold text-neutral-950">Auto SpecPolar Technology</h3>
            <p class="text-sm text-neutral-600 mt-2">Our finest version of photogrey adaptive eyewear technology, pairing seamless clear-to-photogrey tinting with polarized glare reduction.</p>
          </div>
        </div>
      </section>
      <section class="mb-10 space-y-4">
        <h2 class="text-2xl font-bold text-neutral-950">Our Heritage: Three Decades of Vision. One Journey of Innovation.</h2>
        <p class="text-base text-neutral-900 font-semibold">Every great vision has a beginning.</p>
        <p class="text-base text-neutral-700 leading-relaxed">
          The journey began in 1995 under the leadership of Shivam Gogia, Director of the organisation, with in-house spectacles manufacturing. In 1998, Specslook was established as an eyewear brand, bringing together manufacturing experience, eyewear retail and a commitment to making quality optical solutions accessible.
        </p>
      </section>
      <section class="mb-10">
        <h2 class="text-2xl font-bold text-neutral-950 mb-4">Our Leadership: Built on Legacy. Led by the Future.</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="border border-neutral-200 p-6">
            <h3 class="text-xl font-bold text-neutral-950">Shivam Gogia — Director of the Organisation</h3>
            <p class="text-sm text-neutral-700 mt-2 leading-relaxed">
              Recognised for establishing the organisation’s in-house spectacles manufacturing foundation in 1995 and leading the subsequent establishment of Specslook as an eyewear brand in 1998.
            </p>
          </div>
          <div class="border border-neutral-200 p-6 bg-neutral-950 text-white">
            <h3 class="text-xl font-bold text-white">Honey Gogia — Global Management</h3>
            <p class="text-sm text-neutral-200 mt-2 leading-relaxed">
              “Building on the foundation established over decades, Honey Gogia now leads Specslook’s global management and its next phase of evolution, focusing on innovative eyewear, AI-driven technology, intelligent vision-care solutions and expanding opportunities across international markets.”
            </p>
          </div>
        </div>
      </section>
      <section class="mb-10">
        <h2 class="text-2xl font-bold text-neutral-950 mb-4">Our Evolution Timeline</h2>
        <ol class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <li class="border-t border-neutral-900 pt-4"><strong>1995 – The Foundation:</strong> In-house spectacles manufacturing begins under the leadership of Shivam Gogia.</li>
          <li class="border-t border-neutral-900 pt-4"><strong>1998 – Specslook Is Established:</strong> Specslook begins its journey as an eyewear brand.</li>
          <li class="border-t border-neutral-900 pt-4"><strong>Growth – Expanding Horizons:</strong> Evolution across manufacturing, eyewear retail, product innovation and global market opportunities.</li>
          <li class="border-t border-neutral-900 pt-4"><strong>Today – The Next Generation:</strong> Honey Gogia leads global management, taking Specslook towards AI-driven technology, innovative eye-care solutions and the future of eyewear.</li>
        </ol>
      </section>
      <section class="mb-10 space-y-4">
        <h2 class="text-2xl font-bold text-neutral-950">Reimagining Eye Care: Next-Level Technology. Accessible to Everyone.</h2>
        <p class="text-base text-neutral-700 leading-relaxed">
          Specslook is working towards a future where innovative technology, intelligent solutions and accessible optical experiences come together to make vision care more affordable and convenient. Existing capabilities include eyewear retail, prescription lenses, and doorstep computerized home eye testing; AI-driven technologies and intelligent optical solutions represent future ambitions and developments.
        </p>
      </section>
      <section class="mb-10 space-y-4">
        <h2 class="text-2xl font-bold text-neutral-950">Our Commitment to Accessibility: Better Vision Should Never Be a Luxury.</h2>
        <p class="text-base text-neutral-700 leading-relaxed">
          Guided by Affordability, Accessibility, and Social Responsibility, Specslook strives to make reliable optical solutions accessible to a wider section of Indian society.
        </p>
      </section>
      <section class="mb-6 space-y-3">
        <p class="text-base text-neutral-700 leading-relaxed">
          From manufacturing beginnings in 1995 to the establishment of Specslook in 1998, and now with 3 registered patents and 13 patent applications, our journey has always been about looking beyond what exists today.
        </p>
        <p class="text-lg font-bold text-neutral-950">Inventing Better Possibilities. Making Better Vision Accessible.</p>
      </section>
    `;
  } else if (pageKey === 'home-eyetest') {
    title = 'Specslook Home Eye Test | Certified Optometrist at Doorstep';
    description = 'Book a professional 14-point computerized eye examination at your home or office with 100+ designer frames to try on across Delhi NCR.';
    canonicalPath = '/home/home-eyetest/';
    h1 = 'Doorstep 14-Point Computerized Home Eye Test';
    content = `
      <p class="text-base text-neutral-700 leading-relaxed mb-6">
        Experience hospital-grade eye examinations in the comfort of your living room. Our certified senior optometrists arrive with portable digital refractometers, trial lens kits, and over 100 designer frames.
      </p>
      <div class="bg-neutral-100 p-6 rounded-xs my-8 text-sm space-y-3">
        <h3 class="font-bold text-neutral-950 uppercase text-xs">Included In Your Home Eye Examination:</h3>
        <ul class="list-disc pl-5 space-y-1.5 text-neutral-700">
          <li>Digital auto-refraction vision measurement</li>
          <li>Astigmatism and cylindrical power alignment</li>
          <li>Near vision &amp; digital blue-light screen fatigue check</li>
          <li>100+ luxury titanium and acetate frames brought directly to you</li>
          <li>Instant prescription generation with digital optometrist stamp</li>
        </ul>
      </div>
    `;
  } else if (pageKey === 'stores') {
    const cityList = Array.from(new Set(storesList.map((s) => s.city).filter(Boolean)));
    title = `Specslook Stores Worldwide (${storesList.length} Boutiques) | Flagship Optical Ateliers`;
    description = `Find all ${storesList.length} Specslook eyewear stores across ${cityList.slice(0, 6).join(', ')} and more with certified optometrists, lens fittings, and eye exams.`;
    canonicalPath = '/store/';
    h1 = `Specslook Stores & Optical Ateliers (${storesList.length} Locations Worldwide)`;
    const storeCardsHtml = storesList
      .map((s) => {
        const badge = s.id === 'store-sl1' || /\bsl1\b/i.test(s.name) ? 'Mini Store' : (s.type || 'Boutique');
        const features = Array.isArray(s.features) && s.features.length > 0
          ? s.features.slice(0, 2).map((f) => escHtml(f)).join(' &bull; ')
          : 'Eye Exam &bull; Custom Prescription Lens Lab';
        return `
        <div class="border border-neutral-200 p-6 rounded-xs bg-white">
          <div class="text-xs font-bold text-red-600 uppercase mb-1">${escHtml(s.city)} &bull; ${escHtml(badge)}</div>
          <h3 class="font-bold text-lg text-neutral-950 mb-1">${escHtml(s.name)}</h3>
          <p class="text-sm text-neutral-600 mb-2">${escHtml(s.address)}</p>
          <p class="text-xs text-neutral-500">Phone: ${escHtml(s.phone || '+91 83688 53448')} &bull; Hours: ${escHtml(s.timings || s.hours || '10:30 AM – 8:30 PM')}</p>
          <p class="text-xs text-emerald-700 font-semibold mt-2">${features}</p>
        </div>`;
      })
      .join('');
    content = `
      <p class="text-base text-neutral-700 leading-relaxed mb-6">
        Visit our ${storesList.length} official Specslook optical boutiques across ${escHtml(cityList.join(', '))} for bespoke frame styling, precision pupil distance measurement, and walk-in clinical eye examinations.
      </p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
        ${storeCardsHtml}
      </div>
    `;
  } else if (pageKey === 'contact') {
    title = 'Contact Specslook | Concierge Care & Optical Support';
    description = 'Get in touch with Specslook eyewear concierge team for prescription guidance, orders, appointments, and warranty assistance.';
    canonicalPath = '/contact-us/';
    h1 = 'Specslook Concierge Optical Care';
    content = `
      <p class="text-base text-neutral-700 leading-relaxed mb-6">
        Reach our optical stylists and customer support specialists for prescription questions, order tracking, and store appointments.
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 my-6 text-sm">
        <div class="border border-neutral-200 p-5 rounded-xs">
          <h3 class="font-bold text-neutral-900 mb-1">WhatsApp &amp; Phone Support</h3>
          <p class="text-neutral-700">+91 83688 53448</p>
        </div>
        <div class="border border-neutral-200 p-5 rounded-xs">
          <h3 class="font-bold text-neutral-900 mb-1">Email Concierge</h3>
          <p class="text-neutral-700">info@specslook.com</p>
        </div>
      </div>
    `;
  } else if (pageKey === 'shop') {
    title = 'Shop All Eyewear, Sunglasses & Frames | Specslook';
    description = 'Explore the complete Specslook collection of handcrafted eyeglasses, polarized shades, aviators, and magnetic clip-on frames.';
    canonicalPath = '/shop/';
    h1 = 'Specslook Complete Eyewear Collection';
    content = `
      <p class="text-base text-neutral-700 leading-relaxed mb-8">
        Browse our full catalog of ${allProducts.length} precision-crafted spectacles, designer shades, and optical accessories.
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        ${allProducts.slice(0, 8).map(p => `
          <article class="border border-neutral-200 rounded-sm p-4 bg-white">
            <a href="/product/${encodeURIComponent(p.slug)}/">
              <img src="${resolvePublicImageUrl(p.images?.[0] || null)}" alt="${p.name}" width="280" height="180" class="w-full h-36 object-contain object-center bg-white p-1 rounded-xs mb-2" loading="lazy" />
              <h3 class="font-bold text-xs text-neutral-900 line-clamp-1">${p.name}</h3>
              <p class="font-black text-xs text-neutral-950 mt-1">&#8377;${(p.salePrice || p.price).toFixed(2)}</p>
            </a>
          </article>
        `).join('')}
      </div>
    `;
  } else if (pageKey === 'blog') {
    title = 'Specslook Journal & Eyewear Style Guides | Specslook';
    description = 'Explore expert eyewear styling guides, polarized vs non-polarized lens comparisons, and aviator history from Specslook optical specialists.';
    canonicalPath = '/blog/';
    h1 = 'Specslook Optical Journal & Eyewear Guides';
    content = `
      <p class="text-base text-neutral-700 leading-relaxed mb-8">
        Expert optical insights, frame styling guidance, and precision lens technology from the Specslook optical team.
      </p>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 my-8">
        <article class="border border-neutral-200 p-5 rounded-xs bg-white">
          <p class="text-xs font-bold text-red-600 uppercase mb-1">Optical Guide</p>
          <h2 class="font-bold text-base text-neutral-900 mb-2"><a href="/lens-guide/" class="hover:text-red-600">Complete Eyeglass Lens Guide</a></h2>
          <p class="text-xs text-neutral-600 mb-4">Compare SL Anti Glare, BluPro UV, BluUltra UV &amp; PhotoUV by refractive index, coatings, and pricing.</p>
          <a href="/lens-guide/" class="text-xs font-bold text-red-600 uppercase">Read Lens Guide &rarr;</a>
        </article>
        <article class="border border-neutral-200 p-5 rounded-xs bg-white">
          <p class="text-xs font-bold text-red-600 uppercase mb-1">Style Heritage</p>
          <h2 class="font-bold text-base text-neutral-900 mb-2"><a href="/blog/the-legendary-aviator-style-history/" class="hover:text-red-600">The Legendary Aviator Style History</a></h2>
          <p class="text-xs text-neutral-600 mb-4">From WWII cockpits to modern runway prestige—how the teardrop pilot frame defined timeless cool.</p>
          <a href="/blog/the-legendary-aviator-style-history/" class="text-xs font-bold text-red-600 uppercase">Read Guide &rarr;</a>
        </article>
        <article class="border border-neutral-200 p-5 rounded-xs bg-white">
          <p class="text-xs font-bold text-red-600 uppercase mb-1">Lens Technology</p>
          <h2 class="font-bold text-base text-neutral-900 mb-2"><a href="/blog/polarized-vs-non-polarized-eyewear-guide/" class="hover:text-red-600">Polarized vs Non-Polarized Eyewear Guide</a></h2>
          <p class="text-xs text-neutral-600 mb-4">Discover how SpecPolar™ multi-layer filters eliminate blinding glare without color distortion.</p>
          <a href="/blog/polarized-vs-non-polarized-eyewear-guide/" class="text-xs font-bold text-red-600 uppercase">Read Guide &rarr;</a>
        </article>
        <article class="border border-neutral-200 p-5 rounded-xs bg-white">
          <p class="text-xs font-bold text-red-600 uppercase mb-1">Fit &amp; Styling</p>
          <h2 class="font-bold text-base text-neutral-900 mb-2"><a href="/blog/how-to-choose-frames-for-your-face-shape/" class="hover:text-red-600">How to Choose Frames for Your Face Shape</a></h2>
          <p class="text-xs text-neutral-600 mb-4">Optometrist-approved geometric matching for oval, square, round, and heart face profiles.</p>
          <a href="/blog/how-to-choose-frames-for-your-face-shape/" class="text-xs font-bold text-red-600 uppercase">Read Guide &rarr;</a>
        </article>
      </div>
    `;
  } else if (pageKey === 'terms') {
    title = 'Terms and Conditions | Specslook Luxury Eyewear';
    description = 'Specslook terms and conditions, warranty details, customer ordering policies, and doorstep home eye test agreements.';
    canonicalPath = '/terms-and-conditions/';
    h1 = 'Specslook Terms and Conditions';
    content = `
      <div class="prose prose-neutral max-w-none text-sm text-neutral-700 space-y-4">
        <p>Welcome to Specslook. By placing an order, booking a home eye test, or accessing specslook.com, you agree to these Terms and Conditions.</p>
        <h3 class="font-bold text-neutral-900 text-base">1. Prescription Accuracy</h3>
        <p>All prescription lenses are fabricated to the precise measurements supplied by the customer or measured during our authorized home eye examination.</p>
        <h3 class="font-bold text-neutral-900 text-base">2. Limited Warranty (Manufacturing Defects Only &mdash; Up to 1 Year)</h3>
        <p>Every Specslook frame carries a limited warranty covering only manufacturing defects for up to 1 year depending on the product. Physical damage is not covered under any circumstances (including accidental drops, breakage, bending, crushing, lens scratches, misuse, or wear and tear).</p>
        <h3 class="font-bold text-neutral-900 text-base">3. Easy Returns &amp; Final Team Decision</h3>
        <p>Eligible non-custom items tried on indoors only without damage, lens scratches, or manual bending may be requested for Easy Returns within 7 days of delivery in original packaging. Standard coupon codes (such as SPECS27) and regular site discounts are fully eligible. All return and warranty requests undergo physical inspection by the Specslook team.</p>
      </div>
    `;
  } else if (pageKey === 'privacy') {
    title = 'Privacy Policy | Specslook Eyewear';
    description = 'Read how Specslook collects, protects, and handles your personal information, prescriptions, and order records securely.';
    canonicalPath = '/privacy-policy/';
    h1 = 'Specslook Privacy Policy';
    content = `
      <div class="prose prose-neutral max-w-none text-sm text-neutral-700 space-y-4">
        <p>Specslook is committed to safeguarding your privacy and personal optical records.</p>
        <h3 class="font-bold text-neutral-900 text-base">Information We Collect</h3>
        <p>We collect essential order information, delivery coordinates, and optical prescription measurements necessary to manufacture bespoke lenses and fulfill home eye exam bookings.</p>
        <h3 class="font-bold text-neutral-900 text-base">Data Security</h3>
        <p>All transmission of personal records is encrypted using high-grade SSL/TLS protocols and never sold to third-party data brokers.</p>
      </div>
    `;
  } else if (pageKey === 'return-policy') {
    title = 'Return, Exchange & Warranty Policy | Specslook';
    description = 'Official Specslook Return, Exchange, Cancellation & Limited Manufacturing Warranty Policy with ₹0 return charges and refunds to your original payment source.';
    canonicalPath = '/return-exchange-warranty/';
    h1 = 'Specslook Return, Exchange & Warranty Policy';
    content = `
      <div class="prose prose-neutral max-w-none text-sm text-neutral-700 space-y-4">
        <p>All return, exchange, cancellation, and warranty claims at Specslook are subject to physical Quality Control (QC) inspection and the final decision of the Specslook team.</p>
        <h3 class="font-bold text-neutral-900 text-base">1. Non-Returnable Items &amp; Eligibility Window</h3>
        <p>Eligible non-custom frames tried on indoors only without damage, lens scratches, or manual bending, with intact tags, hardshell case, cloth, magnetic clips, and invoice, may be requested within 7 days of delivery. Standard coupon codes (such as SPECS27) and regular site discounts are fully eligible for returns and exchanges. Custom prescription lenses (single vision, bifocal, progressive, blue-light, tinted), items explicitly tagged &ldquo;Clearance / Final Sale&rdquo; on the product page, pre-bookings, and accessories are final sale and non-refundable.</p>
        <h3 class="font-bold text-neutral-900 text-base">2. Mandatory 360&deg; Uncut Unboxing Video</h3>
        <p>Transit damage, wrong-item, or missing-accessory claims require an unedited, continuous single-take unboxing video submitted within 48 hours of delivery showing the intact shipping label and security tape prior to opening.</p>
        <h3 class="font-bold text-neutral-900 text-base">3. Refunds, Exchanges &amp; &#8377;0 Return Charges</h3>
        <p>Approved returns carry &#8377;0 return, pickup, or restocking charges and are refunded directly back to the original payment source within 5&ndash;7 business days (or settled via one-time exchange or optional Specslook Store Credit if preferred).</p>
        <h3 class="font-bold text-neutral-900 text-base">4. Limited Manufacturing Warranty (Up to 1 Year)</h3>
        <p>Covers verified factory manufacturing defects only depending on SKU. Physical damage, drops, bends, lens scratches, heat/chemical corrosion, third-party repairs, and normal wear are strictly excluded.</p>
      </div>
    `;
  } else if (pageKey === 'blog-aviator') {
    title = 'The Legendary Aviator Style: A History of Iconic Pilot Shades | Specslook';
    description = 'Explore the storied history of aviator sunglasses from WWII military pilots to high-fashion luxury eyewear.';
    canonicalPath = '/blog/the-legendary-aviator-style-history/';
    h1 = 'The Legendary Aviator Style: History of Iconic Eyewear';
    content = `
      <article class="prose prose-neutral max-w-3xl text-sm text-neutral-700 space-y-4">
        <p class="lead text-base text-neutral-800 font-medium">From military cockpits in the late 1930s to timeless luxury fashion, the teardrop aviator frame remains the world's most enduring sunglass silhouette.</p>
        <p>Engineered originally for high-altitude aviators seeking protection from solar glare, the double-bridge teardrop shape provides panoramic downward visibility while shielding sensitive peripheral vision.</p>
        <p>At Specslook, our titanium aviators re-engineer this heritage design with ultra-flexible Japanese beta-titanium and scratch-resistant SpecPolar™ polarized lenses.</p>
        <div class="mt-6 pt-6 border-t border-neutral-200">
          <a href="/product-category/sunglasses/" class="text-xs font-bold text-red-600 uppercase">&larr; Shop Specslook Aviator Sunglasses</a>
        </div>
      </article>
    `;
  } else if (pageKey === 'blog-polarized') {
    title = 'Polarized vs Non-Polarized Lenses: Complete Buyer Guide | Specslook';
    description = 'Learn the optical differences between polarized and standard tinted sunglasses for driving, glare reduction, and UV protection.';
    canonicalPath = '/blog/polarized-vs-non-polarized-eyewear-guide/';
    h1 = 'Polarized vs Non-Polarized Eyewear Guide';
    content = `
      <article class="prose prose-neutral max-w-3xl text-sm text-neutral-700 space-y-4">
        <p class="lead text-base text-neutral-800 font-medium">Understand the physics of glare reduction and why polarized lenses provide superior clarity for driving and outdoor lifestyle.</p>
        <p>Standard tinted lenses simply dim all incoming light equally. In contrast, polarized lenses feature microscopic chemical filters aligned to block horizontal light reflections—the primary cause of blinding glare from wet pavement, water, and car hoods.</p>
        <p>Specslook SpecPolar™ lenses combine 100% UV400 absorption with hydro-oleophobic multi-coatings that resist smudges, rainwater, and fingerprints.</p>
        <div class="mt-6 pt-6 border-t border-neutral-200">
          <a href="/product-category/polarized/" class="text-xs font-bold text-red-600 uppercase">&larr; Explore SpecPolar™ Polarized Sunglasses</a>
        </div>
      </article>
    `;
  } else if (pageKey === 'blog-face-shape') {
    title = 'How to Choose Frames for Your Face Shape | Specslook Guide';
    description = 'Expert optometrist guide on finding the perfect spectacle and sunglass frames for round, square, oval, and heart-shaped faces.';
    canonicalPath = '/blog/how-to-choose-frames-for-your-face-shape/';
    h1 = 'How to Choose Frames for Your Face Shape';
    content = `
      <article class="prose prose-neutral max-w-3xl text-sm text-neutral-700 space-y-4">
        <p class="lead text-base text-neutral-800 font-medium">Finding the right frame geometry is about creating visual balance with your natural facial contours.</p>
        <ul class="space-y-2 list-disc pl-5">
          <li><strong>Round Faces:</strong> Angular, rectangular, or geometric frames add definition and create lengthening contrast.</li>
          <li><strong>Square Faces:</strong> Curved round or oval silhouettes soften strong jawlines and forehead angles.</li>
          <li><strong>Oval Faces:</strong> Balanced proportions suit almost all frame silhouettes, from bold browlines to classic aviators.</li>
          <li><strong>Heart Faces:</strong> Light-rimmed or cat-eye frames balance a broader forehead with a tapered chin.</li>
        </ul>
        <div class="mt-6 pt-6 border-t border-neutral-200">
          <a href="/shop/" class="text-xs font-bold text-red-600 uppercase">&larr; Try All Frames With Doorstep Home Eye Test</a>
        </div>
      </article>
    `;
  }

  const canonicalUrl = `${SITE_DOMAIN}${canonicalPath}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_DOMAIN}/#organization`,
        name: 'Specslook',
        url: `${SITE_DOMAIN}/`,
        logo: LOGO_URL
      },
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: title,
        description,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${SITE_DOMAIN}/#website`,
          name: 'Specslook',
          url: `${SITE_DOMAIN}/`
        },
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${SITE_DOMAIN}/`
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: h1,
              item: canonicalUrl
            }
          ]
        }
      }
    ]
  };

  if (pageKey === 'lens-guide') {
    for (const s of buildLensGuideSchemas()) {
      const { '@context': _, ...rest } = s;
      (jsonLd['@graph'] as any[]).push(rest);
    }
  }

  if (pageKey === 'stores') {
    const extractPostal = (addr: string) => {
      const m = (addr || '').match(/\b(\d{6})\b/);
      return m ? m[1] : undefined;
    };
    const cityToRegion: Record<string, string> = {
      gurugram: 'Haryana',
      'new delhi': 'Delhi',
      mumbai: 'Maharashtra',
      bengaluru: 'Karnataka',
      kolkata: 'West Bengal',
      kochi: 'Kerala',
      hyderabad: 'Telangana',
      chennai: 'Tamil Nadu',
      pune: 'Maharashtra',
      lonavala: 'Maharashtra',
      chandigarh: 'Chandigarh',
      lucknow: 'Uttar Pradesh',
      noida: 'Uttar Pradesh',
      surat: 'Gujarat',
      indore: 'Madhya Pradesh',
      coimbatore: 'Tamil Nadu',
      nagpur: 'Maharashtra',
      bhopal: 'Madhya Pradesh',
      ludhiana: 'Punjab',
      dehradun: 'Uttarakhand',
      gorakhpur: 'Uttar Pradesh',
      vellore: 'Tamil Nadu',
      amritsar: 'Punjab',
      vadodara: 'Gujarat',
      visakhapatnam: 'Andhra Pradesh',
      bhubaneswar: 'Odisha',
      guwahati: 'Assam',
      thiruvananthapuram: 'Kerala',
      mysuru: 'Karnataka',
      patna: 'Bihar'
    };
    const countryToIso: Record<string, string> = {
      india: 'IN',
      'united arab emirates': 'AE',
      'saudi arabia': 'SA',
      qatar: 'QA',
      'united kingdom': 'GB',
      'united states': 'US',
      canada: 'CA',
      singapore: 'SG',
      malaysia: 'MY',
      thailand: 'TH',
      indonesia: 'ID',
      vietnam: 'VN',
      philippines: 'PH',
      japan: 'JP',
      'south korea': 'KR',
      australia: 'AU',
      'new zealand': 'NZ',
      france: 'FR',
      germany: 'DE',
      italy: 'IT',
      spain: 'ES',
      netherlands: 'NL',
      switzerland: 'CH',
      'south africa': 'ZA',
      brazil: 'BR'
    };
    const to24 = (h: string, m: string, mer: string) => {
      let hour = parseInt(h, 10) % 12;
      if (mer.toUpperCase() === 'PM') hour += 12;
      return `${String(hour).padStart(2, '0')}:${m}`;
    };
    const formatOpeningHours = (raw?: string) => {
      const m = (raw || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
      if (m) return `Mo-Su ${to24(m[1], m[2], m[3])}-${to24(m[4], m[5], m[6])}`;
      return 'Mo-Su 10:30-20:30';
    };
    (jsonLd['@graph'] as any[]).push({
      '@type': 'ItemList',
      '@id': `${SITE_DOMAIN}/store/#storelist`,
      name: `Specslook Official Stores & Optical Ateliers (${storesList.length} Locations Worldwide)`,
      numberOfItems: storesList.length,
      itemListElement: storesList.map((s, idx) => {
        const isoCountry = countryToIso[(s.country || 'India').toLowerCase()] || 'IN';
        const postalCode = isoCountry === 'IN' ? extractPostal(s.address) : undefined;
        const region = isoCountry === 'IN' ? (cityToRegion[(s.city || '').toLowerCase()] || '') : '';
        return {
          '@type': 'Optician',
          position: idx + 1,
          name: s.name,
          url: `${SITE_DOMAIN}/store/`,
          telephone: s.phone || '+91 83688 53448',
          email: s.email || 'info@specslook.com',
          priceRange: '₹₹',
          openingHours: formatOpeningHours(s.timings || s.hours),
          address: {
            '@type': 'PostalAddress',
            streetAddress: s.address,
            addressLocality: s.city,
            ...(region ? { addressRegion: region } : {}),
            ...(postalCode ? { postalCode } : {}),
            addressCountry: isoCountry
          }
        };
      })
    });
  }

  const semanticHtml = `
    <div id="specslook-static-prerender" class="max-w-5xl mx-auto px-4 py-12 text-neutral-900 font-sans">
      <nav class="text-xs text-neutral-500 mb-6 flex items-center gap-2">
        <a href="/" class="hover:text-red-600">Home</a>
        <span>&bull;</span>
        <span class="text-neutral-900 font-semibold">${h1}</span>
      </nav>
      <header class="mb-8">
        <h1 class="text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-950 mb-3">${h1}</h1>
      </header>
      <main>${content}</main>
      <footer class="mt-14 pt-8 border-t border-neutral-200 text-xs text-neutral-600">
        <div class="flex flex-wrap gap-4 font-bold uppercase">
          <a href="/" class="hover:text-red-600">Home</a>
          <a href="/product-category/eyeglasses/" class="hover:text-red-600">Eyeglasses</a>
          <a href="/product-category/sunglasses/" class="hover:text-red-600">Shades &amp; Sunglasses</a>
          <a href="/home/home-eyetest/" class="hover:text-red-600">Home Eye Test</a>
          <a href="/about/" class="hover:text-red-600">About Us</a>
        </div>
      </footer>
    </div>
  `;

  let html = replaceHeadMetadata(baseHtml, {
    title,
    description,
    canonicalUrl,
    jsonLd
  });

  return replaceRootContainer(html, semanticHtml);
}

/**
 * Check whether a URL matches known casino spam, slot hacking, or WordPress injection patterns
 */
export function isSpamOrHackedPath(pathname: string, fullUrl = ''): boolean {
  const path = pathname.toLowerCase();
  const query = (fullUrl.includes('?') ? fullUrl.split('?')[1] : '').toLowerCase();

  const spamKeywords = [
    'casino',
    'fruitautomaten',
    'winkans',
    'poker',
    'roulette',
    'judislot',
    'gacor',
    'slot-online',
    'slot-gacor',
    'judi-online',
    'betting',
    'vulkan',
    'daftar-slot',
    'situs-slot',
    'togel',
    'sbobet',
    'wp-admin',
    'wp-includes',
    'wp-content',
    'xmlrpc.php',
    'wp-login'
  ];

  if (spamKeywords.some(kw => path.includes(kw))) {
    return true;
  }

  // Compromised WordPress categories (exclude legitimate legacy eyewear categories which 301-redirect)
  const legitimateCategoryPrefixes = [
    '/category/eyeglasses',
    '/category/sunglasses',
    '/category/optical',
    '/category/eyewear',
    '/category/frames',
    '/category/shades',
    '/category/attachments',
    '/category/polarized'
  ];
  const isLegitimateCategory = legitimateCategoryPrefixes.some(prefix => path === prefix || path.startsWith(prefix + '/'));
  if (!isLegitimateCategory && (path === '/category/blog' || path === '/category/blog/' || path.startsWith('/category/'))) {
    return true;
  }

  // WordPress numeric post ID spam query, e.g. /?p=8970
  if (/^\?p=\d+/i.test('?' + query) || /(?:^|[?&])p=\d+/i.test(query)) {
    return true;
  }

  return false;
}

/**
 * Prerender genuine 404 Not Found HTML page with noindex, nofollow and helpful store navigation
 */
export function render404Html(baseHtml: string): string {
  const pageTitle = 'Page Not Found (404) | Specslook Official Store';
  const pageDesc = 'The page you are looking for does not exist on Specslook. Explore our handcrafted eyeglasses, polarized sunglasses, and doorstep home eye tests.';

  let html = baseHtml;

  // Title
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${pageTitle}</title>`);
  }

  // Description
  if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${pageDesc}" />`);
  }

  // Robots NOINDEX, NOFOLLOW (Crucial for Google to purge deleted/spam URLs)
  if (/<meta\s+name=["']robots["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']robots["'][^>]*>/i, `<meta name="robots" content="noindex, nofollow" />`);
  } else {
    html = html.replace('</head>', `<meta name="robots" content="noindex, nofollow" />\n</head>`);
  }

  // Remove any canonical link tag completely on 404 to prevent soft-404 attribution to homepage
  html = html.replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, '');

  // Strip client-side SPA script bundles from the 404 page so client hydration cannot overwrite 404 with home
  html = html.replace(/<script\s+type=["']module["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');
  html = html.replace(/<link\s+rel=["']modulepreload["'][^>]*>\s*/gi, '');

  const notFoundContent = `
    <div id="specslook-404-prerender" class="max-w-3xl mx-auto px-4 py-20 text-center font-sans">
      <div class="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 text-red-600 text-2xl font-black">
        404
      </div>
      <h1 class="text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-950 mb-4">
        Page Not Found
      </h1>
      <p class="text-neutral-600 text-sm sm:text-base max-w-lg mx-auto mb-8">
        The requested URL was not found on Specslook. It may have been moved, deleted, or entered incorrectly.
      </p>
      
      <div class="flex flex-wrap justify-center gap-3 text-xs font-bold uppercase mb-12">
        <a href="/" class="bg-neutral-950 text-white px-5 py-2.5 rounded-xs hover:bg-neutral-800 transition-colors">
          Return to Home
        </a>
        <a href="/product-category/eyeglasses/" class="bg-red-600 text-white px-5 py-2.5 rounded-xs hover:bg-red-700 transition-colors">
          Eyeglasses
        </a>
        <a href="/product-category/sunglasses/" class="border border-neutral-300 text-neutral-800 px-5 py-2.5 rounded-xs hover:border-neutral-950 transition-colors">
          Shades &amp; Sunglasses
        </a>
        <a href="/home/home-eyetest/" class="border border-neutral-300 text-neutral-800 px-5 py-2.5 rounded-xs hover:border-neutral-950 transition-colors">
          Book Home Eye Test
        </a>
      </div>

      <div class="border-t border-neutral-200 pt-8 text-xs text-neutral-500">
        <p class="mb-2">Need assistance finding the right frames or prescription lenses?</p>
        <p class="font-bold text-neutral-800">
          WhatsApp / Call Concierge: <a href="https://wa.me/918368853448" class="text-red-600 underline">+91 83688 53448</a> &bull; Email: <a href="mailto:info@specslook.com" class="text-red-600 underline">info@specslook.com</a>
        </p>
      </div>
    </div>
  `;

  return replaceRootContainer(html, notFoundContent);
}

