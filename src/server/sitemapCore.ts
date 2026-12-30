import type { BlogPost, Category, Product } from '../types.ts';
import { initialBlogs } from '../data/seedData.ts';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';
import { getSafeProductImageList, resolvePublicImageUrl, SITE_DOMAIN } from '../utils/imageUrl.ts';

export { SITE_DOMAIN };

export const GOOGLE_MAX_URLS_PER_SITEMAP = 50_000;
export const DEFAULT_PRODUCT_SHARD_SIZE = 5_000;
export const GOOGLE_SAFE_MAX_BYTES = 45 * 1024 * 1024; // 45 MB buffer below Google's 50 MB hard cap

export interface SitemapImage {
  loc: string;
  title?: string;
  caption?: string;
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: string;
  images?: SitemapImage[];
}

export interface ProductSitemapShard {
  filename: string;
  page: number;
  xml: string;
  urlCount: number;
  imageCount: number;
  bytes: number;
  lastmod: string;
}

export interface EnterpriseSitemapBundle {
  baseUrl: string;
  generatedAt: string;
  indexXml: string;
  pagesXml: string;
  categoriesXml: string;
  blogXml: string;
  imagesXml: string;
  productShards: ProductSitemapShard[];
  files: Record<string, string>;
  counts: {
    totalUrls: number;
    staticCount: number;
    categoryCount: number;
    productCount: number;
    blogCount: number;
    imageCount: number;
    shardCount: number;
    filesCount: number;
  };
  entries: {
    staticEntries: SitemapEntry[];
    categoryEntries: SitemapEntry[];
    productEntries: SitemapEntry[];
    blogEntries: SitemapEntry[];
    imageEntries: SitemapEntry[];
    allEntries: SitemapEntry[];
  };
}

// Canonical category routing table aligned 1:1 with pagePrerender.ts CATEGORY_CONFIGS
const CANONICAL_CATEGORY_SLUGS: Array<{
  canonicalPath: string;
  slugAliases: string[];
  matchFn: (p: Product) => boolean;
}> = [
  {
    canonicalPath: '/product-category/eyeglasses/',
    slugAliases: ['eyeglasses', 'eyewear', 'specs'],
    matchFn: (p) => p.category?.toLowerCase() === 'eyeglasses',
  },
  {
    canonicalPath: '/product-category/sunglasses/',
    slugAliases: ['sunglasses', 'shades'],
    matchFn: (p) => p.category?.toLowerCase() === 'sunglasses',
  },
  {
    canonicalPath: '/product-category/eyewear/meneyewear/',
    slugAliases: ['eyeglasses-men', 'eyewear/meneyewear', 'eyeglasses/men'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'eyeglasses' &&
      (p.specifications?.gender === 'Men' || p.specifications?.gender === 'Unisex'),
  },
  {
    canonicalPath: '/product-category/eyewear/womeneyewear/',
    slugAliases: ['eyeglasses-women', 'eyewear/womeneyewear', 'eyeglasses/women'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'eyeglasses' &&
      (p.specifications?.gender === 'Women' || p.specifications?.gender === 'Unisex'),
  },
  {
    canonicalPath: '/product-category/eyewear/kidseyewear/',
    slugAliases: ['eyeglasses-kids', 'eyewear/kidseyewear', 'eyeglasses/kids'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'eyeglasses' && p.specifications?.gender === 'Kids',
  },
  {
    canonicalPath: '/product-category/sunglasses/men/',
    slugAliases: ['sunglasses-men', 'sunglasses/men'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'sunglasses' &&
      (p.specifications?.gender === 'Men' || p.specifications?.gender === 'Unisex'),
  },
  {
    canonicalPath: '/product-category/sunglasses/women/',
    slugAliases: ['sunglasses-women', 'sunglasses/women'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'sunglasses' &&
      (p.specifications?.gender === 'Women' || p.specifications?.gender === 'Unisex'),
  },
  {
    canonicalPath: '/product-category/sunglasses/kids/',
    slugAliases: ['sunglasses-kids', 'sunglasses/kids'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'sunglasses' && p.specifications?.gender === 'Kids',
  },
  {
    canonicalPath: '/product-category/attachments/',
    slugAliases: ['attachments'],
    matchFn: (p) =>
      p.category?.toLowerCase() === 'attachments' ||
      (p.name || '').toLowerCase().includes('clip-on'),
  },
  {
    canonicalPath: '/product-category/polarized/',
    slugAliases: ['polarized'],
    matchFn: (p) =>
      (p.category?.toLowerCase() === 'sunglasses' &&
        ((p.name || '').toLowerCase().includes('polar') ||
          (p.description || '').toLowerCase().includes('polar'))) ||
      (p.slug || '').toLowerCase().includes('polar'),
  },
  {
    canonicalPath: '/product-category/blue-light-blockers/',
    slugAliases: ['blue-light-blockers'],
    matchFn: (p) =>
      (p.category?.toLowerCase() === 'eyeglasses' &&
        ((p.name || '').toLowerCase().includes('blue') ||
          (p.description || '').toLowerCase().includes('blue'))) ||
      (p.slug || '').toLowerCase().includes('blue'),
  },
];

// Private / utility paths that must NEVER appear in sitemaps
const PRIVATE_PATH_PREFIXES = [
  '/admin',
  '/api/',
  '/checkout',
  '/account',
  '/tracking',
  '/order-confirmation',
  '/confirmation',
  '/try-on',
];

function stripXmlInvalidChars(input: unknown): string {
  if (input === undefined || input === null) return '';
  // Remove XML 1.0 illegal control characters
  return String(input).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
}

export function escapeSitemapXml(input: unknown): string {
  return stripXmlInvalidChars(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeBaseUrl(raw?: string): string {
  const val = (raw || SITE_DOMAIN).trim().replace(/\/+$/, '');
  if (/^https:\/\/(www\.)?specslook\.com$/i.test(val)) {
    return SITE_DOMAIN;
  }
  return val || SITE_DOMAIN;
}

export function formatIsoDate(raw?: string, fallback?: string): string {
  const today = fallback || new Date().toISOString().split('T')[0];
  if (!raw || typeof raw !== 'string') return today;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return today;
}

function maxDate(dates: Array<string | undefined>, fallback: string): string {
  let best = '';
  for (const d of dates) {
    if (!d) continue;
    const norm = formatIsoDate(d, '');
    if (norm && norm > best) best = norm;
  }
  return best || fallback;
}

function isPrivateOrNonIndexablePath(loc: string): boolean {
  const lower = loc.toLowerCase();
  return PRIVATE_PATH_PREFIXES.some((prefix) => lower.includes(prefix));
}

function hasNoIndexOrDraftFlags(entity: any): boolean {
  if (!entity || typeof entity !== 'object') return true;
  const status = String(entity.status || '').trim().toLowerCase();
  if (['draft', 'private', 'archived', 'unpublished', 'deleted', 'hidden'].includes(status)) {
    return true;
  }
  if (entity.draft === true || entity.isDraft === true || entity.private === true) return true;
  if (entity.isPublished === false || entity.published === false || entity.active === false) return true;
  if (entity.noIndex === true || entity.noindex === true || entity.indexable === false) return true;
  return false;
}

/**
 * Published, indexable product filter.
 * Explicitly preserves out-of-stock products (stock <= 0) as long as they remain published & accessible.
 */
export function isProductIndexable(p: Product): boolean {
  if (!p || !p.slug || !p.name) return false;
  if (hasNoIndexOrDraftFlags(p)) return false;
  const slug = String(p.slug).trim();
  if (!slug || slug.includes(' ')) return false;
  if (isPrivateOrNonIndexablePath(`/product/${slug}/`)) return false;
  return true;
}

export function isBlogIndexable(b: BlogPost): boolean {
  if (!b || !b.slug || !b.title) return false;
  if (hasNoIndexOrDraftFlags(b)) return false;
  return true;
}

export function buildEnterpriseSitemapEntries(options: {
  products?: Product[];
  categories?: Category[];
  blogs?: BlogPost[];
  baseUrl?: string;
  imageValidator?: (p: Product) => { all: string[] };
}): {
  staticEntries: SitemapEntry[];
  categoryEntries: SitemapEntry[];
  productEntries: SitemapEntry[];
  blogEntries: SitemapEntry[];
  imageEntries: SitemapEntry[];
  allEntries: SitemapEntry[];
} {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const today = new Date().toISOString().split('T')[0];

  const rawProducts = Array.isArray(options.products) ? options.products : [];
  const indexableProducts = rawProducts.filter(isProductIndexable);
  const latestProductMod = maxDate(
    indexableProducts.map((p) => p.updatedAt || p.createdAt),
    today
  );

  // 1. Static Core Landing Pages (excludes private/checkout/admin routes)
  const staticEntries: SitemapEntry[] = [
    { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily', lastmod: latestProductMod },
    { loc: `${baseUrl}/shop/`, priority: '0.95', changefreq: 'daily', lastmod: latestProductMod },
    { loc: `${baseUrl}/lens-guide/`, priority: '0.92', changefreq: 'weekly', lastmod: today },
    { loc: `${baseUrl}/franchise/`, priority: '0.90', changefreq: 'weekly', lastmod: today },
    { loc: `${baseUrl}/home/home-eyetest/`, priority: '0.90', changefreq: 'weekly', lastmod: today },
    { loc: `${baseUrl}/store/`, priority: '0.85', changefreq: 'weekly', lastmod: today },
    { loc: `${baseUrl}/about/`, priority: '0.80', changefreq: 'weekly', lastmod: today },
    { loc: `${baseUrl}/blog/`, priority: '0.80', changefreq: 'weekly', lastmod: today },
    { loc: `${baseUrl}/contact-us/`, priority: '0.70', changefreq: 'monthly', lastmod: today },
    { loc: `${baseUrl}/terms-and-conditions/`, priority: '0.60', changefreq: 'monthly', lastmod: today },
    { loc: `${baseUrl}/privacy-policy/`, priority: '0.60', changefreq: 'monthly', lastmod: today },
    { loc: `${baseUrl}/return-exchange-warranty/`, priority: '0.70', changefreq: 'monthly', lastmod: today },
  ];

  // 2. Category Pages (aligned with prerendered CATEGORY_CONFIGS + any custom published DB categories)
  const seenCategoryUrls = new Set<string>();
  const knownAliases = new Set<string>();
  const categoryEntries: SitemapEntry[] = [];

  for (const cfg of CANONICAL_CATEGORY_SLUGS) {
    cfg.slugAliases.forEach((a) => knownAliases.add(a.toLowerCase()));
    const loc = `${baseUrl}${cfg.canonicalPath}`;
    if (seenCategoryUrls.has(loc)) continue;
    seenCategoryUrls.add(loc);

    const matchingProducts = indexableProducts.filter(cfg.matchFn);
    const catLastMod = maxDate(
      matchingProducts.map((p) => p.updatedAt || p.createdAt),
      latestProductMod
    );
    const isTopCategory = cfg.canonicalPath.split('/').filter(Boolean).length <= 2;

    categoryEntries.push({
      loc,
      priority: isTopCategory ? '0.90' : '0.85',
      changefreq: 'daily',
      lastmod: catLastMod,
    });
  }

  const dbCategories = Array.isArray(options.categories) ? options.categories : [];
  for (const cat of dbCategories) {
    if (!cat || !cat.slug || hasNoIndexOrDraftFlags(cat)) continue;
    const rawSlug = String(cat.slug).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    if (!rawSlug || knownAliases.has(rawSlug)) continue;
    const loc = `${baseUrl}/product-category/${encodeURIComponent(rawSlug)}/`;
    if (seenCategoryUrls.has(loc) || isPrivateOrNonIndexablePath(loc)) continue;
    seenCategoryUrls.add(loc);

    const matchingProducts = indexableProducts.filter(
      (p) =>
        p.category?.toLowerCase() === rawSlug ||
        p.category?.toLowerCase() === (cat.name || '').toLowerCase() ||
        p.subcategory?.toLowerCase() === rawSlug
    );
    const catLastMod = maxDate(
      [(cat as any).updatedAt, ...matchingProducts.map((p) => p.updatedAt || p.createdAt)],
      latestProductMod
    );
    categoryEntries.push({
      loc,
      priority: '0.85',
      changefreq: 'daily',
      lastmod: catLastMod,
    });
  }

  // 3. Dynamic Blog / Journal Entries (DB blogs with initialBlogs fallback; deduplicated)
  const rawBlogs =
    Array.isArray(options.blogs) && options.blogs.length > 0 ? options.blogs : initialBlogs;
  const seenBlogUrls = new Set<string>();
  const blogEntries: SitemapEntry[] = [];

  for (const post of rawBlogs) {
    if (!isBlogIndexable(post)) continue;
    const cleanSlug = encodeURIComponent(String(post.slug).trim().replace(/^\/+|\/+$/g, ''));
    const loc = `${baseUrl}/blog/${cleanSlug}/`;
    if (seenBlogUrls.has(loc) || isPrivateOrNonIndexablePath(loc)) continue;
    seenBlogUrls.add(loc);

    blogEntries.push({
      loc,
      lastmod: formatIsoDate((post as any).updatedAt || post.publishedAt, today),
      changefreq: 'monthly',
      priority: '0.75',
    });
  }

  // Update /blog/ index lastmod to newest blog post date
  if (blogEntries.length > 0) {
    const newestBlog = maxDate(
      blogEntries.map((b) => b.lastmod),
      today
    );
    const blogIndexEntry = staticEntries.find((s) => s.loc === `${baseUrl}/blog/`);
    if (blogIndexEntry) blogIndexEntry.lastmod = newestBlog;
  }

  // 4. Individual Product Pages (canonical URL, deduplicated, verified HTTPS images, preserves out-of-stock)
  const seenProductUrls = new Set<string>();
  const productEntries: SitemapEntry[] = [];
  const imageEntries: SitemapEntry[] = [];

  for (const p of indexableProducts) {
    const cleanSlug = String(p.slug).trim().replace(/^\/+|\/+$/g, '');
    const canonicalProductUrl = `${baseUrl}/product/${encodeURIComponent(cleanSlug)}/`;
    if (seenProductUrls.has(canonicalProductUrl) || isPrivateOrNonIndexablePath(canonicalProductUrl)) {
      continue;
    }
    seenProductUrls.add(canonicalProductUrl);

    const validatedUrls = options.imageValidator
      ? options.imageValidator(p).all
      : getSafeProductImageList(p).all;

    const cleanDesc = plainTextFromDescription(p.shortDescription || p.description);
    const captionBase = `Specslook ${p.name}${cleanDesc ? ' - ' + cleanDesc : ' - Luxury Eyewear'}`.slice(0, 300);

    const productImages: SitemapImage[] = validatedUrls.slice(0, 10).map((imgLoc, idx) => ({
      loc: imgLoc,
      title: idx === 0 ? p.name : `${p.name} - View ${idx + 1}`,
      caption: captionBase,
    }));

    const modDate = formatIsoDate(p.updatedAt || p.createdAt, today);

    productEntries.push({
      loc: canonicalProductUrl,
      lastmod: modDate,
      changefreq: 'weekly',
      priority: '0.85',
      images: productImages.length > 0 ? productImages : undefined,
    });

    if (productImages.length > 0) {
      imageEntries.push({
        loc: canonicalProductUrl,
        lastmod: modDate,
        changefreq: 'weekly',
        priority: '0.80',
        images: productImages,
      });
    }
  }

  // Include core brand logo/banner image on homepage entry in image sitemap
  imageEntries.unshift({
    loc: `${baseUrl}/`,
    lastmod: latestProductMod,
    changefreq: 'daily',
    priority: '1.0',
    images: [
      {
        loc: resolvePublicImageUrl('/shop-logopng.png'),
        title: 'Specslook Official Luxury Eyewear',
        caption: 'Specslook handcrafted titanium eyeglasses, polarized sunglasses, and 6-in-1 magnetic clip-ons.',
      },
    ],
  });

  // Master deduplicated URL list across pages, categories, blogs, and products
  const seenAll = new Set<string>();
  const allEntries: SitemapEntry[] = [];
  for (const entry of [...staticEntries, ...categoryEntries, ...blogEntries, ...productEntries]) {
    if (!seenAll.has(entry.loc) && !isPrivateOrNonIndexablePath(entry.loc)) {
      seenAll.add(entry.loc);
      allEntries.push(entry);
    }
  }

  return {
    staticEntries,
    categoryEntries,
    productEntries,
    blogEntries,
    imageEntries,
    allEntries,
  };
}

function serializeUrlEntry(entry: SitemapEntry, includeImages: boolean): string {
  const lines: string[] = [
    '  <url>',
    `    <loc>${escapeSitemapXml(entry.loc)}</loc>`,
  ];
  if (entry.lastmod) {
    lines.push(`    <lastmod>${escapeSitemapXml(entry.lastmod)}</lastmod>`);
  }
  lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
  lines.push(`    <priority>${entry.priority}</priority>`);

  if (includeImages && entry.images && entry.images.length > 0) {
    for (const img of entry.images) {
      lines.push('    <image:image>');
      lines.push(`      <image:loc>${escapeSitemapXml(img.loc)}</image:loc>`);
      if (img.title) {
        lines.push(`      <image:title>${escapeSitemapXml(img.title)}</image:title>`);
      }
      if (img.caption) {
        lines.push(`      <image:caption>${escapeSitemapXml(img.caption)}</image:caption>`);
      }
      lines.push('    </image:image>');
    }
  }

  lines.push('  </url>');
  return lines.join('\n');
}

export function serializeUrlsetXml(entries: SitemapEntry[], includeImages = false): string {
  const hasImages = includeImages && entries.some((e) => e.images && e.images.length > 0);
  const header = hasImages
    ? [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ]
    : [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ];

  const body = entries.map((e) => serializeUrlEntry(e, includeImages));
  return [...header, ...body, '</urlset>'].join('\n');
}

/**
 * Shards product entries respecting BOTH:
 * - maxUrlsPerShard (never exceeding Google's 50,000 URL limit)
 * - GOOGLE_SAFE_MAX_BYTES (45 MB, safely below Google's 50 MB limit)
 */
export function shardProductEntries(
  productEntries: SitemapEntry[],
  maxUrlsPerShard = DEFAULT_PRODUCT_SHARD_SIZE
): ProductSitemapShard[] {
  const safeMaxUrls = Math.max(1, Math.min(GOOGLE_MAX_URLS_PER_SITEMAP, Math.floor(maxUrlsPerShard)));
  const today = new Date().toISOString().split('T')[0];

  if (productEntries.length === 0) {
    const emptyXml = serializeUrlsetXml([], true);
    return [
      {
        filename: 'sitemap-products-1.xml',
        page: 1,
        xml: emptyXml,
        urlCount: 0,
        imageCount: 0,
        bytes: Buffer.byteLength(emptyXml, 'utf8'),
        lastmod: today,
      },
    ];
  }

  const shards: ProductSitemapShard[] = [];
  const headerBytes = Buffer.byteLength(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n</urlset>',
    'utf8'
  );

  let currentBatch: SitemapEntry[] = [];
  let currentBytes = headerBytes;

  const flushBatch = () => {
    const page = shards.length + 1;
    const filename = `sitemap-products-${page}.xml`;
    const xml = serializeUrlsetXml(currentBatch, true);
    const bytes = Buffer.byteLength(xml, 'utf8');
    const imageCount = currentBatch.reduce((acc, e) => acc + (e.images?.length || 0), 0);
    const lastmod = maxDate(
      currentBatch.map((e) => e.lastmod),
      today
    );
    shards.push({
      filename,
      page,
      xml,
      urlCount: currentBatch.length,
      imageCount,
      bytes,
      lastmod,
    });
    currentBatch = [];
    currentBytes = headerBytes;
  };

  for (const entry of productEntries) {
    const entryXml = serializeUrlEntry(entry, true);
    const entryBytes = Buffer.byteLength(entryXml, 'utf8') + 1;

    if (
      currentBatch.length > 0 &&
      (currentBatch.length >= safeMaxUrls || currentBytes + entryBytes > GOOGLE_SAFE_MAX_BYTES)
    ) {
      flushBatch();
    }

    currentBatch.push(entry);
    currentBytes += entryBytes;
  }

  if (currentBatch.length > 0) {
    flushBatch();
  }

  return shards;
}

export function serializeSitemapIndexXml(
  references: Array<{ loc: string; lastmod?: string }>
): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];
  for (const ref of references) {
    lines.push('  <sitemap>');
    lines.push(`    <loc>${escapeSitemapXml(ref.loc)}</loc>`);
    if (ref.lastmod) {
      lines.push(`    <lastmod>${escapeSitemapXml(ref.lastmod)}</lastmod>`);
    }
    lines.push('  </sitemap>');
  }
  lines.push('</sitemapindex>');
  return lines.join('\n');
}

/**
 * Generates the complete Enterprise Sitemap Architecture bundle:
 * - sitemap.xml (Sitemap Index)
 * - sitemap-pages.xml
 * - sitemap-categories.xml
 * - sitemap-blog.xml
 * - sitemap-products-1.xml (+ additional shards if needed)
 * - sitemap-images.xml
 */
export function buildEnterpriseSitemaps(options: {
  products?: Product[];
  categories?: Category[];
  blogs?: BlogPost[];
  baseUrl?: string;
  maxUrlsPerShard?: number;
  imageValidator?: (p: Product) => { all: string[] };
}): EnterpriseSitemapBundle {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const today = new Date().toISOString().split('T')[0];

  const entries = buildEnterpriseSitemapEntries({
    products: options.products,
    categories: options.categories,
    blogs: options.blogs,
    baseUrl,
    imageValidator: options.imageValidator,
  });

  const pagesXml = serializeUrlsetXml(entries.staticEntries, false);
  const categoriesXml = serializeUrlsetXml(entries.categoryEntries, false);
  const blogXml = serializeUrlsetXml(entries.blogEntries, false);
  const imagesXml = serializeUrlsetXml(entries.imageEntries, true);
  const productShards = shardProductEntries(entries.productEntries, options.maxUrlsPerShard);

  const pagesLastmod = maxDate(entries.staticEntries.map((e) => e.lastmod), today);
  const categoriesLastmod = maxDate(entries.categoryEntries.map((e) => e.lastmod), today);
  const blogLastmod = maxDate(entries.blogEntries.map((e) => e.lastmod), today);
  const imagesLastmod = maxDate(entries.imageEntries.map((e) => e.lastmod), today);

  const indexReferences: Array<{ loc: string; lastmod: string }> = [
    { loc: `${baseUrl}/sitemap-pages.xml`, lastmod: pagesLastmod },
    { loc: `${baseUrl}/sitemap-categories.xml`, lastmod: categoriesLastmod },
    { loc: `${baseUrl}/sitemap-blog.xml`, lastmod: blogLastmod },
    ...productShards.map((shard) => ({
      loc: `${baseUrl}/${shard.filename}`,
      lastmod: shard.lastmod,
    })),
    { loc: `${baseUrl}/sitemap-images.xml`, lastmod: imagesLastmod },
  ];

  const indexXml = serializeSitemapIndexXml(indexReferences);

  const files: Record<string, string> = {
    'sitemap.xml': indexXml,
    'sitemap-pages.xml': pagesXml,
    'sitemap-categories.xml': categoriesXml,
    'sitemap-blog.xml': blogXml,
    'sitemap-images.xml': imagesXml,
  };
  for (const shard of productShards) {
    files[shard.filename] = shard.xml;
  }

  const imageCount = entries.imageEntries.reduce((sum, e) => sum + (e.images?.length || 0), 0);

  return {
    baseUrl,
    generatedAt: new Date().toISOString(),
    indexXml,
    pagesXml,
    categoriesXml,
    blogXml,
    imagesXml,
    productShards,
    files,
    counts: {
      totalUrls: entries.allEntries.length,
      staticCount: entries.staticEntries.length,
      categoryCount: entries.categoryEntries.length,
      productCount: entries.productEntries.length,
      blogCount: entries.blogEntries.length,
      imageCount,
      shardCount: productShards.length,
      filesCount: Object.keys(files).length,
    },
    entries,
  };
}
