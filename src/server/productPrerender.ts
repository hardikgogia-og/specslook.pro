import type { Product, Review } from '../types.ts';
import { getSafeProductImageList } from '../utils/imageUrl.ts';
import { replaceRootContainer } from './pagePrerender.ts';
import { SPECSLOOK_6IN1_PRODUCT_ID, SPECSLOOK_6IN1_REVIEWS } from '../data/specslook6in1Reviews.ts';
import { getProductRestockInfo } from '../utils/preBook.ts';
import { formatDescriptionToSafeHtml, plainTextFromDescription } from '../utils/descriptionFormat.ts';
import { calculateShippingFee } from '../utils/commerceConfig.ts';

const SITE_DOMAIN = 'https://www.specslook.com';

/**
 * Server-side HTML prerenderer for Specslook Product Detail Pages
 * Injects SEO metadata, OpenGraph cards, Twitter cards, Schema.org JSON-LD (Product + Offer + Reviews),
 * and crawler-friendly semantic HTML so Googlebot, Google Shopping, Bing, Gemini, and AI crawlers
 * can index product details and all customer reviews immediately without executing JavaScript.
 */
export function renderProductHtml(baseHtml: string, product: Product, providedReviews: Review[] = []): string {
  const canonicalUrl = `${SITE_DOMAIN}/product/${encodeURIComponent(product.slug)}/`;
  const pageTitle = `${product.name} | Specslook Eyewear`;
  const rawDescription = plainTextFromDescription(product.shortDescription || product.description) || `Shop ${product.name} handcrafted with Japanese titanium and Italian acetate. Complimentary shipping above ₹999 and easy returns across India.`;
  const metaDescription = rawDescription.replace(/"/g, '&quot;').replace(/\n+/g, ' ').substring(0, 160);

  // Merge product reviews (ensuring all 6-in-1 verified reviews are always available for crawlers)
  const mergedReviews: Review[] = [...providedReviews];
  if (product.id === SPECSLOOK_6IN1_PRODUCT_ID) {
    const existingIds = new Set(mergedReviews.map(r => r.id));
    for (const r of SPECSLOOK_6IN1_REVIEWS) {
      if (!existingIds.has(r.id)) {
        mergedReviews.push(r);
      }
    }
  }

  const { primary: primaryImage, all: allImages } = getSafeProductImageList(product);

  const currentPrice = typeof product.salePrice === 'number' && product.salePrice > 0 && product.salePrice < product.price
    ? product.salePrice
    : product.price;

  const isAvailable = (typeof product.stock === 'number' ? product.stock : 0) > 0;
  const availabilitySchema = isAvailable
    ? 'https://schema.org/InStock'
    : 'https://schema.org/PreOrder';

  const categoryCanonicalPath = product.category?.toLowerCase() === 'sunglasses'
    ? '/product-category/sunglasses/'
    : product.category?.toLowerCase() === 'attachments'
    ? '/product-category/attachments/'
    : '/product-category/eyeglasses/';

  const ratingValue = product.rating ? product.rating.toString() : '4.9';
  const reviewCountValue = (product.reviewsCount && product.reviewsCount > 0)
    ? product.reviewsCount
    : (mergedReviews.length > 0 ? mergedReviews.length : 48);

  const reviewSchemaItems = mergedReviews.map(rev => ({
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

  const shippingValue = String(calculateShippingFee(currentPrice));

  // Build complete Schema.org Product + Offer + Review graph
  const productSchema: Record<string, any> = {
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: product.name,
    url: canonicalUrl,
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
      '@id': `${canonicalUrl}#offer`,
      url: canonicalUrl,
      priceCurrency: 'INR',
      price: currentPrice.toFixed(2),
      priceValidUntil: '2027-12-31',
      itemCondition: 'https://schema.org/NewCondition',
      availability: availabilitySchema,
      seller: {
        '@type': 'Organization',
        '@id': `${SITE_DOMAIN}/#organization`,
        name: 'Specslook'
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: shippingValue,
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
            minValue: isAvailable ? 1 : 7,
            maxValue: isAvailable ? 2 : 8,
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
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue,
      reviewCount: reviewCountValue.toString(),
      bestRating: '5',
      worstRating: '1'
    }
  };

  if (reviewSchemaItems.length > 0) {
    productSchema.review = reviewSchemaItems;
  }

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Brand',
        '@id': `${SITE_DOMAIN}/#brand`,
        name: 'Specslook',
        alternateName: ['Specslook Eyewear'],
        url: `${SITE_DOMAIN}/`,
        logo: `${SITE_DOMAIN}/shop-logopng.png`,
        slogan: 'Handcrafted Luxury Eyewear & Master Optics',
        description: 'Specslook is an authentic Indian luxury eyewear brand offering handcrafted titanium spectacles, SpecPolar™ polarized sunglasses, and doorstep home eye tests.'
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_DOMAIN}/#organization`,
        name: 'Specslook',
        legalName: 'Specslook',
        alternateName: ['Specslook Eyewear'],
        url: `${SITE_DOMAIN}/`,
        logo: `${SITE_DOMAIN}/shop-logopng.png`,
        telephone: '+91-8368853448',
        email: 'info@specslook.com',
        slogan: 'Three Decades of Vision. A Future Without Limits.',
        foundingDate: '1998',
        description: 'Specslook is an established Indian eyewear brand founded in 1998, rooted in in-house spectacles manufacturing dating back to 1995 under Director Shivam Gogia. Holding 3 registered patents and 13 patent applications, and guided today in global management by Honey Gogia, Specslook develops Honey Comb Lenses, Auto SpecPolar Technology, eyewear retail, and doorstep home eye tests while pursuing future ambitions in accessible, intelligent vision care.',
        knowsAbout: ['Eyewear', 'Eyeglasses', 'Sunglasses', 'Optics', 'Prescription Glasses', 'Blue Light Lenses', 'SpecPolar Polarized Shades'],
        brand: {
          '@id': `${SITE_DOMAIN}/#brand`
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
        url: `${SITE_DOMAIN}/`,
        publisher: {
          '@id': `${SITE_DOMAIN}/#organization`
        }
      },
      productSchema,
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumbs`,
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
            name: product.category || 'Shop',
            item: `${SITE_DOMAIN}${categoryCanonicalPath}`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: canonicalUrl
          }
        ]
      }
    ]
  };

  const reviewsHtml = mergedReviews.length > 0
    ? `
      <section class="mt-12 pt-8 border-t border-neutral-200" aria-label="Verified Customer Reviews">
        <h2 class="text-xl font-black uppercase tracking-tight text-neutral-950 mb-1">
          Customer Reviews (${reviewCountValue.toLocaleString('en-IN')})
        </h2>
        <p class="text-xs text-neutral-600 mb-6">${escapeHtml(ratingValue)} out of 5 stars &bull; Showing verified reviews</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${mergedReviews.map(rev => `
            <article class="border border-neutral-200 rounded-xs p-4 bg-white" itemscope itemtype="https://schema.org/Review">
              <div class="flex items-center justify-between mb-1">
                <strong class="text-xs font-bold text-neutral-900" itemprop="author" itemscope itemtype="https://schema.org/Person">
                  <span itemprop="name">${escapeHtml(rev.customerName || 'Verified Buyer')}</span>
                </strong>
                <span class="text-xs font-bold text-amber-600" itemprop="reviewRating" itemscope itemtype="https://schema.org/Rating">
                  <meta itemprop="worstRating" content="1" />
                  <span itemprop="ratingValue">${rev.rating || 5}</span>/<span itemprop="bestRating">5</span>
                </span>
              </div>
              ${rev.title ? `<h3 class="text-xs font-bold text-neutral-900 mb-1" itemprop="name">${escapeHtml(rev.title)}</h3>` : ''}
              <p class="text-xs text-neutral-600 leading-relaxed" itemprop="reviewBody">${escapeHtml(rev.comment || '')}</p>
              ${rev.createdAt ? `<meta itemprop="datePublished" content="${escapeHtml(rev.createdAt)}" />` : ''}
            </article>
          `).join('')}
        </div>
      </section>
    `
    : '';

  // Semantic crawler-friendly product fallback for initial paint & AI/search indexing
  const semanticProductHtml = `
    <div id="specslook-product-prerender" class="max-w-7xl mx-auto px-4 py-8 text-neutral-900 font-sans" data-product-id="${product.id}">
      <nav class="text-xs text-neutral-500 mb-6 flex items-center gap-2">
        <a href="/" class="hover:underline">Home</a>
        <span>/</span>
        <a href="${categoryCanonicalPath}" class="hover:underline">${escapeHtml(product.category || 'Eyewear')}</a>
        <span>/</span>
        <span class="text-neutral-900 font-medium">${escapeHtml(product.name)}</span>
      </nav>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <div class="space-y-4">
          <img
            src="${primaryImage}"
            alt="${escapeHtml(product.name)}"
            class="w-full aspect-square object-contain object-center bg-white p-2 rounded-xs border border-neutral-200"
          />
        </div>

        <div class="space-y-6">
          <div>
            <p class="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">${escapeHtml(product.brand || 'Specslook')}</p>
            <h1 class="text-2xl sm:text-4xl font-extrabold text-neutral-950 uppercase tracking-tight">${escapeHtml(product.name)}</h1>
            <p class="text-xs text-neutral-500 mt-1">SKU: ${escapeHtml(product.sku || product.id)}</p>
          </div>

          <div class="flex items-baseline gap-3">
            <span class="text-3xl font-black text-neutral-950">&#8377;${currentPrice.toLocaleString('en-IN')}</span>
            ${product.salePrice && product.salePrice < product.price ? `<span class="text-base text-neutral-400 line-through">&#8377;${product.price.toLocaleString('en-IN')}</span>` : ''}
            <span class="text-xs font-bold uppercase px-2 py-0.5 rounded-xs ${isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
              ${isAvailable ? 'In Stock &amp; Ready to Ship' : `Pre-Book Open (Restock: ${escapeHtml(getProductRestockInfo(product).restockLabel)})`}
            </span>
          </div>

          <div class="prose text-sm text-neutral-700 leading-relaxed space-y-2">
            ${formatDescriptionToSafeHtml(product.description || product.shortDescription || '')}
          </div>

          <div class="border-t border-neutral-200 pt-4 space-y-2 text-xs text-neutral-600">
            <p><strong>Brand:</strong> Specslook</p>
            <p><strong>Condition:</strong> Brand New</p>
            <p><strong>Category:</strong> ${escapeHtml(product.category || 'Eyewear')}</p>
            ${product.specifications?.frameMaterial ? `<p><strong>Frame Material:</strong> ${escapeHtml(product.specifications.frameMaterial)}</p>` : ''}
            ${product.specifications?.lensMaterial ? `<p><strong>Lens Material:</strong> ${escapeHtml(product.specifications.lensMaterial)}</p>` : ''}
            ${product.specifications?.uvProtection ? `<p><strong>UV Protection:</strong> ${escapeHtml(product.specifications.uvProtection)}</p>` : ''}
            <p><strong>Shipping:</strong> Complimentary Express Delivery Above &#8377;999 Across India (2-4 Days)</p>
            <p><strong>Returns:</strong> Easy Returns (subject to Specslook team inspection)</p>
            <p><strong>Warranty:</strong> Up to 1-Year Manufacturing Defect Warranty (depending on product; physical damage excluded)</p>
          </div>
        </div>
      </div>

      ${reviewsHtml}
    </div>
  `;

  let html = baseHtml;

  // 1. Replace or inject <title>
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${pageTitle}</title>`);
  } else {
    html = html.replace('</head>', `<title>${pageTitle}</title>\n</head>`);
  }

  // 2. Replace or inject <meta name="description">
  if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${metaDescription}" />`);
  } else {
    html = html.replace('</head>', `<meta name="description" content="${metaDescription}" />\n</head>`);
  }

  // 3. Replace or inject canonical <link rel="canonical">
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
    html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${canonicalUrl}" />`);
  } else {
    html = html.replace('</head>', `<link rel="canonical" href="${canonicalUrl}" />\n</head>`);
  }

  // 4. OpenGraph tags
  const ogTags = `
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${metaDescription}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${primaryImage}" />
    <meta property="og:site_name" content="Specslook" />
    <meta property="og:price:amount" content="${currentPrice.toFixed(2)}" />
    <meta property="og:price:currency" content="INR" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
    <meta name="twitter:description" content="${metaDescription}" />
    <meta name="twitter:image" content="${primaryImage}" />
  `;

  // Remove previous OpenGraph/Twitter product tags if present
  html = html.replace(/<meta\s+property=["']og:(title|description|url|image|type|price:amount|price:currency)["'][^>]*>/gi, '');
  html = html.replace(/<meta\s+name=["']twitter:(title|description|image|card)["'][^>]*>/gi, '');
  html = html.replace('</head>', `${ogTags}\n</head>`);

  // 5. Inject Schema.org JSON-LD (consolidate under specslook-schema)
  const schemaScriptTag = `<script type="application/ld+json" id="specslook-schema">\n${JSON.stringify(productJsonLd, null, 2)}\n</script>`;
  html = html.replace(/<script[^>]*id=["']specslook-(?:product-)?schema["'][^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace('</head>', `${schemaScriptTag}\n</head>`);

  // 6. Inject crawler-friendly semantic HTML inside root container
  return replaceRootContainer(html, semanticProductHtml);
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
