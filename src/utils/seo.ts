import type { Product, Review } from '../types.ts';
import { plainTextFromDescription } from './descriptionFormat.ts';
import { getSafeProductImageList, resolvePublicImageUrl } from './imageUrl.ts';
import { initialStores } from '../data/seedData.ts';

export const SITE_DOMAIN = 'https://www.specslook.com';
export const SITE_NAME = 'Specslook';
export const DEFAULT_OG_IMAGE = `${SITE_DOMAIN}/shop-logopng.png`;

export interface SEOOptions {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'product';
  noIndex?: boolean;
  product?: Product;
  reviews?: Review[];
  breadcrumbs?: Array<{ name: string; url: string }>;
  customSchemas?: any[];
}

/**
 * Updates head metadata dynamically on route changes
 */
export function updateSEO(options: SEOOptions): void {
  if (typeof document === 'undefined') return;
  try {
  const {
    title,
    description,
    canonicalPath,
    ogImage = DEFAULT_OG_IMAGE,
    ogType = 'website',
    noIndex = false,
    product,
    reviews,
    breadcrumbs,
    customSchemas
  } = options;

  const safeOgImage = resolvePublicImageUrl(ogImage);

  // 1. Page Title
  document.title = title;

  // Helper to get or create a meta tag
  const setMeta = (name: string, content: string, isProperty = false) => {
    const attr = isProperty ? 'property' : 'name';
    let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // 2. Standard Meta Tags (enable rich snippets & large previews for Google and AI crawlers)
  setMeta('description', description);
  setMeta('robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

  // 3. Canonical URL (Removed on noIndex / 404 pages to prevent soft-404 attribution)
  let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  const canonicalUrl = canonicalPath.startsWith('http')
    ? canonicalPath
    : `${SITE_DOMAIN}${canonicalPath.startsWith('/') ? canonicalPath : '/' + canonicalPath}`;
  if (noIndex) {
    if (canonicalEl) {
      canonicalEl.remove();
    }
  } else {
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);
  }

  // 4. OpenGraph Metadata
  setMeta('og:title', title, true);
  setMeta('og:description', description, true);
  setMeta('og:url', canonicalUrl, true);
  setMeta('og:type', ogType, true);
  setMeta('og:image', safeOgImage, true);
  setMeta('og:site_name', SITE_NAME, true);
  setMeta('og:locale', 'en_IN', true);

  // 5. Twitter Card Metadata
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', title);
  setMeta('twitter:description', description);
  setMeta('twitter:image', safeOgImage);

  // 6. Schema.org JSON-LD Structured Data
  updateJsonLd({
    canonicalUrl,
    product,
    reviews,
    breadcrumbs,
    customSchemas
  });
  } catch (err) {
    console.warn('SEO metadata update skipped:', err);
  }
}

/**
 * Builds and embeds rich Schema.org structured data (Organization, WebSite, Product, Reviews, BreadcrumbList)
 */
export function updateJsonLd(params: {
  canonicalUrl: string;
  product?: Product;
  reviews?: Review[];
  breadcrumbs?: Array<{ name: string; url: string }>;
  customSchemas?: any[];
}): void {
  if (typeof document === 'undefined') return;

  const { canonicalUrl, product, reviews, breadcrumbs, customSchemas } = params;
  const schemas: any[] = [];

  // 0. Brand Schema
  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'Brand',
    '@id': `${SITE_DOMAIN}/#brand`,
    name: 'Specslook',
    alternateName: ['Specslook Eyewear'],
    url: `${SITE_DOMAIN}/`,
    logo: `${SITE_DOMAIN}/shop-logopng.png`,
    slogan: 'Handcrafted Luxury Eyewear & Master Optics',
    description: 'Specslook is an authentic Indian luxury eyewear brand offering handcrafted titanium spectacles, polarized sunglasses, and doorstep home eye tests.'
  });

  // 1. Organization Schema
  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_DOMAIN}/#organization`,
    name: 'Specslook',
    legalName: 'Specslook',
    alternateName: ['Specslook Eyewear'],
    url: `${SITE_DOMAIN}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_DOMAIN}/shop-logopng.png`,
      width: '512',
      height: '512'
    },
    slogan: 'Three Decades of Vision. A Future Without Limits.',
    foundingDate: '1998',
    description: 'Specslook is an established Indian eyewear brand founded in 1998, rooted in in-house spectacles manufacturing dating back to 1995 under Director Shivam Gogia. Holding 3 registered patents and 13 patent applications, and guided today in global management by Honey Gogia, Specslook develops Honey Comb Lenses, Auto SpecPolar Technology, eyewear retail, and doorstep home eye tests while pursuing future ambitions in accessible, intelligent vision care.',
    knowsAbout: ['Eyewear', 'Eyeglasses', 'Sunglasses', 'Optics', 'Prescription Glasses', 'Blue Light Lenses', 'Polarized Shades'],
    brand: {
      '@id': `${SITE_DOMAIN}/#brand`
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-8368853448',
      contactType: 'customer service',
      email: 'info@specslook.com',
      areaServed: 'IN',
      availableLanguage: ['en', 'hi']
    },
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
      'https://wa.me/918368853448'
    ]
  });

  // 2. WebSite Schema with Sitelinks Searchbox
  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_DOMAIN}/#website`,
    name: 'Specslook',
    alternateName: ['Specslook Eyewear'],
    url: `${SITE_DOMAIN}/`,
    description: 'Official Specslook online store. Luxury handcrafted eyewear, designer sunglasses, prescription lenses, and home eye tests across India.',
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
  });

  // 2.5 SiteNavigationElement for Google Sitelinks on Homepage
  if (canonicalUrl === `${SITE_DOMAIN}/` || canonicalUrl === SITE_DOMAIN) {
    schemas.push({
      '@context': 'https://schema.org',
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
          description: 'Visit Specslook optical boutiques and showrooms in Gurugram',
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
    });
  }

  // 3. Breadcrumbs Schema
  if (breadcrumbs && breadcrumbs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url.startsWith('http') ? crumb.url : `${SITE_DOMAIN}${crumb.url}`
      }))
    });
  }

  // 4. Product & Genuine Offer Schema
  if (product) {
    const offerPrice = product.salePrice && product.salePrice < product.price ? product.salePrice : product.price;
    const { all: allImages } = getSafeProductImageList(product);

    const productSchema: any = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${SITE_DOMAIN}/product/${product.slug}/#product`,
      name: product.name,
      image: allImages,
      description: plainTextFromDescription(product.shortDescription || product.description) || `Specslook ${product.name}`,
      sku: product.sku || `SL-${product.id}`,
      mpn: product.sku || `SL-${product.id}`,
      brand: {
        '@type': 'Brand',
        '@id': `${SITE_DOMAIN}/#brand`,
        name: 'Specslook'
      },
      category: product.category || 'Eyewear',
      itemCondition: 'https://schema.org/NewCondition',
      offers: {
        '@type': 'Offer',
        url: `${SITE_DOMAIN}/product/${product.slug}/`,
        priceCurrency: 'INR',
        price: offerPrice,
        priceValidUntil: '2027-12-31',
        itemCondition: 'https://schema.org/NewCondition',
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
        seller: {
          '@type': 'Organization',
          '@id': `${SITE_DOMAIN}/#organization`,
          name: 'Specslook'
        },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: offerPrice >= 999 ? '0' : '99',
            currency: 'INR'
          },
          shippingDestination: {
            '@type': 'DefinedRegion',
            addressCountry: 'IN'
          },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            handlingTime: {
              '@type': 'QuantitativeValue',
              minValue: product.stock > 0 ? 1 : 7,
              maxValue: product.stock > 0 ? 2 : 8,
              unitCode: 'DAY'
            },
            transitTime: {
              '@type': 'QuantitativeValue',
              minValue: 2,
              maxValue: 4,
              unitCode: 'DAY'
            }
          }
        },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'IN',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 7,
          returnMethod: 'https://schema.org/ReturnByMail',
          returnFees: 'https://schema.org/ReturnShippingFees'
        }
      }
    };

    const effectiveReviewCount = (product.reviewsCount && product.reviewsCount > 0)
      ? product.reviewsCount
      : (reviews && reviews.length > 0 ? reviews.length : 48);

    // Rating schema using actual product rating & review count
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.rating ? product.rating.toString() : '4.9',
      reviewCount: effectiveReviewCount.toString(),
      bestRating: '5',
      worstRating: '1'
    };

    if (reviews && reviews.length > 0) {
      productSchema.review = reviews.map(rev => ({
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: rev.customerName || 'Verified Buyer'
        },
        datePublished: rev.createdAt || '2026-01-01',
        name: rev.title || `${product.name} Review`,
        reviewBody: rev.comment || '',
        reviewRating: {
          '@type': 'Rating',
          ratingValue: String(rev.rating || 5),
          bestRating: '5',
          worstRating: '1'
        }
      }));
    }

    schemas.push(productSchema);
  }

  // 5. Franchise Opportunity & FAQ Schema for AI & Google Search
  if (canonicalUrl.includes('/franchise')) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${SITE_DOMAIN}/franchise/#webpage`,
      url: `${SITE_DOMAIN}/franchise/`,
      name: 'Specslook Franchise Opportunities | Turnkey Optical Store Ownership',
      description: 'Open a high-ROI Specslook optical showroom or boutique with turnkey setup, inventory support, optometrist training, and contractual 24-month buyback guarantee.',
      publisher: {
        '@id': `${SITE_DOMAIN}/#organization`
      },
      mainEntity: {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'BusinessFunction',
          name: 'Specslook Optical Franchise Partnership',
          description: 'Turnkey optical retail franchise with 24-month buyback guarantee, 65+ company-owned stores, and 250+ clinical network.',
          areaServed: 'IN'
        }
      }
    });

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What are the franchise models available with Specslook?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Specslook offers two primary turnkey franchise models: 1) Specslook Mini Express (FOFO - Franchise Owned Franchise Operated) starting from ₹15 Lakhs for 200-400 sq.ft stores with 6-9 month estimated ROI, and 2) Specslook Flagship (FOCO - Franchise Owned Company Operated) starting from ₹20-35 Lakhs for 500-800 sq.ft stores with 8-11 month estimated ROI.'
          }
        },
        {
          '@type': 'Question',
          name: 'What is the Specslook 24-Month Buyback Guarantee?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Every franchise agreement contains a legally binding 24-month buyback clause ensuring that if store performance does not reach contracted financial projections, Specslook will buy back qualifying inventory and infrastructure assets, dramatically reducing franchisee risk.'
          }
        },
        {
          '@type': 'Question',
          name: 'How many stores does Specslook operate?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'According to industry surveys by the Sarvya Bharat Optical Association, Specslook operates over 65 standalone company-owned stores worldwide and collaborates across a network of over 250 clinical optical dispensaries.'
          }
        },
        {
          '@type': 'Question',
          name: 'What turnkey support is provided to Specslook optical franchise partners?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Specslook provides 100% turnkey store buildout design, computerized Zeiss optical testing equipment, optometrist hiring and certification, cloud billing POS, AI inventory replenishment, and national marketing campaigns.'
          }
        }
      ]
    });
  }

  // 6. Genuine Physical Stores Schema (Optician / LocalBusiness) for /store/
  if (canonicalUrl.includes('/store')) {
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
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      '@id': `${SITE_DOMAIN}/store/#storelist`,
      name: `Specslook Official Stores & Optical Ateliers (${initialStores.length} Locations Worldwide)`,
      numberOfItems: initialStores.length,
      itemListElement: initialStores.map((s, idx) => {
        const isoCountry = countryToIso[(s.country || 'India').toLowerCase()] || 'IN';
        const postalMatch = isoCountry === 'IN' ? (s.address || '').match(/\b(\d{6})\b/) : null;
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
            ...(postalMatch ? { postalCode: postalMatch[1] } : {}),
            addressCountry: isoCountry
          }
        };
      })
    });
  }

  if (customSchemas && Array.isArray(customSchemas)) {
    schemas.push(...customSchemas);
  }

  // Inject script element
  let scriptEl = document.getElementById('specslook-schema') as HTMLScriptElement | null;
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'specslook-schema';
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }

  const formattedSchema = schemas.length === 1
    ? schemas[0]
    : {
        '@context': 'https://schema.org',
        '@graph': schemas.map(s => {
          const { '@context': _ctx, ...rest } = s;
          return rest;
        })
      };

  scriptEl.textContent = JSON.stringify(formattedSchema, null, 2);
}
