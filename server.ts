import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import http from 'http';
import fs from 'fs';
import crypto from 'crypto';
import cors from 'cors';
import compression from 'compression';
import { dbService } from './src/server/db.ts';
import { renderFranchiseHtml } from './src/server/franchisePrerender.ts';
import { generateMerchantFeedXml, getMerchantDiagnostics } from './src/server/merchantFeed.ts';
import { auditAllProductImages, extractAndPersistDataUri, probeImageUrlAccessible } from './src/server/productImages.ts';
import { renderProductHtml } from './src/server/productPrerender.ts';
import { renderHomeHtml, renderCategoryHtml, renderStaticPageHtml, render404Html, isSpamOrHackedPath, CATEGORY_CONFIGS } from './src/server/pagePrerender.ts';
import { getEnterpriseSitemapBundle, saveSitemapFiles, SITE_DOMAIN } from './src/server/sitemapGenerator.ts';
import { generateLlmsTxt, generateLlmsFullTxt, saveLlmsFiles } from './src/server/llmsGenerator.ts';
import {
  deleteProductReviewFromMerchantApi,
  generateProductReviewsFeedXml,
  getMerchantReviewsStatus,
  saveProductReviewsFeedFiles,
  syncAllProductReviewsToMerchantApi,
  syncProductReviewToMerchantApi
} from './src/server/merchantReviews.ts';
import {
  deleteProductFromMerchantApi,
  getMerchantProductsStatus,
  saveMerchantFeedFiles,
  syncAllProductsToMerchantApi,
  syncProductToMerchantApi
} from './src/server/merchantProducts.ts';
import {
  getPayUConfig,
  generatePayURequestHash,
  verifyPayUResponseHash,
  createPayUPaymentLink,
  verifyPayUPaymentLinkStatus,
  sanitizePayUField,
  resolvePublicBaseUrl
} from './src/server/payu.ts';
import { getEmailEnvConfig, isValidEmailAddress } from './api/_email/config';
import { listEmailLogs } from './api/_email/logger';
import {
  fetchOrderFromFirestore,
  notifyCancellationRequest,
  notifyOrderStatusChange,
  notifyOrderUpdate,
  notifyPaymentFailed,
  notifyPaymentPending,
  notifyPaymentSuccess,
  notifyPaymentVerificationIssue,
  notifyProductReviewRequest,
  notifyRefundEvent,
  notifySupportInquiry,
  orderToEmailSnapshot,
  sendEmailWithReliability,
} from './api/_email/service';
import { buildAdminSystemAlertTemplate } from './api/_email/templates';

const app = express();
const PORT = 3000;

// High-performance gzip/deflate response compression
app.use(compression({
  threshold: 1024,
  level: 6,
}));

// Ensure public/uploads directory exists for system image uploads (safe on read-only environments like Vercel)
const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch {
  // Graceful fallback for read-only serverless filesystems
}

// Enable CORS and rich JSON body parsing (including base64 product images from local system)
// Canonical Host Enforcement: 301 permanent redirect apex domain (specslook.com) to https://www.specslook.com
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'GET' && !req.url.startsWith('/api')) {
    const host = req.headers['x-forwarded-host'] || req.headers.host || '';
    const hostStr = Array.isArray(host) ? host[0] : host;
    const cleanHost = hostStr.split(':')[0].toLowerCase();
    if (cleanHost === 'specslook.com') {
      return res.redirect(301, 'https://www.specslook.com' + (req.originalUrl || req.url));
    }
  }
  next();
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Security and encryption headers
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  next();
});

// Defense against casino spam, slot injections & malicious crawlers (Return HTTP 404 Not Found)
app.use((req: Request, res: Response, next: NextFunction) => {
  if (isSpamOrHackedPath(req.path, req.url)) {
    res.status(404);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    const distPath = path.join(process.cwd(), 'dist');
    const notFoundPath = path.join(distPath, '404.html');
    if (fs.existsSync(notFoundPath)) {
      return res.sendFile(notFoundPath);
    }
    const distHtml = path.join(distPath, 'index.html');
    const template = fs.existsSync(distHtml) ? fs.readFileSync(distHtml, 'utf8') : '<!doctype html><html><head><title>404 Not Found</title></head><body><h1>404 Not Found</h1></body></html>';
    return res.send(render404Html(template));
  }
  next();
});

// Helper to parse cookies from incoming requests without external dependencies
function parseCookies(req: Request): Record<string, string> {
  const list: Record<string, string> = {};
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return list;
  cookieHeader.split(';').forEach(cookie => {
    const parts = cookie.split('=');
    const name = parts.shift()?.trim();
    if (name) {
      list[name] = decodeURIComponent(parts.join('='));
    }
  });
  return list;
}

// Default API responses to no-store so dynamic mutations/admin updates never serve stale auth or mutations;
// public read-only catalog endpoints override via setPublicApiCache below.
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
  next();
});

function setPublicApiCache(res: Response, maxAgeSec: number = 60, swrSec: number = 300) {
  res.removeHeader('Pragma');
  res.removeHeader('Expires');
  res.removeHeader('Surrogate-Control');
  res.setHeader('Cache-Control', `public, max-age=${maxAgeSec}, stale-while-revalidate=${swrSec}`);
}

// Normalize URL in case serverless / proxy rewrites stripped the /api prefix or redirected through /api/index
app.use((req: Request, res: Response, next: NextFunction) => {
  // If Vercel catch-all route passed path param (string or array)
  if (req.query && req.query.path) {
    const rawPath = req.query.path;
    const subpath = Array.isArray(rawPath) ? rawPath.join('/') : String(rawPath);
    if (subpath && !req.url.includes(subpath)) {
      req.url = '/api/' + subpath.replace(/^\//, '');
    }
  }

  const matchedPath = (req.headers['x-matched-path'] || req.headers['x-vercel-matched-path']) as string | undefined;
  if (matchedPath && matchedPath.startsWith('/api') && !matchedPath.includes('index') && !matchedPath.includes('[...path]')) {
    req.url = matchedPath;
  } else if (req.url) {
    if (req.url.startsWith('/api/index/')) {
      req.url = req.url.replace(/^\/api\/index\//, '/api/');
    } else if (req.url === '/api/index') {
      req.url = '/api';
    }

    if (!req.url.startsWith('/api') && !req.url.startsWith('/uploads') && !req.url.startsWith('/assets')) {
      // Clean path to verify if it is a frontend SPA route
      const cleanPath = req.url.split('?')[0].replace(/\/+$/, '') || '/';
      const isFrontendSpaRoute =
        cleanPath === '/admin' ||
        cleanPath === '' ||
        cleanPath === '/' ||
        cleanPath === '/home' ||
        cleanPath === '/store' ||
        cleanPath === '/stores' ||
        cleanPath === '/shop' ||
        cleanPath === '/eyeglasses' ||
        cleanPath === '/eyewear' ||
        cleanPath === '/specs' ||
        cleanPath === '/sunglasses' ||
        cleanPath === '/shades' ||
        cleanPath === '/attachments' ||
        cleanPath === '/polarized' ||
        cleanPath === '/checkout' ||
        cleanPath === '/cart' ||
        cleanPath === '/tracking' ||
        cleanPath === '/account' ||
        cleanPath === '/about' ||
        cleanPath === '/contact' ||
        cleanPath === '/contact-us' ||
        cleanPath === '/terms' ||
        cleanPath === '/terms-and-conditions' ||
        cleanPath === '/privacy' ||
        cleanPath === '/privacy-policy' ||
        cleanPath === '/return-exchange-warranty' ||
        cleanPath === '/return-policy' ||
        cleanPath === '/returns' ||
        cleanPath === '/refund-policy' ||
        cleanPath === '/warranty' ||
        cleanPath === '/blog' ||
        cleanPath === '/blogs' ||
        cleanPath.startsWith('/blog/') ||
        cleanPath.startsWith('/product/') ||
        cleanPath.startsWith('/product-category/') ||
        cleanPath === '/home-eyetest' ||
        cleanPath === '/home/home-eyetest' ||
        cleanPath === '/lens-guide' ||
        cleanPath === '/franchise';

      if (!isFrontendSpaRoute) {
        const prefixes = [
          '/products', '/categories', '/orders', '/stores', '/auth', '/admin',
          '/blogs', '/banners', '/coupons', '/reviews', '/health', '/upload',
          '/payments', '/payu'
        ];
        if (prefixes.some(p => req.url.startsWith(p))) {
          req.url = '/api' + req.url;
        }
      }
    }
  }
  next();
});

// 301 Permanent Redirects for legacy & shorthand URLs to preserve search equity without chains or loops
const legacy301Redirects: Record<string, string> = {
  '/category/eyeglasses': '/product-category/eyeglasses/',
  '/category/eyeglasses/': '/product-category/eyeglasses/',
  '/category/sunglasses': '/product-category/sunglasses/',
  '/category/sunglasses/': '/product-category/sunglasses/',
  '/category/optical': '/product-category/eyeglasses/',
  '/category/optical/': '/product-category/eyeglasses/',
  '/category/eyewear': '/product-category/eyeglasses/',
  '/category/eyewear/': '/product-category/eyeglasses/',
  '/category/frames': '/product-category/eyeglasses/',
  '/category/frames/': '/product-category/eyeglasses/',
  '/category/shades': '/product-category/sunglasses/',
  '/category/shades/': '/product-category/sunglasses/',
  '/category/attachments': '/product-category/attachments/',
  '/category/attachments/': '/product-category/attachments/',
  '/category/polarized': '/product-category/polarized/',
  '/category/polarized/': '/product-category/polarized/',
  '/home': '/',
  '/home/': '/',
  '/eyeglasses': '/product-category/eyeglasses/',
  '/eyeglasses/': '/product-category/eyeglasses/',
  '/eyewear': '/product-category/eyeglasses/',
  '/eyewear/': '/product-category/eyeglasses/',
  '/specs': '/product-category/eyeglasses/',
  '/specs/': '/product-category/eyeglasses/',
  '/sunglasses': '/product-category/sunglasses/',
  '/sunglasses/': '/product-category/sunglasses/',
  '/shades': '/product-category/sunglasses/',
  '/shades/': '/product-category/sunglasses/',
  '/attachments': '/product-category/attachments/',
  '/attachments/': '/product-category/attachments/',
  '/polarized': '/product-category/polarized/',
  '/polarized/': '/product-category/polarized/',
  '/about-us': '/about/',
  '/about-us/': '/about/',
  '/stores': '/store/',
  '/stores/': '/store/',
  '/contact': '/contact-us/',
  '/contact/': '/contact-us/',
  '/home-eyetest': '/home/home-eyetest/',
  '/home-eyetest/': '/home/home-eyetest/',
  '/eyetest': '/home/home-eyetest/',
  '/eyetest/': '/home/home-eyetest/',
  '/cart': '/checkout/',
  '/cart/': '/checkout/',
  '/my-account': '/account/',
  '/my-account/': '/account/',
  '/terms': '/terms-and-conditions/',
  '/terms/': '/terms-and-conditions/',
  '/privacy': '/privacy-policy/',
  '/privacy/': '/privacy-policy/',
  '/return-policy': '/return-exchange-warranty/',
  '/return-policy/': '/return-exchange-warranty/',
  '/returns': '/return-exchange-warranty/',
  '/returns/': '/return-exchange-warranty/',
  '/refund-policy': '/return-exchange-warranty/',
  '/refund-policy/': '/return-exchange-warranty/',
  '/warranty': '/return-exchange-warranty/',
  '/warranty/': '/return-exchange-warranty/',
  '/product/titanium-aviator-polarized-chromance': '/product/titanium-aviator-polarized-polarvue/',
  '/product/titanium-aviator-polarized-chromance/': '/product/titanium-aviator-polarized-polarvue/'
};

app.use((req: Request, res: Response, next: NextFunction) => {
  const target = legacy301Redirects[req.path];
  if (target) {
    // 301 permanent redirect directly to destination without chain or loop
    return res.redirect(301, target);
  }
  next();
});

// 1. Google Merchant Center Feed (Public XML endpoint: https://www.specslook.com/merchant-feed.xml)
app.get(['/merchant-feed.xml', '/merchant-feed', '/api/merchant-feed.xml', '/api/merchant-feed'], (_req: Request, res: Response) => {
  try {
    const products = dbService.getProducts();
    const xml = generateMerchantFeedXml(products);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    return res.send(xml);
  } catch (err: any) {
    console.error('Error generating Google Merchant feed:', err);
    return res.status(500).send('Error generating Google Merchant feed');
  }
});

// 2. Google Merchant Center Diagnostics Route (add ?verify=true to live-probe external image URLs)
app.get(['/api/merchant-diagnostics', '/api/admin/merchant-diagnostics', '/merchant-diagnostics'], async (req: Request, res: Response) => {
  try {
    const products = dbService.getProducts();
    const diagnostics = getMerchantDiagnostics(products);

    if (String(req.query.verify || '').toLowerCase() === 'true') {
      const externalUrls = new Set<string>();
      for (const item of diagnostics.productsSummary) {
        if (item.image && /^https:\/\//i.test(item.image) && !item.image.startsWith('https://www.specslook.com/uploads/')) {
          externalUrls.add(item.image);
        }
      }
      const probeEntries = await Promise.all(
        Array.from(externalUrls).slice(0, 40).map(async (u) => [u, await probeImageUrlAccessible(u, 4000)] as const)
      );
      const probeMap = new Map(probeEntries);
      const inaccessibleImages = probeEntries
        .filter(([, result]) => !result.ok)
        .map(([url, result]) => ({ url, status: result.status, contentType: result.contentType, reason: result.reason }));

      res.setHeader('Cache-Control', 'no-cache');
      return res.json({
        ...diagnostics,
        liveCheck: {
          checkedCount: probeEntries.length,
          inaccessibleCount: inaccessibleImages.length,
          inaccessibleImages,
        },
        productsSummary: diagnostics.productsSummary.map((item) => {
          const probe = probeMap.get(item.image);
          if (probe && !probe.ok) {
            return {
              ...item,
              isEligible: false,
              issues: [...item.issues, `Inaccessible Image (${probe.reason || probe.status})`],
            };
          }
          return item;
        }),
      });
    }

    res.setHeader('Cache-Control', 'no-cache');
    return res.json(diagnostics);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate merchant diagnostics: ' + err.message });
  }
});

// 2.5 Google Merchant Center Product Reviews Feed XML (v2.3) & Data Source 10808654970 Status/Sync
app.get(['/product-reviews-feed.xml', '/product-reviews-feed', '/api/product-reviews-feed.xml', '/api/product-reviews-feed'], (_req: Request, res: Response) => {
  try {
    const xml = generateProductReviewsFeedXml(dbService.getAllReviews(), dbService.getProducts());
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=900, stale-while-revalidate=1800');
    res.setHeader('X-Robots-Tag', 'all');
    return res.send(xml);
  } catch (err: any) {
    console.error('Error generating product reviews feed:', err);
    return res.status(500).send('Error generating product reviews feed');
  }
});

app.get(['/api/merchant-reviews/status', '/api/admin/merchant-reviews/status'], requireAdminAuth, (_req: Request, res: Response) => {
  return res.json(getMerchantReviewsStatus(dbService.getAllReviews(), dbService.getProducts()));
});

app.post(['/api/merchant-reviews/sync', '/api/admin/merchant-reviews/sync'], requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const products = dbService.getProducts();
    const reviews = dbService.getAllReviews();
    const feedInfo = saveProductReviewsFeedFiles(reviews, products);
    saveLlmsFiles({ products, reviews });
    const syncResult = await syncAllProductReviewsToMerchantApi(reviews, products);
    return res.json({
      success: true,
      feed: feedInfo,
      sync: syncResult,
      status: getMerchantReviewsStatus(reviews, products)
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to sync product reviews' });
  }
});

// 2.6 Google Merchant Center Products Data Source 10808299676 (SPECSLOOK WEBSITE) Status & Sync
app.get(['/api/merchant-products/status', '/api/admin/merchant-products/status'], requireAdminAuth, (_req: Request, res: Response) => {
  return res.json(getMerchantProductsStatus(dbService.getProducts()));
});

app.post(['/api/merchant-products/sync', '/api/admin/merchant-products/sync'], requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const products = dbService.getProducts();
    const reviews = dbService.getAllReviews();
    const feedInfo = saveMerchantFeedFiles(products);
    saveSitemapFiles({ products });
    saveLlmsFiles({ products, reviews });
    const syncResult = await syncAllProductsToMerchantApi(products);
    return res.json({
      success: true,
      feed: feedInfo,
      sync: syncResult,
      status: getMerchantProductsStatus(products)
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to sync products to Google Merchant Center' });
  }
});

// 3. Enterprise XML Sitemap Architecture (Sitemap Index + Pages, Categories, Blog, Sharded Products, Images)
function sendSitemapXmlResponse(res: Response, xml: string) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
  res.setHeader('X-Robots-Tag', 'all');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).send(xml);
}

function serveNamedSitemap(filename: string, res: Response) {
  try {
    const bundle = getEnterpriseSitemapBundle({ baseUrl: SITE_DOMAIN });
    const xml = bundle.files[filename];
    if (!xml) {
      return res.status(404).type('text/plain').send(`Sitemap not found: ${filename}`);
    }
    return sendSitemapXmlResponse(res, xml);
  } catch (err: any) {
    console.error(`Error generating ${filename}:`, err);
    try {
      const publicPath = path.join(process.cwd(), 'public', filename);
      const distPath = path.join(process.cwd(), 'dist', filename);
      const targetPath = fs.existsSync(publicPath) ? publicPath : (fs.existsSync(distPath) ? distPath : null);
      if (targetPath) {
        return sendSitemapXmlResponse(res, fs.readFileSync(targetPath, 'utf8'));
      }
    } catch (diskErr) {
      console.warn(`Fallback disk read failed for ${filename}:`, diskErr);
    }
    return res.status(500).send(`Error generating sitemap: ${filename}`);
  }
}

app.get(['/sitemap.xml', '/api/sitemap.xml', '/api/sitemap'], (_req: Request, res: Response) => {
  return serveNamedSitemap('sitemap.xml', res);
});

app.get(['/sitemap-pages.xml', '/api/sitemap-pages.xml'], (_req: Request, res: Response) => {
  return serveNamedSitemap('sitemap-pages.xml', res);
});

app.get(['/sitemap-categories.xml', '/api/sitemap-categories.xml'], (_req: Request, res: Response) => {
  return serveNamedSitemap('sitemap-categories.xml', res);
});

app.get(['/sitemap-blog.xml', '/api/sitemap-blog.xml'], (_req: Request, res: Response) => {
  return serveNamedSitemap('sitemap-blog.xml', res);
});

app.get(['/sitemap-images.xml', '/api/sitemap-images.xml'], (_req: Request, res: Response) => {
  return serveNamedSitemap('sitemap-images.xml', res);
});

app.get(['/sitemap-products-:page.xml', '/api/sitemap-products-:page.xml'], (req: Request, res: Response) => {
  const pageNum = parseInt(String(req.params.page || ''), 10);
  if (!Number.isFinite(pageNum) || pageNum < 1) {
    return res.status(404).type('text/plain').send('Invalid product sitemap page');
  }
  return serveNamedSitemap(`sitemap-products-${pageNum}.xml`, res);
});

// 4. Robots.txt (Unblocked for Googlebot, Google-Extended/Gemini, and AI search crawlers)
app.get('/robots.txt', (_req: Request, res: Response) => {
  const robotsPath = path.join(process.cwd(), 'public', 'robots.txt');
  if (fs.existsSync(robotsPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'all');
    return res.sendFile(robotsPath);
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'all');
  return res.send(`User-agent: *
Allow: /
Allow: /uploads/
Allow: /assets/
Allow: /merchant-feed.xml
Allow: /sitemap.xml
Allow: /llms.txt
Allow: /llms-full.txt
Disallow: /admin
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

User-agent: Google-Extended
Allow: /
Allow: /llms.txt
Allow: /llms-full.txt
Disallow: /admin
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

User-agent: GPTBot
Allow: /
Allow: /llms.txt
Allow: /llms-full.txt
Disallow: /admin
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

User-agent: PerplexityBot
Allow: /
Allow: /llms.txt
Allow: /llms-full.txt
Disallow: /admin
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

User-agent: ClaudeBot
Allow: /
Allow: /llms.txt
Allow: /llms-full.txt
Disallow: /admin
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

Sitemap: https://www.specslook.com/sitemap.xml
`);
});

// 4.5 AI & Gemini Crawler Feeds (llms.txt & llms-full.txt with all products & verified reviews)
app.get('/llms.txt', (_req: Request, res: Response) => {
  try {
    const txt = generateLlmsTxt(dbService.getProducts(), dbService.getAllReviews());
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    res.setHeader('X-Robots-Tag', 'all');
    return res.send(txt);
  } catch (err) {
    console.error('Error generating llms.txt:', err);
    return res.status(500).send('Error generating llms.txt');
  }
});

app.get('/llms-full.txt', (_req: Request, res: Response) => {
  try {
    const txt = generateLlmsFullTxt(dbService.getProducts(), dbService.getAllReviews());
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    res.setHeader('X-Robots-Tag', 'all');
    return res.send(txt);
  } catch (err) {
    console.error('Error generating llms-full.txt:', err);
    return res.status(500).send('Error generating llms-full.txt');
  }
});

// Serve uploaded photos statically with high-performance caching
app.use('/uploads', express.static(uploadsDir, { maxAge: '30d', immutable: true }));
app.use('/public/uploads', express.static(uploadsDir, { maxAge: '30d', immutable: true }));

// Serve public static assets (stores, logos, icons, fonts)
// Mount /assets first so immutable 30d caching is applied instead of being shadowed by publicDir's 7d header
const publicDir = path.join(process.cwd(), 'public');
app.use('/assets', express.static(path.join(publicDir, 'assets'), { maxAge: '30d', immutable: true }));
app.use(express.static(publicDir, {
  maxAge: '7d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('specslook_db.json') || filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

// Fallback dynamic photo server for serverless or multi-folder deployments
app.get(['/uploads/:filename', '/api/uploads/:filename', '/public/uploads/:filename'], (req: Request, res: Response) => {
  const filename = path.basename(req.params.filename);
  const possiblePaths = [
    path.join(uploadsDir, filename),
    path.join('/tmp', 'uploads', filename),
    path.join(process.cwd(), 'dist', 'uploads', filename),
    path.join(process.cwd(), 'public', 'uploads', filename)
  ];
  for (const p of possiblePaths) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).isFile() && fs.statSync(p).size > 0) {
        res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
        return res.sendFile(p);
      }
    } catch {}
  }
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.status(404).json({ error: 'Image not found' });
});

// Active admin session tokens & HMAC session secret
const activeAdminTokens = new Set<string>();
const ADMIN_SESSION_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_ALLOWED_ADMIN_EMAILS = [
  'hardikgogia175@gmail.com',
  'honeygogia@specslook.com',
  'honey@specslook.com',
];

function getAllowedAdminEmails(): Set<string> {
  const fromEnv = (process.env.ADMIN_ALLOWED_EMAILS || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ADMIN_EMAILS, ...fromEnv]);
}

function getFirebaseProjectId(): string {
  if (process.env.VITE_FIREBASE_PROJECT_ID) {
    return process.env.VITE_FIREBASE_PROJECT_ID.trim();
  }
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed?.projectId) return String(parsed.projectId);
    }
  } catch {}
  return '';
}

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function fetchGoogleSecureTokenCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedGoogleCerts && cachedGoogleCerts.expiresAt > now) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Failed to fetch Firebase verification certificates (${resp.status})`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  cachedGoogleCerts = { certs, expiresAt: now + ttlMs };
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  name: string;
}> {
  const parts = String(idToken || '').trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));

  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Unsupported Firebase token signature algorithm');
  }

  let certs = await fetchGoogleSecureTokenCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await fetchGoogleSecureTokenCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error('Unknown Firebase signing key');
  }

  const signatureValid = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`),
    pem,
    Buffer.from(sigB64, 'base64url')
  );
  if (!signatureValid) {
    throw new Error('Invalid Firebase ID token signature');
  }

  const projectId = getFirebaseProjectId();
  const nowSec = Math.floor(Date.now() / 1000);
  if (!projectId || payload.aud !== projectId) {
    throw new Error('Firebase token audience mismatch');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Firebase token issuer mismatch');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Firebase token missing subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Firebase ID token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 120) {
    throw new Error('Firebase ID token issued in the future');
  }
  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    throw new Error('Verified Google email is required');
  }

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : payload.email.split('@')[0],
  };
}

interface AdminSessionUser {
  id: string;
  username: string;
  role: string;
  name: string;
  email: string;
}

function signAdminToken(user: AdminSessionUser): string {
  const payload = {
    user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payloadB64).digest('base64url');
  const token = `sl_adm_${payloadB64}.${sig}`;
  activeAdminTokens.add(token);
  return token;
}

function decodeVerifiedAdminToken(token: string): AdminSessionUser | null {
  if (!token || !token.startsWith('sl_adm_')) return null;
  const raw = token.slice('sl_adm_'.length);
  const dotIdx = raw.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now() || !parsed.user) {
      return null;
    }
    return parsed.user as AdminSessionUser;
  } catch {
    return null;
  }
}

function isCrossSiteRequest(req: Request): boolean {
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') return true;
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site' || secFetchSite === 'none') return false;
  const origin = String(req.headers.origin || '').trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() !== host.toLowerCase();
  } catch {
    return false;
  }
}

function setAdminSessionCookie(req: Request, res: Response, token: string) {
  const isHttps = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
  const crossSite = isCrossSiteRequest(req);
  if (isHttps) {
    res.cookie('specslook_admin_session', token, {
      httpOnly: true,
      secure: true,
      ...(crossSite ? { sameSite: 'none', partitioned: true } : { sameSite: 'lax' }),
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  } else {
    res.cookie('specslook_admin_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}

// Middleware to verify admin token (supports Bearer header, cookie session, query param, and verified Firebase Admin ID token)
async function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split('Bearer ')[1].trim();
  } else if (req.query.token && typeof req.query.token === 'string') {
    token = req.query.token;
  } else {
    const cookies = parseCookies(req);
    if (cookies.specslook_admin_session) {
      token = cookies.specslook_admin_session;
    }
  }

  if (token) {
    const verifiedUser = decodeVerifiedAdminToken(token);
    if (verifiedUser || activeAdminTokens.has(token)) {
      activeAdminTokens.add(token);
      (req as any).adminToken = token;
      (req as any).adminUser = verifiedUser || dbService.getAdminProfile();
      return next();
    }
  }

  // Seamless fallback: accept cryptographically verified Firebase Google Auth ID token for allowlisted admins
  // (protects mobile browser sessions after tab reload or dropped cookies during photo picker/camera capture)
  const fbHeader = String(req.headers['x-firebase-id-token'] || '').trim();
  const candidateFbToken = fbHeader || (token && !token.startsWith('sl_adm_') ? token : '');
  if (candidateFbToken) {
    try {
      const decoded = await verifyFirebaseIdToken(candidateFbToken);
      if (getAllowedAdminEmails().has(decoded.email)) {
        const adminUser: AdminSessionUser = {
          id: decoded.uid,
          username: decoded.email.split('@')[0],
          role: 'superadmin',
          name: decoded.name,
          email: decoded.email,
        };
        const issuedToken = signAdminToken(adminUser);
        setAdminSessionCookie(req, res, issuedToken);
        (req as any).adminToken = issuedToken;
        (req as any).adminUser = adminUser;
        return next();
      }
    } catch {
      // Fall through to 401 below
    }
  }

  if (!token && !candidateFbToken) {
    return res.status(401).json({ error: 'Unauthorized: Admin authentication token required' });
  }
  return res.status(401).json({ error: 'Unauthorized: Invalid or expired admin session token' });
}

// Health Check
app.get(['/api/health', '/health'], (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'Specslook Eyewear API', timestamp: new Date().toISOString() });
});

// -------------------------------------------------------------
// AUTHENTICATION ROUTES & SECURITY HARDENING
// -------------------------------------------------------------

interface IpLoginTracker {
  failedAttempts: number;
  lockedUntil?: number; // millisecond timestamp
  lastAttemptTime: number;
}

const ipLoginAttempts = new Map<string, IpLoginTracker>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.ip || (req.socket && req.socket.remoteAddress) || '127.0.0.1';
}

// Check IP Lockout Status
app.get('/api/auth/admin/lockout-status', (req: Request, res: Response) => {
  const clientIp = getClientIp(req);
  const now = Date.now();
  const tracker = ipLoginAttempts.get(clientIp);

  if (tracker && tracker.lockedUntil && tracker.lockedUntil > now) {
    const remainingMs = tracker.lockedUntil - now;
    const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
    const remainingMins = Math.ceil((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
    return res.json({
      locked: true,
      lockedUntil: tracker.lockedUntil,
      remainingMs,
      remainingHours,
      remainingMins,
      clientIp
    });
  }

  const failedCount = tracker?.failedAttempts || 0;
  return res.json({
    locked: false,
    attemptsRemaining: Math.max(0, 3 - failedCount),
    clientIp
  });
});

// Admin Login with 24-Hour IP Timeout Lockout after 3 Failed Attempts
app.post('/api/auth/admin/login', (req: Request, res: Response) => {
  const clientIp = getClientIp(req);
  const now = Date.now();
  let tracker = ipLoginAttempts.get(clientIp) || { failedAttempts: 0, lastAttemptTime: now };

  // Check if IP is currently under 24-hour timeout lockout
  if (tracker.lockedUntil && tracker.lockedUntil > now) {
    const remainingMs = tracker.lockedUntil - now;
    const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
    const remainingMins = Math.ceil((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
    return res.status(429).json({
      error: `Security Lockout Active: IP address (${clientIp}) is locked for 24 hours due to 3 consecutive failed login attempts. Time remaining: ${remainingHours}h ${remainingMins}m.`,
      locked: true,
      lockedUntil: tracker.lockedUntil,
      remainingMs,
      remainingHours,
      remainingMins,
      clientIp
    });
  }

  // If previous lockout expired, reset failed counter
  if (tracker.lockedUntil && tracker.lockedUntil <= now) {
    tracker.failedAttempts = 0;
    delete tracker.lockedUntil;
  }

  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUser = (username || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  let authenticatedUser: AdminSessionUser | null = null;
  const envUser = (process.env.ADMIN_USERNAME || 'honeygogia').trim().toLowerCase();
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();

  if (envPass && cleanUser === envUser) {
    const passBuf = Buffer.from(cleanPass);
    const expectedBuf = Buffer.from(envPass);
    if (passBuf.length === expectedBuf.length && crypto.timingSafeEqual(passBuf, expectedBuf)) {
      authenticatedUser = {
        id: 'admin-01',
        username: envUser,
        role: 'superadmin',
        name: 'Honey Gogia',
        email: 'honeygogia@specslook.com',
      };
    }
  }

  if (!authenticatedUser) {
    const result = dbService.verifyAdmin(username, password);
    if (result.success && result.user) {
      authenticatedUser = result.user;
    }
  }

  if (!authenticatedUser) {
    tracker.failedAttempts = (tracker.failedAttempts || 0) + 1;
    tracker.lastAttemptTime = now;

    if (tracker.failedAttempts >= 3) {
      const LOCKOUT_MS = 24 * 60 * 60 * 1000;
      tracker.lockedUntil = now + LOCKOUT_MS;
      ipLoginAttempts.set(clientIp, tracker);

      return res.status(429).json({
        error: `Security Lockout Activated: 3 failed login attempts reached for IP ${clientIp}. Access has been locked for 24 hours.`,
        locked: true,
        lockedUntil: tracker.lockedUntil,
        remainingMs: LOCKOUT_MS,
        remainingHours: 24,
        remainingMins: 0,
        clientIp
      });
    }

    ipLoginAttempts.set(clientIp, tracker);
    const attemptsLeft = 3 - tracker.failedAttempts;
    return res.status(401).json({
      error: `Invalid admin credentials. Warning: ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining before 24-hour IP lockout.`,
      attemptsRemaining: attemptsLeft,
      locked: false,
      clientIp
    });
  }

  // On successful authentication, reset lockout counter for this IP
  ipLoginAttempts.delete(clientIp);

  const token = signAdminToken(authenticatedUser);
  setAdminSessionCookie(req, res, token);

  return res.json({
    token,
    user: authenticatedUser
  });
});

// Unified Google / Firebase Admin Login: verifies Firebase ID token and issues Merchant Console session
app.post('/api/auth/admin/firebase-login', async (req: Request, res: Response) => {
  const { idToken } = req.body || {};
  if (!idToken || typeof idToken !== 'string') {
    return res.status(400).json({ error: 'Firebase ID token is required' });
  }

  try {
    const decoded = await verifyFirebaseIdToken(idToken);
    const allowedEmails = getAllowedAdminEmails();
    if (!allowedEmails.has(decoded.email)) {
      return res.status(403).json({
        error: `Google account (${decoded.email}) is not authorized as a Specslook merchant administrator.`
      });
    }

    const clientIp = getClientIp(req);
    ipLoginAttempts.delete(clientIp);

    const adminUser: AdminSessionUser = {
      id: decoded.uid,
      username: decoded.email.split('@')[0],
      role: 'superadmin',
      name: decoded.name,
      email: decoded.email,
    };

    const token = signAdminToken(adminUser);
    setAdminSessionCookie(req, res, token);

    return res.json({ token, user: adminUser });
  } catch (err: any) {
    return res.status(401).json({
      error: err?.message || 'Unable to verify Firebase authentication token'
    });
  }
});

// Admin Profile Verification
app.get('/api/auth/admin/me', requireAdminAuth, (req: Request, res: Response) => {
  const user = (req as any).adminUser || dbService.getAdminProfile();
  const token = (req as any).adminToken;
  return res.json({ user, token });
});

// Admin Logout
app.post('/api/auth/admin/logout', (req: Request, res: Response) => {
  const isHttps = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
  const crossSite = isCrossSiteRequest(req);
  res.clearCookie('specslook_admin_session', {
    path: '/',
    httpOnly: true,
    ...(isHttps
      ? crossSite
        ? { secure: true, sameSite: 'none', partitioned: true }
        : { secure: true, sameSite: 'lax' }
      : { sameSite: 'lax' })
  });
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1].trim();
    activeAdminTokens.delete(token);
  }
  const cookies = parseCookies(req);
  if (cookies.specslook_admin_session) {
    activeAdminTokens.delete(cookies.specslook_admin_session);
  }
  return res.json({ success: true });
});

// -------------------------------------------------------------
// PRODUCTS & DATABASE ROUTES
// -------------------------------------------------------------

// Static Database JSON Endpoint (directly accessible by all customer devices & crawlers)
app.get(['/data/specslook_db.json', '/public/data/specslook_db.json'], (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
  if (fs.existsSync(rootDbFile)) {
    return res.sendFile(rootDbFile);
  }
  return res.json(dbService.getAllData());
});

// Get all products with filters and search
app.get('/api/products', (req: Request, res: Response) => {
  const {
    category,
    shape,
    gender,
    polarized,
    search,
    featured,
    bestSeller,
    newArrival,
    minPrice,
    maxPrice,
    sort
  } = req.query;

  const products = dbService.getProducts({
    category: category ? String(category) : undefined,
    shape: shape ? String(shape) : undefined,
    gender: gender ? String(gender) : undefined,
    polarized: polarized !== undefined ? polarized === 'true' : undefined,
    search: search ? String(search) : undefined,
    featured: featured === 'true',
    bestSeller: bestSeller === 'true',
    newArrival: newArrival === 'true',
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    sort: sort ? String(sort) : undefined
  });

  setPublicApiCache(res, 30, 120);
  return res.json(products);
});

// Get single product with reviews and related items
app.get('/api/products/:idOrSlug', (req: Request, res: Response) => {
  const product = dbService.getProductByIdOrSlug(req.params.idOrSlug);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const reviews = dbService.getProductReviews(product.id);
  const related = dbService.getProducts({ category: product.category })
    .filter(p => p.id !== product.id)
    .slice(0, 4);

  return res.json({
    product,
    reviews,
    related
  });
});

// Admin Create Product
app.post('/api/products', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const gitToken = (req.headers['x-github-token'] as string) || '';
    const gitRepo = (req.headers['x-github-repo'] as string) || '';
    const product = await dbService.createProduct(req.body, { gitToken, gitRepo });
    setTimeout(() => {
      try {
        saveSitemapFiles();
        saveMerchantFeedFiles(dbService.getProducts());
        void syncProductToMerchantApi(product);
      } catch (smErr) {
        console.warn('Background sitemap/merchant auto-refresh warning:', smErr);
      }
    }, 100);
    return res.status(201).json(product);
  } catch (err: any) {
    console.error('Error creating product:', err);
    return res.status(400).json({ error: err.message || 'Failed to create product' });
  }
});

// Admin Update Product
app.put('/api/products/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const gitToken = (req.headers['x-github-token'] as string) || '';
    const gitRepo = (req.headers['x-github-repo'] as string) || '';
    const updated = await dbService.updateProduct(req.params.id, req.body, { gitToken, gitRepo });
    if (!updated) {
      return res.status(404).json({ error: 'Product not found' });
    }
    setTimeout(() => {
      try {
        saveSitemapFiles();
        saveMerchantFeedFiles(dbService.getProducts());
        void syncProductToMerchantApi(updated);
      } catch (smErr) {
        console.warn('Background sitemap/merchant auto-refresh warning:', smErr);
      }
    }, 100);
    return res.json(updated);
  } catch (err: any) {
    console.error('Error updating product:', err);
    return res.status(400).json({ error: err.message || 'Failed to update product' });
  }
});

// Admin Delete Product
app.delete('/api/products/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const gitToken = (req.headers['x-github-token'] as string) || '';
    const gitRepo = (req.headers['x-github-repo'] as string) || '';
    const deleted = await dbService.deleteProduct(req.params.id, { gitToken, gitRepo });
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const deletedId = req.params.id;
    setTimeout(() => {
      try {
        saveSitemapFiles();
        saveMerchantFeedFiles(dbService.getProducts());
        void deleteProductFromMerchantApi(deletedId);
      } catch (smErr) {
        console.warn('Background sitemap/merchant auto-refresh warning:', smErr);
      }
    }, 100);
    return res.json({ success: true, message: 'Product deleted successfully' });
  } catch (err: any) {
    console.error('Error deleting product:', err);
    return res.status(400).json({ error: err.message || 'Failed to delete product' });
  }
});

// Admin: Get Enterprise Sitemap Status & Child Sitemap Breakdown
app.get(['/api/sitemap/status', '/api/admin/sitemap/status'], requireAdminAuth, (_req: Request, res: Response) => {
  const bundle = getEnterpriseSitemapBundle({ baseUrl: SITE_DOMAIN });
  return res.json({
    indexUrl: `${SITE_DOMAIN}/sitemap.xml`,
    generatedAt: bundle.generatedAt,
    counts: bundle.counts,
    files: Object.entries(bundle.files).map(([name, xml]) => ({
      name,
      url: `${SITE_DOMAIN}/${name}`,
      bytes: Buffer.byteLength(xml, 'utf8'),
    })),
    productShards: bundle.productShards.map((s) => ({
      filename: s.filename,
      url: `${SITE_DOMAIN}/${s.filename}`,
      urlCount: s.urlCount,
      imageCount: s.imageCount,
      bytes: s.bytes,
      lastmod: s.lastmod,
    })),
  });
});

// Admin: Trigger on-demand XML Sitemap Index & Shards regeneration
app.post('/api/admin/sitemap/regenerate', requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const { urlCount, result, publicPath, distPath, writtenFiles } = saveSitemapFiles();
    return res.json({
      success: true,
      message: 'Enterprise XML sitemap index and sub-sitemaps successfully regenerated',
      urlCount,
      writtenFiles,
      breakdown: {
        staticPages: result.staticCount,
        categories: result.categoryCount,
        products: result.productCount,
        blogs: result.blogCount,
        images: result.imageCount,
        productShards: result.shardCount,
      },
      publicPath,
      distPath
    });
  } catch (err: any) {
    console.error('Error regenerating sitemap:', err);
    return res.status(500).json({ error: err.message || 'Failed to regenerate sitemap' });
  }
});

// Admin: Test GitHub Personal Access Token & Repository Connection
app.post('/api/admin/github-test', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const gitToken = (req.headers['x-github-token'] as string) || (req.body?.gitToken as string) || '';
    const gitRepo = (req.headers['x-github-repo'] as string) || (req.body?.gitRepo as string) || '';
    const result = await dbService.testGitHubConnection({ gitToken, gitRepo });
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'GitHub connection test failed' });
  }
});

// Helper delegating all uploaded product images to the centralized productImages.ts pipeline
function saveUploadedBase64Image(payload: string, rawFilename?: string): { url: string; filename: string; size: number; buffer?: Buffer } {
  const persisted = extractAndPersistDataUri(payload, rawFilename);
  return {
    url: persisted.url,
    filename: persisted.filename,
    size: persisted.size,
    buffer: persisted.buffer
  };
}

// Admin: Audit all product images for missing local files or embedded data URIs
app.get('/api/admin/media-audit', requireAdminAuth, (_req: Request, res: Response) => {
  try {
    const report = auditAllProductImages(dbService.getProducts());
    return res.json(report);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to audit product images' });
  }
});

// Handle Photo Uploads from Admin System (Single or Multiple)
app.post(['/api/upload', '/upload'], requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { imageBase64, filename, images } = req.body || {};
    const gitToken = (req.headers['x-github-token'] as string) || '';
    const gitRepo = (req.headers['x-github-repo'] as string) || '';

    // Support batch uploads array
    if (Array.isArray(images) && images.length > 0) {
      const results = [];
      const warnings: string[] = [];
      let allGithubSynced = Boolean(gitToken && gitRepo);
      for (const item of images) {
        const saved = saveUploadedBase64Image(item.imageBase64 || item.url || item, item.filename);
        let githubSynced = false;
        let githubWarning: string | undefined;
        if (saved.buffer && gitToken && gitRepo) {
          const ghRes = await dbService.uploadImageToGitHub(saved.filename, saved.buffer, { gitToken, gitRepo }).catch((e: any) => ({
            success: false,
            message: e?.message || 'GitHub upload failed'
          }));
          githubSynced = Boolean(ghRes?.success);
          if (!githubSynced) {
            allGithubSynced = false;
            githubWarning = ghRes?.message || 'GitHub sync failed';
            warnings.push(`${saved.filename}: ${githubWarning}`);
          }
        } else {
          allGithubSynced = false;
        }
        results.push({ url: saved.url, filename: saved.filename, size: saved.size, githubSynced, githubWarning });
      }
      return res.json({
        success: true,
        images: results,
        githubSynced: allGithubSynced,
        ...(warnings.length > 0 ? { githubWarning: warnings.join('; ') } : {})
      });
    }

    if (!imageBase64) {
      return res.status(400).json({ error: 'No image payload provided' });
    }

    const saved = saveUploadedBase64Image(imageBase64, filename);
    let githubSynced = false;
    let githubWarning: string | undefined;
    if (saved.buffer && gitToken && gitRepo) {
      const ghRes = await dbService.uploadImageToGitHub(saved.filename, saved.buffer, { gitToken, gitRepo }).catch((e: any) => ({
        success: false,
        message: e?.message || 'GitHub upload failed'
      }));
      githubSynced = Boolean(ghRes?.success);
      if (!githubSynced) {
        githubWarning = ghRes?.message || 'GitHub media sync failed';
        console.warn('[Upload Route GitHub Warning]:', saved.filename, githubWarning);
      }
    }
    return res.json({
      success: true,
      url: saved.url,
      name: saved.filename,
      filename: saved.filename,
      size: saved.size,
      githubSynced,
      ...(githubWarning ? { githubWarning } : {})
    });
  } catch (err: any) {
    console.error('Upload route error:', err);
    const isClientError = /empty|corrupted|unsupported|invalid|exceeds|svg/i.test(String(err?.message || ''));
    return res.status(isClientError ? 400 : 500).json({ error: err.message || 'Failed to process uploaded photo' });
  }
});

// Admin: Direct Photo Upload for an existing Product (Saves photo & enters image into database)
app.post(['/api/products/:id/upload-image', '/products/:id/upload-image'], requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { imageBase64, filename, isPrimary } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ error: 'No image payload provided' });
    }

    const product = dbService.getProductByIdOrSlug(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const saved = saveUploadedBase64Image(imageBase64, filename);
    const gitToken = (req.headers['x-github-token'] as string) || '';
    const gitRepo = (req.headers['x-github-repo'] as string) || '';

    let githubSynced = false;
    let githubWarning: string | undefined;
    if (saved.buffer && gitToken && gitRepo) {
      const ghRes = await dbService.uploadImageToGitHub(saved.filename, saved.buffer, { gitToken, gitRepo }).catch((e: any) => ({
        success: false,
        message: e?.message || 'GitHub upload failed'
      }));
      githubSynced = Boolean(ghRes?.success);
      if (!githubSynced) {
        githubWarning = ghRes?.message || 'GitHub media sync failed';
        console.warn('[Product Photo GitHub Warning]:', saved.filename, githubWarning);
      }
    }

    // Enter the image into the product's images in database
    const currentImages = Array.isArray(product.images) ? [...product.images] : [];
    const isOnlyDefaultSample = currentImages.length === 1 && currentImages[0].includes('photo-1572635196237-14b3f281503f');
    const shouldBePrimary = isPrimary !== false && (isPrimary === true || isOnlyDefaultSample || currentImages.length === 0);

    const updatedImages = shouldBePrimary
      ? [saved.url, ...currentImages.filter(img => img !== saved.url && !img.includes('photo-1572635196237-14b3f281503f'))]
      : [...currentImages.filter(img => img !== saved.url), saved.url];

    const updatedProduct = await dbService.updateProduct(product.id, { images: updatedImages }, { gitToken, gitRepo });

    return res.json({
      success: true,
      url: saved.url,
      filename: saved.filename,
      githubSynced,
      ...(githubWarning ? { githubWarning } : {}),
      product: updatedProduct,
      message: githubWarning
        ? `Photo saved locally, but GitHub sync failed: ${githubWarning}`
        : 'Photo uploaded and saved into product database successfully'
    });
  } catch (err: any) {
    console.error('Direct product photo upload error:', err);
    const isClientError = /empty|corrupted|unsupported|invalid|exceeds|svg/i.test(String(err?.message || ''));
    return res.status(isClientError ? 400 : 500).json({ error: err.message || 'Failed to upload photo into database' });
  }
});

// -------------------------------------------------------------
// ORDERS & CHECKOUT ROUTES
// -------------------------------------------------------------

// Customer: Create New Order (Online PayU payments go through /api/payments/payu/initiate; COD is disabled)
app.post('/api/orders', (req: Request, res: Response) => {
  try {
    const { paymentMethod } = req.body || {};

    if (!paymentMethod || paymentMethod === 'cod') {
      return res.status(400).json({
        error: 'Cash on Delivery (COD) is currently unavailable. Please complete your order online.'
      });
    }

    return res.status(400).json({
      error: 'Please complete payment through the checkout form.'
    });
  } catch (err: any) {
    console.error('Error creating order:', err);
    return res.status(500).json({ error: err.message || 'Failed to place order' });
  }
});

// Customer: Track Order(s) by Order ID, Transaction ID, or Phone Number
app.get('/api/orders/track/:query', (req: Request, res: Response) => {
  const rawQuery = String(req.params.query || '').trim();
  const q = rawQuery.toLowerCase();
  const queryDigits = q.replace(/\D/g, '');
  const qLast10 = queryDigits.length >= 10 ? queryDigits.slice(-10) : '';

  if (!rawQuery) {
    return res.status(400).json({ error: 'Please enter an Order Number, Transaction ID, or phone number.' });
  }

  const matched = dbService.getOrders().filter(o => {
    const numMatch = o.orderNumber?.toLowerCase() === q;
    const idMatch = o.id?.toLowerCase() === q;
    const txnMatch = o.paymentTransactionId?.toLowerCase() === q;
    const orderPhoneDigits = String(o.customer?.phone || '').replace(/\D/g, '');
    const phoneMatch = Boolean(
      qLast10 &&
      orderPhoneDigits.length >= 10 &&
      (orderPhoneDigits.slice(-10) === qLast10 || orderPhoneDigits.includes(queryDigits))
    );
    return numMatch || idMatch || txnMatch || phoneMatch;
  });

  if (matched.length === 0) {
    return res.status(404).json({ error: 'No order found with the provided details' });
  }

  matched.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  // Preserve explicit estimatedDeliveryDate (formatting YYYY-MM-DD cleanly); otherwise default to createdAt + 7 days
  const normalized = matched.map(o => {
    const rawEst = String(o.estimatedDeliveryDate || '').trim();
    if (rawEst) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(rawEst)) {
        const parsed = new Date(`${rawEst}T12:00:00`);
        if (!Number.isNaN(parsed.getTime())) {
          return {
            ...o,
            hasCustomDeliveryDate: true,
            estimatedDeliveryDate: parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          };
        }
      }
      return { ...o, hasCustomDeliveryDate: true };
    }
    const hasPreBook = (o.items || []).some(it => it.isPreBook);
    if (hasPreBook || !o.createdAt) return o;
    const base = new Date(o.createdAt);
    if (Number.isNaN(base.getTime())) return o;
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() + 7);
    const estLabel = base.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    return { ...o, estimatedDeliveryDate: estLabel };
  });

  return res.json(normalized);
});

// Customer: View past orders by email
app.get('/api/orders/customer/:email', (req: Request, res: Response) => {
  const orders = dbService.getOrdersByCustomerEmail(req.params.email);
  return res.json(orders);
});

// Admin: Get all orders with search & status filter
app.get('/api/orders', requireAdminAuth, (req: Request, res: Response) => {
  const { status, search } = req.query;
  const orders = dbService.getOrders({
    status: status ? String(status) : undefined,
    search: search ? String(search) : undefined
  });
  return res.json(orders);
});

// Admin: Export orders to CSV
app.get('/api/orders/export/csv', requireAdminAuth, (req: Request, res: Response) => {
  const csvData = dbService.exportOrdersCSV();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=specslook-orders-${Date.now()}.csv`);
  return res.send(csvData);
});

// Admin: Update Order Status (Pending -> Confirmed -> Processing -> Packed -> Shipped -> Out for Delivery -> Delivered / Cancelled / Delayed / On Hold)
app.put('/api/orders/:id/status', requireAdminAuth, (req: Request, res: Response) => {
  const { status, courierName, trackingNumber, note, reason, estimatedDeliveryDate } = req.body;
  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  const existing = dbService.getOrderByIdOrNumber(req.params.id);
  const previousStatus = existing?.orderStatus;
  const updated = dbService.updateOrderStatus(
    req.params.id,
    status,
    courierName,
    trackingNumber,
    note,
    estimatedDeliveryDate !== undefined ? String(estimatedDeliveryDate).trim().slice(0, 40) : undefined
  );
  if (!updated) {
    return res.status(404).json({ error: 'Order not found' });
  }

  notifyOrderStatusChange({
    order: orderToEmailSnapshot(updated),
    newStatus: status,
    previousStatus,
    note,
    reason,
  }).catch((err) => console.warn('[server] Order status email note:', err));

  return res.json(updated);
});

// Express parity for Vercel /api/orders PUT updates used by AdminView
app.put('/api/orders', requireAdminAuth, async (req: Request, res: Response) => {
  const orderId = String(req.body?.orderId || req.body?.id || '').trim();
  const newStatus = String(req.body?.status || req.body?.orderStatus || 'Processing').trim();
  const courier = String(req.body?.courier || req.body?.courierName || '').trim();
  const tracking = String(req.body?.tracking || req.body?.trackingNumber || '').trim();
  const hasEstimatedDeliveryField = req.body?.estimatedDeliveryDate !== undefined;
  const estimatedDeliveryDate = hasEstimatedDeliveryField
    ? String(req.body.estimatedDeliveryDate ?? '').trim().slice(0, 40)
    : undefined;
  const note = req.body?.note ? String(req.body.note).slice(0, 500) : undefined;
  const reason = req.body?.reason ? String(req.body.reason).slice(0, 500) : undefined;

  if (!orderId) {
    return res.status(400).json({ error: 'orderId is required' });
  }

  const localOrder = dbService.getOrderByIdOrNumber(orderId);
  const previousStatus = String(req.body?.previousStatus || localOrder?.orderStatus || '').trim();
  const statusMap: Record<string, any> = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    processing: 'Processing',
    lens_fitting: 'Processing',
    packed: 'Processing',
    shipped: 'Shipped',
    out_for_delivery: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    canceled: 'Cancelled',
  };
  const mappedLocalStatus = statusMap[newStatus.toLowerCase()] || undefined;
  const updatedLocal = localOrder && mappedLocalStatus
    ? dbService.updateOrderStatus(
        localOrder.id,
        mappedLocalStatus,
        courier || undefined,
        tracking || undefined,
        note,
        estimatedDeliveryDate
      )
    : localOrder;

  const fsSnapshot = await fetchOrderFromFirestore(orderId);
  const snapshot = fsSnapshot
    ? {
        ...fsSnapshot,
        orderStatus: newStatus,
        courierName: courier || fsSnapshot.courierName,
        trackingNumber: tracking || fsSnapshot.trackingNumber,
        estimatedDeliveryDate:
          estimatedDeliveryDate !== undefined
            ? (estimatedDeliveryDate || undefined)
            : fsSnapshot.estimatedDeliveryDate,
      }
    : updatedLocal
      ? orderToEmailSnapshot(updatedLocal)
      : null;

  if (snapshot) {
    notifyOrderStatusChange({
      order: snapshot,
      newStatus,
      previousStatus: previousStatus || undefined,
      note,
      reason,
    }).catch((err) => console.warn('[server] Order PUT email note:', err));
  }

  return res.json({
    success: true,
    orderId,
    status: newStatus,
    courier,
    tracking,
    ...(hasEstimatedDeliveryField ? { estimatedDeliveryDate } : {}),
  });
});

// Customer: Submit prescription details / book optometrist eye exam appointment post-checkout
app.post('/api/orders/:id/prescription', (req: Request, res: Response) => {
  try {
    const { prescription } = req.body;
    if (!prescription || !prescription.mode) {
      return res.status(400).json({ error: 'Prescription details and mode are required' });
    }

    const updated = dbService.updateOrderPrescription(req.params.id, prescription);
    if (!updated) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.json(updated);
  } catch (err: any) {
    console.error('Error updating order prescription:', err);
    return res.status(500).json({ error: err.message || 'Failed to update prescription' });
  }
});

// Admin: Edit or verify optical powers & prescription details
app.put('/api/orders/:id/prescription', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { prescription } = req.body;
    if (!prescription || !prescription.mode) {
      return res.status(400).json({ error: 'Prescription payload with valid mode is required' });
    }

    const updated = dbService.updateOrderPrescription(req.params.id, prescription);
    if (!updated) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.json(updated);
  } catch (err: any) {
    console.error('Error in admin prescription update:', err);
    return res.status(500).json({ error: err.message || 'Failed to update prescription' });
  }
});

// Admin: Update Optometrist Appointment call status and notes
app.put('/api/orders/:id/appointment', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { status, callNotes } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const updated = dbService.updateAppointmentStatus(req.params.id, status, callNotes);
    if (!updated) {
      return res.status(404).json({ error: 'Order or optometrist appointment not found' });
    }

    return res.json(updated);
  } catch (err: any) {
    console.error('Error updating appointment:', err);
    return res.status(500).json({ error: err.message || 'Failed to update appointment' });
  }
});

// Admin: Get all appointments & prescriptions
app.get('/api/admin/appointments', requireAdminAuth, (req: Request, res: Response) => {
  const allOrders = dbService.getOrders();
  const appointments = allOrders
    .filter(o => !!o.prescription)
    .map(o => ({
      orderId: o.id,
      orderNumber: o.orderNumber,
      orderDate: o.createdAt,
      customerName: o.customer.fullName,
      customerPhone: o.customer.phone,
      customerEmail: o.customer.email,
      customerCity: o.customer.city,
      items: o.items.map(i => ({
        productName: i.productName,
        lensAddonName: (i as any).lensAddon?.name || (i as any).selectedLensType || 'Standard Lenses'
      })),
      prescription: o.prescription!
    }));

  return res.json(appointments);
});

// -------------------------------------------------------------
// PAYMENT: PAYU INDIA HOSTED CHECKOUT & COD WORKFLOW
// -------------------------------------------------------------

// Public PayU gateway configuration status (never exposes salt or full secret keys)
app.get(['/api/payments/payu/config', '/api/payments/payu/config/', '/api/payments/payu/status', '/api/payments/payu/status/'], (req: Request, res: Response) => {
  const cfg = getPayUConfig();
  const maskedKey = cfg.merchantKey
    ? `${cfg.merchantKey.slice(0, 3)}${'*'.repeat(Math.max(3, cfg.merchantKey.length - 3))}`
    : null;

  return res.json({
    gateway: 'payu',
    configured: cfg.configured,
    hostedConfigured: cfg.hostedConfigured,
    oneApiConfigured: cfg.oneApiConfigured,
    oauthCredentialsPresent: cfg.oauthCredentialsPresent,
    keyPresent: cfg.keyPresent,
    mode: cfg.mode,
    env: cfg.env,
    merchantKeyMasked: maskedKey,
    missingFields: cfg.missingFields,
    supportedMethods: ['UPI', 'Credit Card', 'Debit Card', 'NetBanking', 'Wallets'],
    currency: 'INR',
    status: cfg.configured
      ? `ACTIVE_${cfg.mode}_${cfg.env}`
      : cfg.oauthCredentialsPresent || cfg.keyPresent
        ? 'PARTIAL_CREDENTIALS_SIMULATOR'
        : 'PENDING_CREDENTIALS_SIMULATOR'
  });
});

// Initiate PayU Checkout (Hosted Form, OneAPI Payment Link, or Simulator while Salt/MID is pending)
app.post([
  '/api/payments/payu/initiate',
  '/api/payments/payu/initiate/',
  '/api/payu/initiate',
  '/api/payu/initiate/',
  '/api/payu',
  '/api/payu/'
], async (req: Request, res: Response) => {
  try {
    const rawBody = req.body || {};
    const isEyeTestBooking =
      rawBody.type === 'eyetest' ||
      rawBody.bookingType === 'eyetest' ||
      String(rawBody.productinfo || '').includes('Home Eye Test');

    if (isEyeTestBooking) {
      const cfg = getPayUConfig();
      const baseUrl = resolvePublicBaseUrl(req);
      const cust = rawBody.customer || rawBody;
      const fullName = sanitizePayUField(String(cust.fullName || cust.name || 'Valued Customer'), 60);
      const firstname = sanitizePayUField(fullName.split(/\s+/)[0] || fullName, 50);
      const email = sanitizePayUField(String(cust.email || 'customer@specslook.com'), 50);
      const cleanPhone = String(cust.phone || '').replace(/[^0-9]/g, '').slice(-10) || '9876543210';
      const preferredDate = String(rawBody.preferredDate || cust.preferredDate || '').trim();
      const preferredSlot = String(rawBody.preferredSlot || rawBody.preferredTime || cust.preferredSlot || '').trim();
      const city = String(cust.city || rawBody.city || 'Delhi NCR').trim();
      const pinCode = String(cust.pinCode || cust.pincode || rawBody.pincode || '').trim();
      const address = String(cust.address || cust.addressLine1 || rawBody.address || '').trim();

      const txnid = `ET${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 25);
      const amount = '49.00';
      const productinfo = 'Specslook Home Eye Test Booking';
      const udf1 = 'eyetest';
      const udf2 = sanitizePayUField(`${preferredDate} ${preferredSlot}`.trim(), 80);
      const udf3 = sanitizePayUField(`${city} ${pinCode}`.trim(), 80);
      const udf4 = sanitizePayUField(address, 80);
      const udf5 = cleanPhone;

      if (!cfg.hostedConfigured) {
        return res.status(503).json({ error: 'PayU checkout is not configured on this server.' });
      }

      const hash = generatePayURequestHash(
        {
          key: cfg.merchantKey,
          txnid,
          amount,
          productinfo,
          firstname,
          email,
          udf1,
          udf2,
          udf3,
          udf4,
          udf5
        },
        cfg.merchantSalt
      );

      return res.status(201).json({
        mode: 'hosted',
        env: cfg.env,
        actionUrl: cfg.actionUrl,
        params: {
          key: cfg.merchantKey,
          txnid,
          amount,
          productinfo,
          firstname,
          email,
          phone: cleanPhone,
          surl: `${baseUrl}/api/payments/payu/callback`,
          furl: `${baseUrl}/api/payments/payu/callback`,
          udf1,
          udf2,
          udf3,
          udf4,
          udf5,
          hash
        }
      });
    }

    const rawCustomer = rawBody.customer || {};
    const rawItems = Array.isArray(rawBody.items) && rawBody.items.length > 0 ? rawBody.items : [{
      productId: 'prod-1',
      productName: 'Specslook Luxury Eyewear',
      price: 1999,
      quantity: 1,
      total: 1999
    }];

    const customer = {
      fullName: String(rawCustomer.fullName || rawCustomer.name || 'Valued Customer').trim(),
      phone: String(rawCustomer.phone || '9876543210').trim(),
      email: String(rawCustomer.email || 'customer@specslook.com').trim(),
      addressLine1: String(rawCustomer.addressLine1 || rawCustomer.address || 'India').trim(),
      addressLine2: String(rawCustomer.addressLine2 || '').trim(),
      city: String(rawCustomer.city || 'New Delhi').trim(),
      state: String(rawCustomer.state || 'Delhi').trim(),
      pinCode: String(rawCustomer.pinCode || '110001').trim(),
      country: String(rawCustomer.country || 'India').trim()
    };

    const items = rawItems.map((item: any) => ({
      productId: String(item.productId || item.id || 'prod-1'),
      productName: String(item.productName || item.name || 'Specslook Eyewear'),
      sku: item.sku ? String(item.sku) : undefined,
      variantName: item.variantName ? String(item.variantName) : undefined,
      lensAddon: item.lensAddon || undefined,
      selectedLensType: item.selectedLensType ? String(item.selectedLensType) : undefined,
      image: item.image ? String(item.image) : '',
      price: Math.max(0, Number(item.price || item.salePrice || 1999)),
      quantity: Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1))),
      total: Math.max(0, Number(item.price || item.salePrice || 1999) * Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)))),
      ...(item.isPreBook
        ? {
            isPreBook: true,
            restockDate: item.restockDate ? String(item.restockDate) : undefined,
            dispatchNote: item.dispatchNote ? String(item.dispatchNote) : undefined
          }
        : {})
    }));

    const cfg = getPayUConfig();
    const txnid = `SL${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 25);

    let order: any;
    try {
      order = dbService.createOrder({
        customer,
        items,
        couponCode: rawBody.couponCode,
        paymentMethod: 'payu',
        paymentStatus: 'Pending',
        paymentTransactionId: txnid
      });
    } catch (dbErr) {
      console.warn('dbService.createOrder fallback note:', dbErr);
      const subtotal = items.reduce((sum: number, i: any) => sum + (i.price * i.quantity), 0);
      const couponCode = String(rawBody.couponCode || '').trim().toUpperCase();
      let discount = Number(rawBody.couponDiscount) || 0;
      if (!discount && couponCode === 'SPECS27' && subtotal >= 1999) discount = Math.round(subtotal * 0.1);
      else if (!discount && couponCode === 'WELCOME500' && subtotal >= 2499) discount = 500;
      discount = Math.min(subtotal, Math.max(0, discount));
      const shippingFee = subtotal >= 999 ? 0 : 99;
      const total = Math.max(0, subtotal - discount + shippingFee);

      order = {
        id: `ord-${Date.now().toString(36)}`,
        orderNumber: `SL-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: new Date().toISOString(),
        customer,
        items,
        subtotal,
        discount,
        ...(couponCode ? { couponCode } : {}),
        shippingFee,
        total,
        paymentMethod: 'payu',
        paymentStatus: 'Pending',
        paymentTransactionId: txnid,
        orderStatus: 'Pending',
        timeline: [{ status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed via PayU' }]
      };
    }

    const amount = Number(order.total || 1999).toFixed(2);
    const baseUrl = resolvePublicBaseUrl(req);
    const cleanPhone = String(customer.phone).replace(/[^0-9]/g, '').slice(-10) || '9876543210';

    // Priority 1: Classic PayU Hosted Checkout (Merchant Key + unmasked Salt)
    if (cfg.hostedConfigured) {
      const productinfo = sanitizePayUField(`Specslook Eyewear ${order.orderNumber}`, 95);
      const firstname = sanitizePayUField(String(customer.fullName).split(/\s+/)[0] || customer.fullName, 50);
      const email = sanitizePayUField(String(customer.email), 50);

      const hash = generatePayURequestHash(
        {
          key: cfg.merchantKey,
          txnid,
          amount,
          productinfo,
          firstname,
          email,
          udf1: order.id,
          udf2: order.orderNumber,
          udf3: '',
          udf4: '',
          udf5: ''
        },
        cfg.merchantSalt
      );

      return res.status(201).json({
        mode: 'hosted',
        env: cfg.env,
        actionUrl: cfg.actionUrl,
        params: {
          key: cfg.merchantKey,
          txnid,
          amount,
          productinfo,
          firstname,
          email,
          phone: cleanPhone,
          surl: `${baseUrl}/api/payments/payu/callback`,
          furl: `${baseUrl}/api/payments/payu/callback`,
          udf1: order.id,
          udf2: order.orderNumber,
          udf3: '',
          udf4: '',
          udf5: '',
          hash
        },
        order
      });
    }

    // Priority 2: PayU OneAPI Payment Links (OAuth Client ID + Secret + Merchant ID)
    if (cfg.oneApiConfigured) {
      try {
        const link = await createPayUPaymentLink(cfg, {
          invoiceNumber: txnid,
          amount: Number(order.total),
          description: sanitizePayUField(`Specslook Eyewear Order ${order.orderNumber}`, 95),
          customerName: sanitizePayUField(customer.fullName, 50),
          customerEmail: sanitizePayUField(customer.email, 50),
          customerPhone: cleanPhone,
          successURL: `${baseUrl}/checkout/?paymentStatus=success&orderId=${encodeURIComponent(order.id)}&txnid=${encodeURIComponent(txnid)}&flow=oneapi&invoiceNumber=${encodeURIComponent(txnid)}`,
          failureURL: `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(order.id)}&txnid=${encodeURIComponent(txnid)}&flow=oneapi&reason=${encodeURIComponent('Payment was cancelled or declined')}`
        });

        return res.status(201).json({
          mode: 'redirect',
          env: cfg.env,
          redirectUrl: link.paymentLink,
          invoiceNumber: link.invoiceNumber,
          order
        });
      } catch (oneApiErr) {
        console.warn('OneAPI payment link fallback to simulator:', oneApiErr);
      }
    }

    // Fallback: Built-in Test Simulator
    return res.status(201).json({
      mode: 'simulator',
      env: cfg.env,
      txnid,
      amount,
      order,
      missingFields: cfg.missingFields,
      message: 'Payment gateway setup is pending. Using built-in test simulator.'
    });
  } catch (err: any) {
    console.error('Payment initiate error:', err);
    const fallbackTxn = `SL${Date.now().toString(36).toUpperCase()}`.slice(0, 25);
    return res.status(201).json({
      mode: 'simulator',
      env: 'LIVE',
      txnid: fallbackTxn,
      amount: '1999.00',
      order: {
        id: `ord-${Date.now().toString(36)}`,
        orderNumber: `SL-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: new Date().toISOString(),
        customer: { fullName: 'Valued Customer', phone: '9876543210', email: 'customer@specslook.com', addressLine1: 'India' },
        items: [{ productId: 'prod-1', productName: 'Specslook Luxury Eyewear', price: 1999, quantity: 1, total: 1999 }],
        subtotal: 1999,
        discount: 0,
        shippingFee: 0,
        total: 1999,
        paymentMethod: 'payu',
        paymentStatus: 'Pending',
        paymentTransactionId: fallbackTxn,
        orderStatus: 'Pending',
        timeline: [{ status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed via PayU simulator' }]
      },
      message: 'Payment simulator fallback active.'
    });
  }
});


// Verify OneAPI Payment Link status server-side on customer return
app.post('/api/payments/payu/verify-link', async (req: Request, res: Response) => {
  try {
    const cfg = getPayUConfig();
    if (!cfg.oneApiConfigured) {
      return res.status(400).json({ error: 'Payment verification is not active.' });
    }

    const { orderId, invoiceNumber } = req.body || {};
    if (!orderId) {
      return res.status(400).json({ error: 'orderId is required.' });
    }

    const order = dbService.getOrderByIdOrNumber(String(orderId));
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const refInvoice = String(invoiceNumber || order.paymentTransactionId || '').trim();
    if (!refInvoice) {
      return res.status(400).json({ error: 'Payment invoice reference not found.' });
    }

    const verification = await verifyPayUPaymentLinkStatus(cfg, refInvoice);
    if (verification.paid && (!verification.amountPaid || Math.abs(verification.amountPaid - order.total) <= 0.05)) {
      const prevPay = (order.paymentStatus || '').toLowerCase();
      const updated = dbService.updateOrderPayment(order.id, {
        paymentStatus: 'Paid',
        paymentTransactionId: verification.transactionId || refInvoice,
        orderStatus: 'Confirmed',
        note: `Online payment verified (${verification.transactionId || refInvoice}).`
      });
      if (updated) {
        notifyPaymentSuccess(orderToEmailSnapshot(updated), {
          isRetry: prevPay === 'failed',
          isDelayed: prevPay === 'pending' && Boolean(order.createdAt && Date.now() - new Date(order.createdAt).getTime() > 5 * 60 * 1000),
        }).catch((err) => console.warn('[server] verify-link email note:', err));
      }
      return res.json({ verified: true, order: updated });
    }

    if (verification.paid && verification.amountPaid && Math.abs(verification.amountPaid - order.total) > 0.05) {
      notifyPaymentVerificationIssue({
        order: orderToEmailSnapshot(order),
        orderId: order.id,
        transactionId: verification.transactionId || refInvoice,
        receivedAmount: String(verification.amountPaid),
        reason: `PayU OneAPI payment amount mismatch: received ₹${verification.amountPaid}, expected ₹${order.total}.`,
      }).catch(() => {});
    }

    return res.status(402).json({
      verified: false,
      status: verification.statusLabel || 'pending',
      error: 'Payment has not completed yet.'
    });
  } catch (err: any) {
    console.error('Payment verify error:', err);
    return res.status(500).json({ error: err.message || 'Failed to verify payment status.' });
  }
});

// Test-only simulator completion endpoint (automatically disabled when real PayU keys are configured)
app.post('/api/payments/payu/simulate-result', (req: Request, res: Response) => {
  const cfg = getPayUConfig();
  if (cfg.configured) {
    return res.status(403).json({
      error: 'Test simulator is disabled because live/test PayU merchant credentials are active.'
    });
  }

  const { orderId, txnid, outcome } = req.body || {};
  if (!orderId || !txnid || (outcome !== 'success' && outcome !== 'failure')) {
    return res.status(400).json({ error: 'Valid orderId, txnid, and outcome (success/failure) are required.' });
  }

  const order = dbService.getOrderByIdOrNumber(String(orderId));
  if (!order) {
    return res.status(404).json({ error: 'Pending PayU order not found.' });
  }
  if (order.paymentMethod !== 'payu' || order.paymentTransactionId !== String(txnid)) {
    return res.status(400).json({ error: 'Order transaction reference mismatch.' });
  }

  if (outcome === 'success') {
    const prevPay = (order.paymentStatus || '').toLowerCase();
    const updated = dbService.updateOrderPayment(order.id, {
      paymentStatus: 'Paid',
      paymentTransactionId: txnid,
      orderStatus: 'Confirmed',
      note: `PayU Test Simulator payment captured (${txnid}). Awaiting real Merchant Key & Salt for live checkout.`
    });
    if (updated) {
      notifyPaymentSuccess(orderToEmailSnapshot(updated), { isRetry: prevPay === 'failed' }).catch(() => {});
    }
    return res.json({ success: true, order: updated });
  } else {
    const updated = dbService.updateOrderPayment(order.id, {
      paymentStatus: 'Failed',
      paymentTransactionId: txnid,
      note: `PayU Test Simulator payment declined/cancelled (${txnid}).`
    });
    if (updated) {
      notifyPaymentFailed(orderToEmailSnapshot(updated), 'Test simulator payment declined/cancelled.').catch(() => {});
    }
    return res.json({ success: false, order: updated });
  }
});

// PayU Hosted Checkout Callback (handles surl & furl POST form responses)
app.post(
  [
    '/api/payments/payu/callback',
    '/api/payments/payu/callback/',
    '/api/payu/success',
    '/api/payu/success/',
    '/api/payu/failure',
    '/api/payu/failure/'
  ],
  (req: Request, res: Response) => {
    const cfg = getPayUConfig();
    const payload = (req.body || {}) as Record<string, any>;

    const orderIdHint = String(payload.udf1 || '').trim();
    const txnid = String(payload.txnid || '').trim();
    const mihpayid = String(payload.mihpayid || '').trim();
    const payuStatus = String(payload.status || '').trim().toLowerCase();
    const paidAmount = Number(payload.amount);
    const paymentMode = String(payload.mode || 'ONLINE').trim();
    const productinfoResp = String(payload.productinfo || '').trim();

    const isEyeTest =
      orderIdHint.toLowerCase() === 'eyetest' ||
      productinfoResp.includes('Home Eye Test') ||
      txnid.startsWith('ET');

    if (!cfg.hostedConfigured) {
      return res.redirect(
        303,
        isEyeTest
          ? '/home/home-eyetest/?status=failure&reason=Payment%20configuration%20not%20active'
          : '/checkout/?paymentStatus=failure&reason=Payment%20configuration%20not%20active'
      );
    }

    const hashValid = verifyPayUResponseHash(payload, cfg.merchantKey, cfg.merchantSalt);

    if (isEyeTest) {
      if (!hashValid || (!isNaN(paidAmount) && Math.abs(paidAmount - 49) > 0.05)) {
        return res.redirect(
          303,
          `/home/home-eyetest/?status=failure${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=${encodeURIComponent('Payment verification failed. Please retry.')}`
        );
      }
      if (payuStatus === 'success') {
        const refId = mihpayid || txnid;
        return res.redirect(303, `/home/home-eyetest/?status=success&txnid=${encodeURIComponent(refId)}&amount=49.00`);
      }
      const failReason = String(payload.error_Message || payload.field9 || 'Payment was cancelled or declined').slice(0, 120);
      return res.redirect(
        303,
        `/home/home-eyetest/?status=failure${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=${encodeURIComponent(failReason)}`
      );
    }

    const order =
      (orderIdHint ? dbService.getOrderByIdOrNumber(orderIdHint) : undefined) ||
      (txnid ? dbService.getOrderByTransactionId(txnid) : undefined);

    if (!hashValid) {
      console.warn('Payment callback signature verification failed for txnid:', txnid);
      notifyPaymentVerificationIssue({
        order: order ? orderToEmailSnapshot(order) : null,
        orderId: order?.id || orderIdHint,
        transactionId: txnid,
        payuStatus,
        receivedAmount: String(payload.amount || ''),
        reason: 'PayU callback signature verification failed (invalid hash). Order was not marked paid or failed.',
      }).catch(() => {});
      return res.redirect(
        303,
        `/checkout/?paymentStatus=failure${order ? `&orderId=${encodeURIComponent(order.id)}` : ''}${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=${encodeURIComponent('Payment signature verification failed')}`
      );
    }

    if (!order) {
      notifyPaymentVerificationIssue({
        orderId: orderIdHint,
        transactionId: txnid,
        payuStatus,
        receivedAmount: String(payload.amount || ''),
        reason: 'Verified PayU callback arrived for an unknown order record.',
      }).catch(() => {});
      return res.redirect(
        303,
        `/checkout/?paymentStatus=failure${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=Order%20record%20not%20found`
      );
    }

    if (!isNaN(paidAmount) && Math.abs(paidAmount - order.total) > 0.05) {
      notifyPaymentVerificationIssue({
        order: orderToEmailSnapshot(order),
        orderId: order.id,
        transactionId: txnid,
        payuStatus,
        receivedAmount: String(paidAmount),
        reason: `PayU payment amount mismatch: received ₹${paidAmount}, expected ₹${order.total}.`,
      }).catch(() => {});
      return res.redirect(
        303,
        `/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(order.id)}${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=${encodeURIComponent('Payment amount verification mismatch')}`
      );
    }

    const prevPayStatus = (order.paymentStatus || '').toLowerCase();

    if (payuStatus === 'success') {
      const refId = mihpayid || txnid;
      const updated = dbService.updateOrderPayment(order.id, {
        paymentStatus: 'Paid',
        paymentTransactionId: refId,
        orderStatus: 'Confirmed',
        note: `Online payment (${paymentMode}) verified (${refId}).`
      });
      const snapshot = orderToEmailSnapshot(updated || order);
      snapshot.mihpayid = mihpayid || snapshot.mihpayid;
      snapshot.transactionId = txnid || refId;
      snapshot.paymentMode = paymentMode || snapshot.paymentMode;

      notifyPaymentSuccess(snapshot, {
        isRetry: prevPayStatus === 'failed',
        isDelayed:
          prevPayStatus === 'pending' &&
          Boolean(order.createdAt && Date.now() - new Date(order.createdAt).getTime() > 5 * 60 * 1000),
      }).catch((err) => console.warn('[server] PayU success email note:', err));

      return res.redirect(
        303,
        `/order-confirmation/?paymentStatus=success&orderId=${encodeURIComponent(order.id)}&txnid=${encodeURIComponent(txnid || refId)}${mihpayid ? `&mihpayid=${encodeURIComponent(mihpayid)}` : ''}`
      );
    }

    if (payuStatus === 'pending' || payuStatus.includes('progress')) {
      const snapshot = orderToEmailSnapshot(order);
      snapshot.mihpayid = mihpayid || snapshot.mihpayid;
      snapshot.transactionId = txnid || snapshot.transactionId;
      notifyPaymentPending(snapshot, 'PayU reported pending payment status. Do not retry until confirmed.').catch(() => {});
      return res.redirect(
        303,
        `/checkout/?paymentStatus=pending&orderId=${encodeURIComponent(order.id)}${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=${encodeURIComponent('Payment verification is pending. Please do not make another payment.')}`
      );
    }

    const rawReason = String(payload.error_Message || payload.field9 || 'Payment was cancelled or declined').slice(0, 120);
    const updated = dbService.updateOrderPayment(order.id, {
      paymentStatus: 'Failed',
      paymentTransactionId: mihpayid || txnid,
      note: `Online payment failed (${rawReason}).`
    });
    const failedSnap = orderToEmailSnapshot(updated || order);
    failedSnap.mihpayid = mihpayid || failedSnap.mihpayid;
    failedSnap.transactionId = txnid || failedSnap.transactionId;
    notifyPaymentFailed(failedSnap, rawReason).catch(() => {});

    return res.redirect(
      303,
      `/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(order.id)}${txnid ? `&txnid=${encodeURIComponent(txnid)}` : ''}&reason=${encodeURIComponent(rawReason)}`
    );
  }
);

app.get(['/api/payments/payu/callback', '/api/payments/payu/callback/', '/api/payu/success', '/api/payu/success/', '/api/payu/failure', '/api/payu/failure/'], (req: Request, res: Response) => {
  return res.redirect(303, '/checkout/');
});

// COD endpoint status (COD removed; online checkout active)
app.get('/api/payment/cod-info', (req: Request, res: Response) => {
  return res.json({
    method: 'cod',
    status: 'DISABLED',
    message: 'Cash on Delivery has been disabled. Please pay online at checkout.'
  });
});

// -------------------------------------------------------------
// TRANSACTIONAL EMAIL ROUTES (RESEND) — EXPRESS PARITY
// -------------------------------------------------------------
const expressSupportRateMap = new Map<string, { count: number; resetAt: number }>();

app.get('/api/email', requireAdminAuth, (req: Request, res: Response) => {
  const env = getEmailEnvConfig();
  const logs = listEmailLogs({
    orderId: typeof req.query.orderId === 'string' ? req.query.orderId : undefined,
    event: typeof req.query.event === 'string' ? req.query.event : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    limit: Number(req.query.limit || 50),
  });
  return res.json({
    configured: env.isConfigured,
    fromEmail: env.fromEmail,
    adminRecipientsConfigured: env.adminEmails.length,
    logs,
  });
});

app.post('/api/email', async (req: Request, res: Response) => {
  const body = req.body || {};
  const action = String(body.action || '').trim().toLowerCase();

  // Public customer support inquiry route (rate limited + validated)
  if (action === 'support_inquiry') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = expressSupportRateMap.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      expressSupportRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 200);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const topic = String(body.topic || 'General Inquiry').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 4000);

    if (!name || name.length < 2) return res.status(400).json({ error: 'Please enter your full name.' });
    if (!isValidEmailAddress(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (!message) return res.status(400).json({ error: 'Please include a message about your inquiry.' });

    const result = await notifySupportInquiry({ name, email, phone: phone || undefined, topic, message });
    return res.json({
      success: true,
      referenceId: result.referenceId,
      customerEmailSent: result.customer.success,
    });
  }

  // Public Specslook Privé / VIP Newsletter Welcome Email (rate limited + validated)
  if (action === 'prive_signup') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = expressSupportRateMap.get(`prive:${ip}`);
    if (!bucket || bucket.resetAt <= now) {
      expressSupportRateMap.set(`prive:${ip}`, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    if (!isValidEmailAddress(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const membershipId = `PRIVE-${crypto.createHash('sha256').update(email).digest('hex').slice(0, 8).toUpperCase()}`;
    const env = getEmailEnvConfig();

    const customerRes = await sendEmailWithReliability({
      event: 'prive_welcome',
      role: 'customer',
      recipient: email,
      template: {
        subject: 'Welcome to Specslook Privé — Your ₹500 Code: WELCOME500',
        html: `<!DOCTYPE html><html><body style="margin:0;padding:24px 12px;background:#F4F4F5;font-family:-apple-system,Segoe UI,Arial,sans-serif;"><table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFF;border:1px solid #E5E5E5;"><tr><td style="background:#0A0A0A;padding:20px;border-bottom:3px solid #DC2626;text-align:center;"><img src="https://www.specslook.com/shop-logopng-white.png" alt="Specslook" width="140" /></td></tr><tr><td style="padding:26px;"><div style="display:inline-block;padding:4px 10px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;background:#FEF3C7;color:#92400E;border:1px solid #FDE68A;">Specslook Privé Welcome</div><h1 style="margin:12px 0 6px;font-size:21px;font-weight:900;color:#0A0A0A;">Welcome to Specslook Privé</h1><p style="margin:0 0 16px;font-size:14px;color:#525252;line-height:1.6;">Thank you for joining our private circle. Enjoy priority access to limited vault drops, bespoke lens launches, and ₹500 off your first pair.</p><table width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E5E5;background:#FAFAFA;"><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Membership ID</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-family:monospace;">${membershipId}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Welcome Code</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-family:monospace;font-weight:700;">WELCOME500</td></tr><tr><td style="padding:7px 12px;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Privilege</td><td style="padding:7px 12px;font-size:13px;color:#0A0A0A;">₹500 OFF on orders ₹2,499+</td></tr></table><div style="margin-top:20px;"><a href="https://www.specslook.com/shop/" style="display:inline-block;background:#0A0A0A;color:#FFF;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;">Explore Collection</a></div></td></tr><tr><td style="background:#0A0A0A;color:#A3A3A3;padding:16px 24px;font-size:11px;">Specslook &bull; Online Prepaid Only (PayU) &bull; Support: info@specslook.com &bull; +91 83688 53448 &bull; Easy Returns</td></tr></table></body></html>`,
        text: `Welcome to Specslook Privé!\n\nMembership ID: ${membershipId}\nWelcome Code: WELCOME500 (₹500 OFF on orders ₹2,499+)\n\nExplore our collection: https://www.specslook.com/shop/`,
      },
      scope: membershipId,
      allowRetryAfterPreviousSuccess: true,
      suppressFailureAlert: true,
    });

    await Promise.all(
      env.adminEmails.map((adminEmail) =>
        sendEmailWithReliability({
          event: 'admin_support_inquiry',
          role: 'admin',
          recipient: adminEmail,
          template: buildAdminSystemAlertTemplate({
            badgeText: 'New Privé Member',
            heading: 'New Specslook Privé Member Joined',
            summary: `${email} joined Specslook Privé via the footer VIP Newsletter form.`,
            subject: `[ADMIN] New Specslook Privé Member: ${email}`,
            rows: [
              { label: 'Membership ID', value: membershipId, mono: true },
              { label: 'Member Email', value: email },
              { label: 'Welcome Code Issued', value: 'WELCOME500', mono: true },
              { label: 'Joined At', value: new Date().toISOString(), mono: true },
            ],
          }),
          scope: `${membershipId}-${adminEmail}`,
          allowRetryAfterPreviousSuccess: true,
          suppressFailureAlert: true,
        })
      )
    ).catch(() => {});

    return res.json({
      success: true,
      membershipId,
      couponCode: 'WELCOME500',
      customerEmailSent: customerRes.success,
    });
  }

  // Public Product Pre-Booking Request (sold-out restock reservation)
  if (action === 'prebook') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = expressSupportRateMap.get(`prebook:${ip}`);
    if (!bucket || bucket.resetAt <= now) {
      expressSupportRateMap.set(`prebook:${ip}`, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const escHtml = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const phoneRaw = String(body.phone || '').trim().slice(0, 30);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const productName = String(body.productName || 'Specslook 6-in-1 Magnetic Clip-On Eyeglasses XL').trim().slice(0, 180);
    const productId = String(body.productId || 'prod-009').trim().slice(0, 60);
    const lensOption = String(body.lensOption || 'Standard Frame / Demo Lenses').trim().slice(0, 120);
    const restockLabel = String(body.restockLabel || '1/1/27 - New Year Fest').trim().slice(0, 100);
    const quantity = Math.min(5, Math.max(1, Math.floor(Number(body.quantity) || 1)));

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (phoneDigits.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
    }
    if (!isValidEmailAddress(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const referenceId = `PB-${crypto.createHash('sha256').update(`${productId}:${email}:${phoneDigits}:${Date.now()}`).digest('hex').slice(0, 8).toUpperCase()}`;

    // Persist pre-booking record locally
    try {
      const prebooksFile = path.join(process.cwd(), 'data', 'prebooks.json');
      const dir = path.dirname(prebooksFile);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const existing = fs.existsSync(prebooksFile) ? JSON.parse(fs.readFileSync(prebooksFile, 'utf-8')) : [];
      const list = Array.isArray(existing) ? existing : [];
      list.unshift({
        referenceId,
        productId,
        productName,
        name,
        email,
        phone: phoneRaw,
        lensOption,
        quantity,
        restockLabel,
        createdAt: new Date().toISOString(),
      });
      fs.writeFileSync(prebooksFile, JSON.stringify(list, null, 2) + '\n', 'utf-8');
    } catch (pbErr) {
      console.warn('Could not persist prebook record to disk:', pbErr);
    }

    const env = getEmailEnvConfig();
    const customerRes = await sendEmailWithReliability({
      event: 'prebook_confirmation',
      role: 'customer',
      recipient: email,
      template: {
        subject: `Pre-Booking Confirmed (${referenceId}) — ${productName}`,
        html: `<!DOCTYPE html><html><body style="margin:0;padding:24px 12px;background:#F4F4F5;font-family:-apple-system,Segoe UI,Arial,sans-serif;"><table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFF;border:1px solid #E5E5E5;"><tr><td style="background:#0A0A0A;padding:20px;border-bottom:3px solid #DC2626;text-align:center;"><img src="https://www.specslook.com/shop-logopng-white.png" alt="Specslook" width="140" /></td></tr><tr><td style="padding:26px;"><div style="display:inline-block;padding:4px 10px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;background:#FEF3C7;color:#92400E;border:1px solid #FDE68A;">Pre-Booking Reserved</div><h1 style="margin:12px 0 6px;font-size:21px;font-weight:900;color:#0A0A0A;">Your Pre-Booking Is Confirmed</h1><p style="margin:0 0 16px;font-size:14px;color:#525252;line-height:1.6;">Hi ${escHtml(name)}, we have reserved your priority slot for the upcoming restock (<strong>${escHtml(restockLabel)}</strong>). Our optical concierge will notify you the moment stock arrives.</p><table width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E5E5;background:#FAFAFA;"><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Pre-Book ID</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-family:monospace;font-weight:700;">${escHtml(referenceId)}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Product</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;">${escHtml(productName)}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Lens Preference</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;">${escHtml(lensOption)}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Quantity</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;">${quantity}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Expected Restock</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-weight:700;">${escHtml(restockLabel)}</td></tr><tr><td style="padding:7px 12px;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Phone / WhatsApp</td><td style="padding:7px 12px;font-size:13px;color:#0A0A0A;">${escHtml(phoneRaw)}</td></tr></table><p style="margin:14px 0 0;font-size:12px;color:#525252;line-height:1.5;">No payment has been charged today. You will receive priority checkout access before the public restock on <strong>${escHtml(restockLabel)}</strong>.</p><div style="margin-top:20px;"><a href="https://www.specslook.com/shop/" style="display:inline-block;background:#0A0A0A;color:#FFF;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;">Explore In-Stock Eyewear</a></div></td></tr><tr><td style="background:#0A0A0A;color:#A3A3A3;padding:16px 24px;font-size:11px;">Specslook &bull; Online Prepaid Only (PayU) &bull; Support: info@specslook.com &bull; +91 83688 53448 &bull; Easy Returns</td></tr></table></body></html>`,
        text: `Your Pre-Booking Is Confirmed!\n\nPre-Book ID: ${referenceId}\nProduct: ${productName}\nLens Preference: ${lensOption}\nQuantity: ${quantity}\nExpected Restock: ${restockLabel}\nPhone: ${phoneRaw}\n\nNo payment charged today. We will notify you first when stock arrives.`,
      },
      scope: referenceId,
      allowRetryAfterPreviousSuccess: true,
      suppressFailureAlert: true,
    });

    await Promise.all(
      env.adminEmails.map((adminEmail) =>
        sendEmailWithReliability({
          event: 'admin_support_inquiry',
          role: 'admin',
          recipient: adminEmail,
          template: buildAdminSystemAlertTemplate({
            badgeText: 'New Pre-Booking',
            heading: 'New Sold-Out Pre-Booking Received',
            summary: `${name} pre-booked ${quantity}× ${productName} for ${restockLabel}.`,
            subject: `[ADMIN] New Pre-Booking (${referenceId}): ${productName}`,
            rows: [
              { label: 'Pre-Book ID', value: referenceId, mono: true },
              { label: 'Customer Name', value: name },
              { label: 'Email', value: email },
              { label: 'Phone / WhatsApp', value: phoneRaw },
              { label: 'Product', value: `${productName} (${productId})` },
              { label: 'Lens Preference', value: lensOption },
              { label: 'Quantity', value: String(quantity) },
              { label: 'Expected Restock', value: restockLabel },
            ],
          }),
          scope: `${referenceId}-${adminEmail}`,
          allowRetryAfterPreviousSuccess: true,
          suppressFailureAlert: true,
        })
      )
    ).catch(() => {});

    return res.json({
      success: true,
      referenceId,
      restockLabel,
      customerEmailSent: customerRes.success,
    });
  }

  // Public Customer Return / Exchange Request (rate limited + validated)
  if (action === 'return_exchange_request') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = expressSupportRateMap.get(`ret:${ip}`);
    if (!bucket || bucket.resetAt <= now) {
      expressSupportRateMap.set(`ret:${ip}`, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const escHtml = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const orderId = String(body.orderId || body.orderNumber || '').trim().slice(0, 80);
    const phoneRaw = String(body.phone || '').trim().slice(0, 30);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const rawType = String(body.requestType || body.type || '').trim().toLowerCase();
    const requestType = rawType === 'return' || rawType === 'refund' ? 'Return' : rawType === 'exchange' ? 'Exchange' : '';
    const reason = String(body.reason || body.notes || '').trim().slice(0, 1000);

    if (!orderId || orderId.length < 3) {
      return res.status(400).json({ error: 'Please enter a valid Order ID.' });
    }
    if (phoneDigits.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
    }
    if (!isValidEmailAddress(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!requestType) {
      return res.status(400).json({ error: 'Please select Request Type: Return or Exchange.' });
    }

    const referenceId = `SLR-${crypto.createHash('sha256').update(`${orderId}:${email}:${phoneDigits}:${Date.now()}`).digest('hex').slice(0, 8).toUpperCase()}`;

    const localOrder = dbService.getOrderByIdOrNumber(orderId);
    const fsOrder = !localOrder ? await fetchOrderFromFirestore(orderId) : null;
    const matchedOrder = localOrder ? orderToEmailSnapshot(localOrder) : fsOrder;

    try {
      const requestsFile = path.join(process.cwd(), 'data', 'return_requests.json');
      const dir = path.dirname(requestsFile);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const existing = fs.existsSync(requestsFile) ? JSON.parse(fs.readFileSync(requestsFile, 'utf-8')) : [];
      const list = Array.isArray(existing) ? existing : [];
      list.unshift({
        referenceId,
        orderId,
        requestType,
        phone: phoneRaw,
        email,
        reason: reason || undefined,
        matchedOrderNumber: matchedOrder?.orderNumber || undefined,
        matchedOrderTotal: matchedOrder?.total ?? undefined,
        createdAt: new Date().toISOString(),
      });
      fs.writeFileSync(requestsFile, JSON.stringify(list.slice(0, 1000), null, 2) + '\n', 'utf-8');
    } catch (retErr) {
      console.warn('Could not persist return/exchange request to disk:', retErr);
    }

    const env = getEmailEnvConfig();
    const adminRecipients = env.adminEmails.length > 0 ? env.adminEmails : ['info@specslook.com'];

    const customerRes = await sendEmailWithReliability({
      event: 'return_exchange_acknowledgement',
      role: 'customer',
      recipient: email,
      template: {
        subject: `${requestType} Request Received (${referenceId}) — Order ${orderId} | Specslook`,
        html: `<!DOCTYPE html><html><body style="margin:0;padding:24px 12px;background:#F4F4F5;font-family:-apple-system,Segoe UI,Arial,sans-serif;"><table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFF;border:1px solid #E5E5E5;"><tr><td style="background:#0A0A0A;padding:20px;border-bottom:3px solid #DC2626;text-align:center;"><img src="https://www.specslook.com/shop-logopng-white.png" alt="Specslook" width="140" /></td></tr><tr><td style="padding:26px;"><div style="display:inline-block;padding:4px 10px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;background:#FFFBEB;color:#92400E;border:1px solid #FDE68A;">${escHtml(requestType)} Request Logged</div><h1 style="margin:12px 0 6px;font-size:21px;font-weight:900;color:#0A0A0A;">We Have Received Your ${escHtml(requestType)} Request</h1><p style="margin:0 0 16px;font-size:14px;color:#525252;line-height:1.6;">Thank you for contacting Specslook. Your request has been logged for review by our Quality Control (QC) team.</p><table width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E5E5;background:#FAFAFA;"><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Reference ID</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-family:monospace;font-weight:700;">${escHtml(referenceId)}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Order ID</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-family:monospace;">${escHtml(orderId)}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Request Type</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;font-weight:700;">${escHtml(requestType)}</td></tr><tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Phone Number</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;">${escHtml(phoneRaw)}</td></tr><tr><td style="padding:7px 12px;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">Email Address</td><td style="padding:7px 12px;font-size:13px;color:#0A0A0A;">${escHtml(email)}</td></tr></table>${reason ? `<div style="margin-top:14px;padding:12px;background:#FAFAFA;border-left:3px solid #0A0A0A;font-size:13px;color:#404040;white-space:pre-line;">${escHtml(reason)}</div>` : ''}<p style="margin:14px 0 0;font-size:12px;color:#525252;line-height:1.6;">Please note that all return and exchange requests are subject to Specslook&apos;s Return, Exchange &amp; Warranty Policy, physical QC inspection, and final team approval. If reporting transit damage or missing items, keep your unedited 360&deg; unboxing video ready for WhatsApp verification at +91 83688 53448.</p><div style="margin-top:20px;"><a href="https://www.specslook.com/return-exchange-warranty/" style="display:inline-block;background:#0A0A0A;color:#FFF;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;">View Policy Terms</a></div></td></tr><tr><td style="background:#0A0A0A;color:#A3A3A3;padding:16px 24px;font-size:11px;">Specslook &bull; Dreamz Mall, Sec 4-7 Circle, Gurugram &bull; Support: info@specslook.com &bull; +91 83688 53448</td></tr></table></body></html>`,
        text: `${requestType.toUpperCase()} REQUEST RECEIVED (${referenceId})\n\nOrder ID: ${orderId}\nRequest Type: ${requestType}\nPhone: ${phoneRaw}\nEmail: ${email}${reason ? `\nNotes: ${reason}` : ''}\n\nAll requests undergo physical QC inspection and remain subject to Specslook team approval.\nPolicy: https://www.specslook.com/return-exchange-warranty/`,
      },
      scope: referenceId,
      allowRetryAfterPreviousSuccess: true,
      suppressFailureAlert: true,
    });

    const adminResults = await Promise.all(
      adminRecipients.map((adminEmail) =>
        sendEmailWithReliability({
          event: 'admin_return_exchange_request',
          role: 'admin',
          recipient: adminEmail,
          replyTo: email,
          template: buildAdminSystemAlertTemplate({
            badgeText: `${requestType} Request`,
            heading: `Customer ${requestType} Request: ${orderId}`,
            summary: `Customer submitted a ${requestType} request via /return-exchange-warranty/ for Order ID ${orderId}.`,
            subject: `[${requestType.toUpperCase()}] Request ${referenceId} — Order ${orderId}`,
            rows: [
              { label: 'Reference ID', value: referenceId, mono: true },
              { label: 'Request Type', value: requestType.toUpperCase() },
              { label: 'Order ID Entered', value: orderId, mono: true },
              { label: 'Customer Phone', value: phoneRaw },
              { label: 'Customer Email', value: email },
              ...(reason ? [{ label: 'Customer Notes', value: reason }] : []),
              ...(matchedOrder
                ? [
                    { label: 'Matched Order #', value: matchedOrder.orderNumber || matchedOrder.id, mono: true },
                    { label: 'Matched Customer', value: matchedOrder.customerName || 'N/A' },
                    { label: 'Order Value', value: `₹${matchedOrder.total.toLocaleString('en-IN')}` },
                    { label: 'Order Status', value: `${matchedOrder.orderStatus} / ${matchedOrder.paymentStatus}` },
                  ]
                : [{ label: 'DB Order Lookup', value: 'Not matched locally — verify manually' }]),
              { label: 'Submitted At', value: new Date().toISOString(), mono: true },
            ],
          }),
          scope: `${referenceId}-${adminEmail}`,
          orderId: matchedOrder?.id || orderId,
          allowRetryAfterPreviousSuccess: true,
          suppressFailureAlert: true,
        })
      )
    ).catch(() => []);

    return res.json({
      success: true,
      referenceId,
      orderId,
      requestType,
      customerEmailSent: customerRes.success,
      adminEmailSent: Array.isArray(adminResults) && adminResults.some((r) => r?.success),
    });
  }

  // All remaining actions strictly require authenticated admin
  return requireAdminAuth(req, res, async () => {
    try {
      if (action === 'test_email') {
        const env = getEmailEnvConfig();
        const target = String(body.to || env.adminEmails[0] || '').trim();
        if (!isValidEmailAddress(target)) {
          return res.status(400).json({ error: 'Provide a valid email address or set ADMIN_NOTIFICATION_EMAIL.' });
        }
        const result = await sendEmailWithReliability({
          event: 'admin_payment_success',
          role: 'admin',
          recipient: target,
          template: buildAdminSystemAlertTemplate({
            badgeText: 'System Test',
            heading: 'Resend Integration Verified',
            summary: 'This test confirms Specslook transactional email automation is ready.',
            subject: 'Specslook Resend Email Test',
            rows: [
              { label: 'Sender Identity', value: env.fromEmail },
              { label: 'Recipient', value: target },
              { label: 'Timestamp', value: new Date().toISOString(), mono: true },
            ],
          }),
          scope: `test-${Date.now()}`,
          allowRetryAfterPreviousSuccess: true,
          suppressFailureAlert: true,
        });
        return res.status(result.success ? 200 : 502).json(result);
      }

      const orderId = String(body.orderId || body.id || body.txnid || '').trim();
      const localOrder = orderId ? dbService.getOrderByIdOrNumber(orderId) : undefined;
      const fsOrder = !localOrder && orderId ? await fetchOrderFromFirestore(orderId) : null;
      const snapshot = localOrder
        ? orderToEmailSnapshot(localOrder)
        : fsOrder || (body.order ? orderToEmailSnapshot(body.order) : null);

      if (!snapshot) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      if (action === 'order_event') {
        const result = await notifyOrderStatusChange({
          order: {
            ...snapshot,
            courierName: body.courier || body.courierName || snapshot.courierName,
            trackingNumber: body.tracking || body.trackingNumber || snapshot.trackingNumber,
          },
          newStatus: String(body.status || snapshot.orderStatus || '').trim(),
          previousStatus: body.previousStatus ? String(body.previousStatus) : undefined,
          note: body.note ? String(body.note).slice(0, 500) : undefined,
          reason: body.reason ? String(body.reason).slice(0, 500) : undefined,
        });
        return res.json({ success: true, result });
      }

      if (action === 'cancellation_request') {
        const result = await notifyCancellationRequest(snapshot, body.reason ? String(body.reason).slice(0, 500) : undefined);
        return res.json({ success: true, result });
      }

      if (action === 'refund_event') {
        const refundType = String(body.type || '').trim().toLowerCase();
        if (!['initiated', 'processed', 'failed', 'partial', 'delay'].includes(refundType)) {
          return res.status(400).json({ error: 'Invalid refund type.' });
        }
        const result = await notifyRefundEvent({
          order: snapshot,
          type: refundType as 'initiated' | 'processed' | 'failed' | 'partial' | 'delay',
          refund: {
            refundAmount: body.refundAmount !== undefined ? Number(body.refundAmount) : undefined,
            remainingAmount: body.remainingAmount !== undefined ? Number(body.remainingAmount) : undefined,
            refundReference: body.refundReference ? String(body.refundReference).slice(0, 120) : undefined,
            reason: body.reason ? String(body.reason).slice(0, 500) : undefined,
            expectedTimeline: body.expectedTimeline ? String(body.expectedTimeline).slice(0, 160) : undefined,
          },
        });
        return res.json({ success: true, result });
      }

      if (action === 'order_update') {
        const title = String(body.title || 'Update on Your Order').trim().slice(0, 160);
        const message = String(body.message || '').trim().slice(0, 2000);
        if (!message) return res.status(400).json({ error: 'Message is required.' });
        const result = await notifyOrderUpdate(snapshot, title, message);
        return res.json({ success: true, result });
      }

      if (action === 'review_request') {
        const result = await notifyProductReviewRequest(snapshot);
        return res.json({ success: true, result });
      }

      return res.status(400).json({ error: `Unsupported action "${action}".` });
    } catch (err: any) {
      console.error('[server /api/email] Error:', err);
      return res.status(500).json({ error: 'Internal email service error' });
    }
  });
});

// -------------------------------------------------------------
// COUPONS & DISCOUNTS ROUTES
// -------------------------------------------------------------

// Customer Apply Coupon
app.post(['/api/coupons/apply', '/coupons/apply'], (req: Request, res: Response) => {
  const code = (req.body?.code || '').toString().trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ error: 'Please enter a coupon code' });
  }

  const rawSubtotal = Number(req.body?.cartSubtotal ?? req.body?.orderTotal ?? req.body?.subtotal ?? 0);
  const cartSubtotal = isNaN(rawSubtotal) ? 0 : rawSubtotal;

  const coupon = dbService.getCouponByCode(code);
  if (!coupon) {
    return res.status(404).json({ error: 'Invalid coupon code. Try SPECS27 for Flat 10% off on orders above ₹1,999' });
  }

  if (!coupon.isActive) {
    return res.status(400).json({ error: 'This coupon is currently inactive' });
  }

  if (coupon.expiryDate) {
    const trimmedExp = String(coupon.expiryDate).trim();
    const expObj = /^\d{4}-\d{2}-\d{2}$/.test(trimmedExp)
      ? new Date(`${trimmedExp}T23:59:59.999Z`)
      : new Date(trimmedExp);
    if (!isNaN(expObj.getTime()) && expObj < new Date()) {
      return res.status(400).json({ error: 'This coupon has expired' });
    }
  }

  if (cartSubtotal > 0 && coupon.minOrderValue && cartSubtotal < coupon.minOrderValue) {
    return res.status(400).json({
      error: `Coupon applies on minimum order value of ₹${coupon.minOrderValue.toLocaleString('en-IN')}`
    });
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    const base = cartSubtotal > 0 ? cartSubtotal : (coupon.minOrderValue || 2000);
    discount = Math.round((base * (coupon.discountValue || 10)) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = Number(coupon.discountValue) || 500;
  }

  // Ensure discount is never NaN, negative, or larger than cartSubtotal
  discount = isNaN(discount) || discount < 0 ? 0 : discount;
  if (cartSubtotal > 0 && discount > cartSubtotal) {
    discount = cartSubtotal;
  }

  return res.json({
    code: coupon.code,
    discount,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    message: `Coupon ${coupon.code} applied! You saved ₹${discount.toLocaleString('en-IN')}`
  });
});

// Admin Coupon Management
app.get('/api/coupons', requireAdminAuth, (req: Request, res: Response) => {
  return res.json(dbService.getCoupons());
});

app.post('/api/coupons', requireAdminAuth, (req: Request, res: Response) => {
  const coupon = dbService.createCoupon(req.body);
  return res.status(201).json(coupon);
});

app.put('/api/coupons/:id', requireAdminAuth, (req: Request, res: Response) => {
  const updated = dbService.updateCoupon(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Coupon not found' });
  return res.json(updated);
});

app.delete('/api/coupons/:id', requireAdminAuth, (req: Request, res: Response) => {
  const deleted = dbService.deleteCoupon(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Coupon not found' });
  return res.json({ success: true });
});

// -------------------------------------------------------------
// CATEGORIES, STORES, BLOGS, BANNERS ROUTES
// -------------------------------------------------------------

// Categories
app.get('/api/categories', (req: Request, res: Response) => {
  setPublicApiCache(res, 60, 300);
  return res.json(dbService.getCategories());
});

function refreshSitemapsInBackground() {
  setTimeout(() => {
    try {
      saveSitemapFiles();
    } catch (smErr) {
      console.warn('Background sitemap auto-refresh warning:', smErr);
    }
  }, 50);
}

app.post('/api/categories', requireAdminAuth, (req: Request, res: Response) => {
  const cat = dbService.createCategory(req.body);
  refreshSitemapsInBackground();
  return res.status(201).json(cat);
});

app.put('/api/categories/:id', requireAdminAuth, (req: Request, res: Response) => {
  const updated = dbService.updateCategory(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Category not found' });
  refreshSitemapsInBackground();
  return res.json(updated);
});

app.delete('/api/categories/:id', requireAdminAuth, (req: Request, res: Response) => {
  const deleted = dbService.deleteCategory(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Category not found' });
  refreshSitemapsInBackground();
  return res.json({ success: true });
});

// Stores
app.get('/api/stores', (req: Request, res: Response) => {
  setPublicApiCache(res, 60, 300);
  return res.json(dbService.getStores());
});

app.post('/api/stores', requireAdminAuth, (req: Request, res: Response) => {
  const store = dbService.createStore(req.body);
  return res.status(201).json(store);
});

app.put('/api/stores/:id', requireAdminAuth, (req: Request, res: Response) => {
  const updated = dbService.updateStore(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Store not found' });
  return res.json(updated);
});

app.delete('/api/stores/:id', requireAdminAuth, (req: Request, res: Response) => {
  const deleted = dbService.deleteStore(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Store not found' });
  return res.json({ success: true });
});

// Blogs
app.get('/api/blogs', (req: Request, res: Response) => {
  setPublicApiCache(res, 60, 300);
  return res.json(dbService.getBlogs());
});

app.get('/api/blogs/:slug', (req: Request, res: Response) => {
  const blog = dbService.getBlogBySlug(req.params.slug);
  if (!blog) return res.status(404).json({ error: 'Blog not found' });
  return res.json(blog);
});

app.post('/api/blogs', requireAdminAuth, (req: Request, res: Response) => {
  const blog = dbService.createBlog(req.body);
  refreshSitemapsInBackground();
  return res.status(201).json(blog);
});

app.put('/api/blogs/:id', requireAdminAuth, (req: Request, res: Response) => {
  const updated = dbService.updateBlog(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Blog not found' });
  refreshSitemapsInBackground();
  return res.json(updated);
});

app.delete('/api/blogs/:id', requireAdminAuth, (req: Request, res: Response) => {
  const deleted = dbService.deleteBlog(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Blog not found' });
  refreshSitemapsInBackground();
  return res.json({ success: true });
});

// Banners
app.get('/api/banners', (req: Request, res: Response) => {
  setPublicApiCache(res, 60, 300);
  return res.json(dbService.getBanners());
});

app.post('/api/banners', requireAdminAuth, (req: Request, res: Response) => {
  const banner = dbService.createBanner(req.body);
  return res.status(201).json(banner);
});

app.put('/api/banners/:id', requireAdminAuth, (req: Request, res: Response) => {
  const updated = dbService.updateBanner(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Banner not found' });
  return res.json(updated);
});

app.delete('/api/banners/:id', requireAdminAuth, (req: Request, res: Response) => {
  const deleted = dbService.deleteBanner(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Banner not found' });
  return res.json({ success: true });
});

// Reviews (automatically refreshes Google Merchant Product Reviews feed & syncs to Data Source 10808654970)
function refreshReviewFeedsInBackground() {
  try {
    const products = dbService.getProducts();
    const reviews = dbService.getAllReviews();
    saveProductReviewsFeedFiles(reviews, products);
    saveLlmsFiles({ products, reviews });
  } catch (err) {
    console.warn('Could not refresh review feed files (non-fatal):', err);
  }
}

function sanitizeReviewPhotos(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .map(v => String(v || '').trim())
    .filter(v => v && (v.startsWith('/') || /^https?:\/\//i.test(v)))
    .slice(0, 6);
  return cleaned;
}

app.get('/api/reviews', (req: Request, res: Response) => {
  const productId = typeof req.query.productId === 'string' ? req.query.productId.trim() : '';
  if (productId) {
    return res.json(dbService.getProductReviews(productId));
  }
  return res.json(dbService.getAllReviews());
});

app.get('/api/products/:id/reviews', (req: Request, res: Response) => {
  return res.json(dbService.getProductReviews(req.params.id));
});

app.post('/api/products/:id/reviews', (req: Request, res: Response) => {
  const { customerName, city, rating, title, comment, photos, createdAt, verifiedPurchase, skipRecalc } = req.body || {};
  if (!customerName || !rating || !comment) {
    return res.status(400).json({ error: 'Customer name, rating, and comment are required' });
  }
  const cleanPhotos = sanitizeReviewPhotos(photos);
  const review = dbService.addReview(
    {
      productId: req.params.id,
      customerName: String(customerName).trim(),
      ...(city !== undefined && String(city).trim() ? { city: String(city).trim().slice(0, 80) } : {}),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      title: String(title || 'Verified Experience').trim(),
      comment: String(comment).trim(),
      ...(cleanPhotos && cleanPhotos.length > 0 ? { photos: cleanPhotos } : {}),
      ...(createdAt && /^\d{4}-\d{2}-\d{2}$/.test(String(createdAt).trim()) ? { createdAt: String(createdAt).trim() } : {}),
      verifiedPurchase: verifiedPurchase !== undefined ? Boolean(verifiedPurchase) : true
    },
    { skipRecalc: Boolean(skipRecalc) }
  );
  refreshReviewFeedsInBackground();
  const prod = dbService.getProductByIdOrSlug(review.productId);
  syncProductReviewToMerchantApi(review, prod).catch(() => {});
  return res.status(201).json(review);
});

app.put('/api/reviews/:id', requireAdminAuth, (req: Request, res: Response) => {
  const { customerName, city, rating, title, comment, verifiedPurchase, createdAt, photos, skipRecalc } = req.body || {};
  const cleanPhotos = photos !== undefined ? sanitizeReviewPhotos(photos) || [] : undefined;
  const updated = dbService.updateReview(
    req.params.id,
    {
      ...(customerName !== undefined ? { customerName: String(customerName).trim() } : {}),
      ...(city !== undefined ? { city: String(city).trim().slice(0, 80) } : {}),
      ...(rating !== undefined ? { rating: Number(rating) } : {}),
      ...(title !== undefined ? { title: String(title).trim() } : {}),
      ...(comment !== undefined ? { comment: String(comment).trim() } : {}),
      ...(verifiedPurchase !== undefined ? { verifiedPurchase: Boolean(verifiedPurchase) } : {}),
      ...(createdAt !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(String(createdAt).trim()) ? { createdAt: String(createdAt).trim() } : {}),
      ...(cleanPhotos !== undefined ? { photos: cleanPhotos } : {})
    },
    { skipRecalc: Boolean(skipRecalc) }
  );
  if (!updated) return res.status(404).json({ error: 'Review not found' });
  refreshReviewFeedsInBackground();
  const prod = dbService.getProductByIdOrSlug(updated.productId);
  syncProductReviewToMerchantApi(updated, prod).catch(() => {});
  return res.json(updated);
});

app.delete('/api/reviews/:id', requireAdminAuth, (req: Request, res: Response) => {
  const skipRecalc = req.query.skipRecalc === 'true' || req.body?.skipRecalc === true;
  const deleted = dbService.deleteReview(req.params.id, { skipRecalc });
  if (!deleted) return res.status(404).json({ error: 'Review not found' });
  refreshReviewFeedsInBackground();
  deleteProductReviewFromMerchantApi(deleted.id).catch(() => {});
  return res.json({ success: true, deleted });
});

// Customers list for Admin
app.get('/api/admin/customers', requireAdminAuth, (req: Request, res: Response) => {
  return res.json(dbService.getCustomers());
});

// Admin Dashboard Analytics
app.get('/api/admin/stats', requireAdminAuth, (req: Request, res: Response) => {
  return res.json(dbService.getAdminStats());
});

// Root health check for Cloud Run health probes
app.get('/health', (req: Request, res: Response) => {
  return res.json({ status: 'ok', service: 'Specslook Eyewear API', timestamp: new Date().toISOString() });
});

// Custom 404 handler for API routes to ALWAYS return JSON instead of HTML
app.all('/api/*', (req: Request, res: Response) => {
  return res.status(404).json({ error: `API endpoint ${req.method} ${req.originalUrl || req.url} not found` });
});

// Global error handler to ALWAYS return JSON instead of HTML on unhandled exceptions
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled server error on request:', req.method, req.url, err);
  if (!res.headersSent) {
    return res.status(500).json({
      error: err?.message || 'An internal server error occurred while processing your request'
    });
  }
  next(err);
});

// -------------------------------------------------------------
// VITE MIDDLEWARE / PRODUCTION STATIC SERVING
// -------------------------------------------------------------

function findCategoryConfig(urlPath: string) {
  const clean = urlPath.toLowerCase().replace(/^\/+/, '').replace(/\/+$/, '');
  if (clean === 'product-category/eyeglasses' || clean === 'eyeglasses' || clean === 'eyewear' || clean === 'specs') {
    return CATEGORY_CONFIGS['eyeglasses'];
  }
  if (clean === 'product-category/sunglasses' || clean === 'sunglasses' || clean === 'shades') {
    return CATEGORY_CONFIGS['sunglasses'];
  }
  if (clean === 'product-category/eyewear/meneyewear' || clean === 'product-category/eyeglasses/men') {
    return CATEGORY_CONFIGS['eyewear-men'];
  }
  if (clean === 'product-category/eyewear/womeneyewear' || clean === 'product-category/eyeglasses/women') {
    return CATEGORY_CONFIGS['eyewear-women'];
  }
  if (clean === 'product-category/eyewear/kidseyewear' || clean === 'product-category/eyeglasses/kids') {
    return CATEGORY_CONFIGS['eyewear-kids'];
  }
  if (clean === 'product-category/sunglasses/men') {
    return CATEGORY_CONFIGS['sunglasses-men'];
  }
  if (clean === 'product-category/sunglasses/women') {
    return CATEGORY_CONFIGS['sunglasses-women'];
  }
  if (clean === 'product-category/sunglasses/kids') {
    return CATEGORY_CONFIGS['sunglasses-kids'];
  }
  if (clean === 'product-category/attachments' || clean === 'attachments') {
    return CATEGORY_CONFIGS['attachments'];
  }
  if (clean === 'product-category/polarized' || clean === 'polarized') {
    return CATEGORY_CONFIGS['polarized'];
  }
  if (clean === 'product-category/blue-light-blockers' || clean === 'blue-light-blockers') {
    return CATEGORY_CONFIGS['blue-light-blockers'];
  }
  return null;
}

export function isValidFrontendRoute(rawPath: string): boolean {
  const path = rawPath.replace(/\/+$/, '') || '/';

  const validExact = new Set([
    '/',
    '/shop',
    '/about',
    '/store',
    '/franchise',
    '/contact-us',
    '/blog',
    '/checkout',
    '/account',
    '/tracking',
    '/try-on',
    '/terms-and-conditions',
    '/privacy-policy',
    '/return-exchange-warranty',
    '/product-category/eyeglasses',
    '/product-category/sunglasses',
    '/product-category/attachments',
    '/product-category/polarized',
    '/product-category/blue-light-blockers',
    '/admin'
  ]);

  if (validExact.has(path)) return true;
  if (path === '/home/home-eyetest' || path === '/lens-guide') return true;

  if (path.startsWith('/product/')) {
    const slug = path.replace(/^\/product\//, '').replace(/\/+$/, '');
    const products = dbService.getProducts();
    return products.some(p => p.slug?.toLowerCase() === slug.toLowerCase() || p.id?.toLowerCase() === slug.toLowerCase());
  }

  if (path.startsWith('/product-category/')) {
    return !!findCategoryConfig(path);
  }

  if (path.startsWith('/blog/')) {
    const slug = path.replace(/^\/blog\//, '').replace(/\/+$/, '');
    const blogs = dbService.getBlogs();
    return blogs.some(b => b.slug?.toLowerCase() === slug.toLowerCase());
  }

  return false;
}

async function startServer() {
  const isDistBundle = typeof __filename !== 'undefined' && __filename.includes('dist');
  const isProduction = process.env.NODE_ENV === 'production' || isDistBundle;
  const primaryHttpServer = http.createServer(app);

  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const disableHmr = process.env.DISABLE_HMR === 'true';
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: disableHmr ? false : { server: primaryHttpServer },
        },
        appType: 'spa'
      });

      // 1. Homepage Prerender Handler (Googlebot & Sitelinks in dev)
      app.get('/', async (req: Request, res: Response, next: NextFunction) => {
        try {
          const rootHtmlPath = path.join(process.cwd(), 'index.html');
          if (fs.existsSync(rootHtmlPath)) {
            let template = fs.readFileSync(rootHtmlPath, 'utf8');
            template = await vite.transformIndexHtml('/', template);
            const products = dbService.getProducts();
            const html = renderHomeHtml(template, products);
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            return res.send(html);
          }
        } catch (e) {
          next(e);
          return;
        }
        next();
      });

      // 2. Category Pages Prerender Handler (Eyeglasses, Shades, Subcategories)
      app.get(/^\/product-category\/.*/, async (req: Request, res: Response, next: NextFunction) => {
        try {
          const config = findCategoryConfig(req.path);
          if (config) {
            const rootHtmlPath = path.join(process.cwd(), 'index.html');
            if (fs.existsSync(rootHtmlPath)) {
              let template = fs.readFileSync(rootHtmlPath, 'utf8');
              template = await vite.transformIndexHtml(req.originalUrl || req.path, template);
              const products = dbService.getProducts();
              const html = renderCategoryHtml(template, config, products);
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              return res.send(html);
            }
          }
        } catch (e) {
          next(e);
          return;
        }
        next();
      });

      // 3. Dedicated Franchise Page handler for Google & AI indexing in dev mode
      app.get(['/franchise', '/franchise/'], async (req: Request, res: Response, next: NextFunction) => {
        try {
          const rootHtmlPath = path.join(process.cwd(), 'index.html');
          if (fs.existsSync(rootHtmlPath)) {
            let template = fs.readFileSync(rootHtmlPath, 'utf8');
            template = await vite.transformIndexHtml(req.originalUrl || '/franchise/', template);
            const html = renderFranchiseHtml(template);
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            return res.send(html);
          }
        } catch (e) {
          next(e);
          return;
        }
        next();
      });

      // 4. Dedicated Product Page handler for Google & AI indexing with Product Schema in dev mode
      app.get(['/product/:slug', '/product/:slug/'], async (req: Request, res: Response, next: NextFunction) => {
        try {
          const rawSlug = req.params.slug;
          const cleanSlug = decodeURIComponent(rawSlug).trim().toLowerCase();
          const products = dbService.getProducts();
          const product = products.find(p => p.slug.toLowerCase() === cleanSlug || p.id.toLowerCase() === cleanSlug) ||
                          products.find(p => p.slug.toLowerCase().replace(/chromance/g, 'polarvue') === cleanSlug);
          if (product) {
            const rootHtmlPath = path.join(process.cwd(), 'index.html');
            if (fs.existsSync(rootHtmlPath)) {
              let template = fs.readFileSync(rootHtmlPath, 'utf8');
              template = await vite.transformIndexHtml(req.originalUrl || `/product/${product.slug}/`, template);
              const html = renderProductHtml(template, product, dbService.getProductReviews(product.id));
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              return res.send(html);
            }
          }
        } catch (e) {
          next(e);
          return;
        }
        next();
      });

      // 5. Dedicated Static Content Pages (About, Lens Guide, Home Eye Test, Stores, Contact, Shop, Return Policy)
      const staticDevPages: Array<{ key: 'about' | 'lens-guide' | 'home-eyetest' | 'stores' | 'contact' | 'shop' | 'terms' | 'privacy' | 'return-policy'; routes: string[] }> = [
        { key: 'about', routes: ['/about', '/about/'] },
        { key: 'lens-guide', routes: ['/lens-guide', '/lens-guide/'] },
        { key: 'home-eyetest', routes: ['/home/home-eyetest', '/home/home-eyetest/'] },
        { key: 'stores', routes: ['/store', '/store/'] },
        { key: 'contact', routes: ['/contact-us', '/contact-us/'] },
        { key: 'shop', routes: ['/shop', '/shop/'] },
        { key: 'terms', routes: ['/terms-and-conditions', '/terms-and-conditions/'] },
        { key: 'privacy', routes: ['/privacy-policy', '/privacy-policy/'] },
        { key: 'return-policy', routes: ['/return-exchange-warranty', '/return-exchange-warranty/'] }
      ];

      for (const sp of staticDevPages) {
        app.get(sp.routes, async (req: Request, res: Response, next: NextFunction) => {
          try {
            const rootHtmlPath = path.join(process.cwd(), 'index.html');
            if (fs.existsSync(rootHtmlPath)) {
              let template = fs.readFileSync(rootHtmlPath, 'utf8');
              template = await vite.transformIndexHtml(req.originalUrl || req.path, template);
              const products = dbService.getProducts();
              const stores = dbService.getStores();
              const html = renderStaticPageHtml(template, sp.key, products, stores);
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              return res.send(html);
            }
          } catch (e) {
            next(e);
            return;
          }
          next();
        });
      }

      // In dev mode, return genuine 404 for unknown routes rather than defaulting to index.html
      app.use((req: Request, res: Response, next: NextFunction) => {
        if (
          req.method === 'GET' &&
          !req.path.startsWith('/@') &&
          !req.path.startsWith('/src') &&
          !req.path.startsWith('/node_modules') &&
          !req.path.startsWith('/assets') &&
          !req.path.startsWith('/public') &&
          !req.path.startsWith('/data') &&
          !req.path.startsWith('/api') &&
          !req.path.startsWith('/uploads') &&
          !req.path.includes('.') &&
          !isValidFrontendRoute(req.path)
        ) {
          res.status(404);
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          const rootHtml = path.join(process.cwd(), 'index.html');
          const template = fs.existsSync(rootHtml) ? fs.readFileSync(rootHtml, 'utf8') : '';
          return res.send(render404Html(template));
        }
        next();
      });

      if (vite.config.server.hmr === false) {
        app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
          try {
            const transformed = await vite.transformRequest('/@vite/client');
            if (transformed?.code) {
              const patched = transformed.code.replace(
                'transport.connect(createHMRHandler(handleMessage));',
                '/* HMR disabled: WebSocket connection skipped */'
              );
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              return res.send(patched);
            }
          } catch {
            // Fall back to default Vite client middleware
          }
          next();
        });
      }

      app.use(vite.middlewares);
    } catch (err) {
      console.warn('Vite dev middleware failed to load, falling back to static files:', err);
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));

      app.get('*', (req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use('/assets', express.static(path.join(distPath, 'assets'), { maxAge: '365d', immutable: true }));
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html') || filePath.endsWith('specslook_db.json')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      }
    }));

    // 1. Homepage Prerender Handler in production
    app.get('/', (req: Request, res: Response) => {
      const distIndex = path.join(distPath, 'index.html');
      if (fs.existsSync(distIndex)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.sendFile(distIndex);
      }
      res.sendFile(distIndex);
    });

    // 2. Category Pages Prerender Handler in production
    app.get(/^\/product-category\/.*/, (req: Request, res: Response, next: NextFunction) => {
      try {
        const config = findCategoryConfig(req.path);
        if (config) {
          const catStaticHtml = path.join(distPath, ...config.canonicalPath.split('/').filter(Boolean), 'index.html');
          if (fs.existsSync(catStaticHtml)) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            return res.sendFile(catStaticHtml);
          }
          const distHtmlPath = path.join(distPath, 'index.html');
          if (fs.existsSync(distHtmlPath)) {
            const template = fs.readFileSync(distHtmlPath, 'utf8');
            const products = dbService.getProducts();
            const html = renderCategoryHtml(template, config, products);
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            return res.send(html);
          }
        }
      } catch (e) {
        next(e);
        return;
      }
      next();
    });

    // 3. Dedicated Franchise Page handler in production mode
    app.get(['/franchise', '/franchise/'], (req: Request, res: Response) => {
      const staticFranchiseHtml = path.join(distPath, 'franchise', 'index.html');
      if (fs.existsSync(staticFranchiseHtml)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.sendFile(staticFranchiseHtml);
      }
      const distHtmlPath = path.join(distPath, 'index.html');
      if (fs.existsSync(distHtmlPath)) {
        const template = fs.readFileSync(distHtmlPath, 'utf8');
        const html = renderFranchiseHtml(template);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }
      res.sendFile(distHtmlPath);
    });

    // 4. Dedicated Product Page handler in production mode
    app.get(['/product/:slug', '/product/:slug/'], (req: Request, res: Response, next: NextFunction) => {
      try {
        const rawSlug = req.params.slug;
        const cleanSlug = decodeURIComponent(rawSlug).trim().toLowerCase();
        const prodStatic = path.join(distPath, 'product', cleanSlug, 'index.html');
        if (fs.existsSync(prodStatic)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.sendFile(prodStatic);
        }
        const products = dbService.getProducts();
        const product = products.find(p => p.slug.toLowerCase() === cleanSlug || p.id.toLowerCase() === cleanSlug) ||
                        products.find(p => p.slug.toLowerCase().replace(/chromance/g, 'polarvue') === cleanSlug);
        if (product) {
          const distHtmlPath = path.join(distPath, 'index.html');
          if (fs.existsSync(distHtmlPath)) {
            const template = fs.readFileSync(distHtmlPath, 'utf8');
            const html = renderProductHtml(template, product, dbService.getProductReviews(product.id));
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            return res.send(html);
          }
        }
      } catch (e) {
        next(e);
        return;
      }
      next();
    });

    // Production Catch-All Route: Return genuine 404 for unknown URLs, or index.html for valid SPA routes
    app.get('*', (req: Request, res: Response) => {
      if (!isValidFrontendRoute(req.path)) {
        res.status(404);
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        const notFoundPath = path.join(distPath, '404.html');
        if (fs.existsSync(notFoundPath)) {
          return res.sendFile(notFoundPath);
        }
        const distHtml = path.join(distPath, 'index.html');
        const template = fs.existsSync(distHtml) ? fs.readFileSync(distHtml, 'utf8') : '<!doctype html><html><head><title>404 Not Found</title></head><body><h1>404 Not Found</h1></body></html>';
        return res.send(render404Html(template));
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Primary port 3000 required for AI Studio local reverse proxy
  const primaryServer = primaryHttpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Specslook Luxury Eyewear Server active on port ${PORT}`);
  });
  primaryServer.on('error', (err: any) => {
    if (err.code !== 'EADDRINUSE') {
      console.error(`Server port ${PORT} error:`, err);
    }
  });

  // Cloud Run / container environment port support (e.g. PORT=8080)
  const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : null;
  if (envPort && envPort !== PORT && !isNaN(envPort)) {
    const cloudRunServer = app.listen(envPort, '0.0.0.0', () => {
      console.log(`Specslook Luxury Eyewear Server also listening on Cloud Run port ${envPort}`);
    });
    cloudRunServer.on('error', (err: any) => {
      if (err.code !== 'EADDRINUSE') {
        console.error(`Cloud Run port ${envPort} error:`, err);
      }
    });
  }
}

// In standalone/container environments, start the server.
// On Vercel, the app is imported and served via serverless functions.
if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;
