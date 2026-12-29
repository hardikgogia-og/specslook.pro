import fs from 'fs';
import path from 'path';
import type { BlogPost, Category, Product } from '../types.ts';
import { dbService } from './db.ts';
import { validateProductImagesForFeed } from './productImages.ts';
import {
  buildEnterpriseSitemapEntries,
  buildEnterpriseSitemaps,
  DEFAULT_PRODUCT_SHARD_SIZE,
  type EnterpriseSitemapBundle,
  type SitemapEntry,
  SITE_DOMAIN,
} from './sitemapCore.ts';

export { SITE_DOMAIN, type SitemapEntry, type EnterpriseSitemapBundle };

export interface SitemapGenerationResult {
  xml: string;
  urlCount: number;
  staticCount: number;
  categoryCount: number;
  productCount: number;
  blogCount: number;
  imageCount: number;
  shardCount: number;
  filesCount: number;
  bundle: EnterpriseSitemapBundle;
}

// Efficient in-memory server-side sitemap cache keyed by catalog fingerprint + baseUrl
let sitemapCache: {
  key: string;
  createdAtMs: number;
  bundle: EnterpriseSitemapBundle;
} | null = null;

const SITEMAP_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes; also invalidated on every mutation

export function invalidateSitemapCache(): void {
  sitemapCache = null;
}

function computeCatalogFingerprint(
  products: Product[],
  categories: Category[],
  blogs: BlogPost[]
): string {
  const prodHead = products
    .map((p) => `${p.id}:${p.slug}:${p.updatedAt || p.createdAt || ''}:${(p.images || []).length}`)
    .join('|');
  const catHead = categories.map((c) => `${c.id}:${c.slug}:${c.name}`).join('|');
  const blogHead = blogs.map((b) => `${b.id}:${b.slug}:${b.publishedAt || ''}`).join('|');
  return `${products.length}#${categories.length}#${blogs.length}#${prodHead.length}#${catHead.length}#${blogHead.length}#${prodHead.slice(0, 512)}#${catHead.slice(0, 256)}#${blogHead.slice(0, 256)}`;
}

/**
 * Returns canonical entries (backward-compatible signature + imageEntries)
 */
export function getSitemapEntries(
  products: Product[],
  baseUrl = SITE_DOMAIN,
  categories?: Category[],
  blogs?: BlogPost[]
) {
  return buildEnterpriseSitemapEntries({
    products,
    categories: categories ?? dbService.getCategories(),
    blogs: blogs ?? dbService.getBlogs(),
    baseUrl,
    imageValidator: (p) => validateProductImagesForFeed(p),
  });
}

/**
 * Generates (and caches) the complete Enterprise Sitemap Architecture bundle:
 * - sitemap.xml (Sitemap Index)
 * - sitemap-pages.xml
 * - sitemap-categories.xml
 * - sitemap-blog.xml
 * - sitemap-products-1.xml (+ automatic shards if needed)
 * - sitemap-images.xml
 */
export function getEnterpriseSitemapBundle(options: {
  products?: Product[];
  categories?: Category[];
  blogs?: BlogPost[];
  baseUrl?: string;
  maxUrlsPerShard?: number;
  bypassCache?: boolean;
} = {}): EnterpriseSitemapBundle {
  const products = options.products || dbService.getProducts();
  const categories = options.categories || dbService.getCategories();
  const blogs = options.blogs || dbService.getBlogs();
  const baseUrl = options.baseUrl || SITE_DOMAIN;
  const maxUrlsPerShard = options.maxUrlsPerShard || DEFAULT_PRODUCT_SHARD_SIZE;

  const cacheKey = `${baseUrl}::${maxUrlsPerShard}::${computeCatalogFingerprint(products, categories, blogs)}`;
  if (
    !options.bypassCache &&
    sitemapCache &&
    sitemapCache.key === cacheKey &&
    Date.now() - sitemapCache.createdAtMs < SITEMAP_CACHE_TTL_MS
  ) {
    return sitemapCache.bundle;
  }

  const bundle = buildEnterpriseSitemaps({
    products,
    categories,
    blogs,
    baseUrl,
    maxUrlsPerShard,
    imageValidator: (p) => validateProductImagesForFeed(p),
  });

  if (!options.bypassCache) {
    sitemapCache = {
      key: cacheKey,
      createdAtMs: Date.now(),
      bundle,
    };
  }

  return bundle;
}

/**
 * Backward-compatible entrypoint returning the Sitemap Index XML alongside aggregate counts.
 */
export function generateSitemapXml(
  products: Product[],
  options: { baseUrl?: string; includeImages?: boolean; categories?: Category[]; blogs?: BlogPost[]; maxUrlsPerShard?: number } = {}
): SitemapGenerationResult {
  const bundle = getEnterpriseSitemapBundle({
    products,
    categories: options.categories,
    blogs: options.blogs,
    baseUrl: options.baseUrl || SITE_DOMAIN,
    maxUrlsPerShard: options.maxUrlsPerShard,
  });

  return {
    xml: bundle.indexXml,
    urlCount: bundle.counts.totalUrls,
    staticCount: bundle.counts.staticCount,
    categoryCount: bundle.counts.categoryCount,
    productCount: bundle.counts.productCount,
    blogCount: bundle.counts.blogCount,
    imageCount: bundle.counts.imageCount,
    shardCount: bundle.counts.shardCount,
    filesCount: bundle.counts.filesCount,
    bundle,
  };
}

function cleanupStaleProductShards(dir: string, validFilenames: Set<string>): void {
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir)) {
    if (/^sitemap-products-\d+\.xml$/i.test(file) && !validFilenames.has(file)) {
      try {
        fs.unlinkSync(path.join(dir, file));
      } catch {
        // ignore cleanup error
      }
    }
  }
}

/**
 * Persists sitemap.xml (index) and ALL sub-sitemaps (pages, categories, blog, images, product shards)
 * to public/ and dist/, while refreshing the in-memory cache.
 */
export function saveSitemapFiles(options: {
  products?: Product[];
  categories?: Category[];
  blogs?: BlogPost[];
  baseUrl?: string;
  maxUrlsPerShard?: number;
} = {}): {
  success: boolean;
  urlCount: number;
  publicPath: string;
  distPath?: string;
  writtenFiles: string[];
  result: SitemapGenerationResult;
} {
  invalidateSitemapCache();
  const products = options.products || dbService.getProducts();
  const result = generateSitemapXml(products, {
    baseUrl: options.baseUrl || SITE_DOMAIN,
    categories: options.categories,
    blogs: options.blogs,
    maxUrlsPerShard: options.maxUrlsPerShard,
  });

  const publicDir = path.join(process.cwd(), 'public');
  const distDir = path.join(process.cwd(), 'dist');

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const validFilenames = new Set(Object.keys(result.bundle.files));
  cleanupStaleProductShards(publicDir, validFilenames);

  const writtenFiles: string[] = [];
  for (const [filename, xml] of Object.entries(result.bundle.files)) {
    fs.writeFileSync(path.join(publicDir, filename), xml, 'utf8');
    writtenFiles.push(filename);
  }

  let distPath: string | undefined;
  if (fs.existsSync(distDir)) {
    cleanupStaleProductShards(distDir, validFilenames);
    for (const [filename, xml] of Object.entries(result.bundle.files)) {
      fs.writeFileSync(path.join(distDir, filename), xml, 'utf8');
    }
    distPath = path.join(distDir, 'sitemap.xml');
  }

  return {
    success: true,
    urlCount: result.urlCount,
    publicPath: path.join(publicDir, 'sitemap.xml'),
    distPath,
    writtenFiles,
    result,
  };
}
