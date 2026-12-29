import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Product, Review } from '../types.ts';
import { escapeXml, isValidGtin, wrapCdata } from './merchantFeed.ts';
import { SITE_DOMAIN } from '../utils/imageUrl.ts';
import { SPECSLOOK_6IN1_PRODUCT_ID, SPECSLOOK_6IN1_REVIEWS } from '../data/specslook6in1Reviews.ts';

export const MERCHANT_REVIEW_SOURCE_NAME =
  (process.env.GOOGLE_MERCHANT_REVIEW_DATA_SOURCE_NAME || 'WEBSITE-SPECSLOOK.COM').trim();
export const MERCHANT_REVIEW_SOURCE_ID =
  (process.env.GOOGLE_MERCHANT_REVIEW_DATA_SOURCE_ID || '10808654970').trim();
export const MERCHANT_REVIEW_SOURCE_TYPE = 'Merchant API';
export const MERCHANT_REVIEW_CONTENT_TYPE = 'Product reviews';

const MERCHANT_API_BASE = 'https://merchantapi.googleapis.com/reviews/v1beta';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CONTENT_SCOPE = 'https://www.googleapis.com/auth/content';

export interface MerchantReviewsSyncState {
  lastAttemptAt: string | null;
  lastSyncedAt: string | null;
  lastStatus: 'idle' | 'synced' | 'partial' | 'pending_credentials' | 'error';
  lastMessage: string;
  lastSyncedCount: number;
  lastFailedCount: number;
}

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

let syncState: MerchantReviewsSyncState = {
  lastAttemptAt: null,
  lastSyncedAt: null,
  lastStatus: 'idle',
  lastMessage: 'Ready to sync product reviews to Google Merchant Center.',
  lastSyncedCount: 0,
  lastFailedCount: 0,
};

export function getMerchantReviewConfig() {
  const accountId = (process.env.GOOGLE_MERCHANT_ACCOUNT_ID || '').trim();
  const dataSourceId = (process.env.GOOGLE_MERCHANT_REVIEW_DATA_SOURCE_ID || MERCHANT_REVIEW_SOURCE_ID).trim();
  const dataSourceName = (process.env.GOOGLE_MERCHANT_REVIEW_DATA_SOURCE_NAME || MERCHANT_REVIEW_SOURCE_NAME).trim();
  const serviceAccountJson = (process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON || '').trim();
  const staticToken = (process.env.GOOGLE_MERCHANT_ACCESS_TOKEN || '').trim();

  const hasAuth = Boolean(serviceAccountJson || staticToken);
  const apiReady = Boolean(accountId && dataSourceId && hasAuth);

  return {
    accountId,
    dataSourceId,
    dataSourceName,
    serviceAccountJson,
    staticToken,
    hasAuth,
    apiReady,
    dataSourceResource: accountId ? `accounts/${accountId}/dataSources/${dataSourceId}` : `dataSources/${dataSourceId}`,
  };
}

export function getMerchantReviewsStatus(reviews: Review[], products: Product[]) {
  const cfg = getMerchantReviewConfig();
  const merged = getConsolidatedReviews(reviews, products);
  const productsWithReviews = new Set(merged.map((r) => r.productId)).size;

  return {
    sourceName: cfg.dataSourceName,
    sourceId: cfg.dataSourceId,
    sourceType: MERCHANT_REVIEW_SOURCE_TYPE,
    contentType: MERCHANT_REVIEW_CONTENT_TYPE,
    dataSourceResource: cfg.dataSourceResource,
    feedUrl: `${SITE_DOMAIN}/product-reviews-feed.xml`,
    accountConfigured: Boolean(cfg.accountId),
    credentialsConfigured: cfg.hasAuth,
    apiReady: cfg.apiReady,
    totalReviews: merged.length,
    productsWithReviews,
    syncState,
  };
}

/**
 * Merges database reviews with bundled verified 6-in-1 reviews (deduplicated by ID).
 */
export function getConsolidatedReviews(reviews: Review[], products: Product[]): Review[] {
  const byId = new Map<string, Review>();
  for (const r of Array.isArray(reviews) ? reviews : []) {
    if (r && r.id && r.comment) byId.set(r.id, r);
  }
  const has6in1 = products.some((p) => p.id === SPECSLOOK_6IN1_PRODUCT_ID);
  if (has6in1) {
    for (const sr of SPECSLOOK_6IN1_REVIEWS) {
      if (!byId.has(sr.id)) byId.set(sr.id, sr);
    }
  }
  return Array.from(byId.values());
}

function normalizeReviewTimestamp(createdAt: string | undefined): string {
  if (!createdAt) return new Date().toISOString();
  const trimmed = String(createdAt).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T12:00:00Z`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return new Date().toISOString();
}

function findMatchingProduct(review: Review, products: Product[]): Product | undefined {
  const key = String(review.productId || '').trim().toLowerCase();
  return products.find(
    (p) =>
      p.id?.toLowerCase() === key ||
      p.slug?.toLowerCase() === key ||
      p.sku?.toLowerCase() === key
  );
}

/**
 * Builds an official Google Merchant API (reviews/v1beta) ProductReview resource payload.
 */
export function buildProductReviewPayload(review: Review, product?: Product) {
  const reviewTime = normalizeReviewTimestamp(review.createdAt);
  const sku = product?.sku?.trim() || product?.id || review.productId;
  const productUrl = product?.slug
    ? `${SITE_DOMAIN}/product/${encodeURIComponent(product.slug)}/`
    : `${SITE_DOMAIN}/product/${encodeURIComponent(review.productId)}/`;
  const productName = product?.name?.trim() || 'Specslook Eyewear';
  const rawGtin = (product as any)?.gtin || (product as any)?.barcode;
  const gtins = isValidGtin(rawGtin) ? [String(rawGtin).trim()] : undefined;

  const clampedRating = Math.min(5, Math.max(1, Number(review.rating) || 5));

  return {
    productReviewId: String(review.id).replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 100),
    productReviewAttributes: {
      aggregatorName: 'Specslook',
      publisherName: 'Specslook',
      reviewLanguage: 'en',
      reviewCountry: 'IN',
      reviewerName: (review.customerName || 'Verified Buyer').trim().slice(0, 100),
      title: (review.title || `${productName} Review`).trim().slice(0, 150),
      content: String(review.comment || '').trim().slice(0, 5000),
      reviewTime,
      productNames: [productName],
      productLinks: [productUrl],
      skus: [sku],
      mpns: [sku],
      brands: ['Specslook'],
      ...(gtins ? { gtins } : {}),
      minRating: '1',
      maxRating: '5',
      rating: clampedRating,
      isVerifiedPurchase: review.verifiedPurchase !== false,
      collectionMethod: review.verifiedPurchase !== false ? 'AFTER_FULFILLMENT' : 'MERCHANT_UNSOLICITED',
    },
  };
}

/**
 * Mints a short-lived Google OAuth2 access token from a service account JSON key using Node crypto.
 * Never logs or exposes private keys.
 */
export async function getGoogleMerchantAccessToken(): Promise<string | null> {
  const cfg = getMerchantReviewConfig();
  if (cfg.staticToken) return cfg.staticToken;
  if (!cfg.serviceAccountJson) return null;

  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedAccessToken.token;
  }

  let keyObj: { client_email?: string; private_key?: string; token_uri?: string };
  try {
    keyObj = JSON.parse(cfg.serviceAccountJson);
  } catch {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY_JSON is not valid JSON.');
  }

  if (!keyObj.client_email || !keyObj.private_key) {
    throw new Error('Service account JSON must contain client_email and private_key.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claimB64 = Buffer.from(
    JSON.stringify({
      iss: keyObj.client_email,
      scope: CONTENT_SCOPE,
      aud: keyObj.token_uri || OAUTH_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  ).toString('base64url');

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${headerB64}.${claimB64}`);
  signer.end();
  const signature = signer.sign(keyObj.private_key, 'base64url');
  const assertion = `${headerB64}.${claimB64}.${signature}`;

  const tokenRes = await fetch(keyObj.token_uri || OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(`OAuth token exchange failed (${tokenRes.status}): ${errText.slice(0, 160)}`);
  }

  const data: any = await tokenRes.json();
  if (!data?.access_token) {
    throw new Error('OAuth token response missing access_token.');
  }

  cachedAccessToken = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000),
  };
  return data.access_token;
}

/**
 * Inserts or updates a single product review in Google Merchant API data source 10808654970.
 * Non-fatal when credentials are not yet configured in environment variables.
 */
export async function syncProductReviewToMerchantApi(
  review: Review,
  product?: Product
): Promise<{ synced: boolean; status: string; message: string }> {
  const cfg = getMerchantReviewConfig();
  syncState.lastAttemptAt = new Date().toISOString();

  if (!cfg.apiReady) {
    const missing = [
      !cfg.accountId ? 'GOOGLE_MERCHANT_ACCOUNT_ID' : '',
      !cfg.hasAuth ? 'GOOGLE_SERVICE_ACCOUNT_KEY_JSON' : '',
    ].filter(Boolean);
    const message = `Review saved locally & in product-reviews-feed.xml. Set ${missing.join(' + ')} on the server to push directly to Merchant API source ${cfg.dataSourceId} (${cfg.dataSourceName}).`;
    syncState.lastStatus = 'pending_credentials';
    syncState.lastMessage = message;
    return { synced: false, status: 'pending_credentials', message };
  }

  try {
    const token = await getGoogleMerchantAccessToken();
    const payload = buildProductReviewPayload(review, product);
    const url = `${MERCHANT_API_BASE}/accounts/${encodeURIComponent(cfg.accountId)}/productReviews:insert?dataSource=${encodeURIComponent(cfg.dataSourceResource)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const message = `Merchant API returned ${res.status}: ${errText.slice(0, 200)}`;
      syncState.lastStatus = 'error';
      syncState.lastMessage = message;
      return { synced: false, status: 'error', message };
    }

    syncState.lastSyncedAt = new Date().toISOString();
    syncState.lastStatus = 'synced';
    syncState.lastMessage = `Synced review ${review.id} to ${cfg.dataSourceName} (${cfg.dataSourceId}).`;
    return { synced: true, status: 'synced', message: syncState.lastMessage };
  } catch (err: any) {
    const message = err?.message || 'Merchant API sync error';
    syncState.lastStatus = 'error';
    syncState.lastMessage = message;
    return { synced: false, status: 'error', message };
  }
}

/**
 * Removes a deleted review from Google Merchant API data source 10808654970.
 */
export async function deleteProductReviewFromMerchantApi(
  reviewId: string
): Promise<{ synced: boolean; status: string; message: string }> {
  const cfg = getMerchantReviewConfig();
  syncState.lastAttemptAt = new Date().toISOString();

  if (!cfg.apiReady) {
    return {
      synced: false,
      status: 'pending_credentials',
      message: 'Review removed locally & from product-reviews-feed.xml (Merchant API credentials pending).',
    };
  }

  try {
    const token = await getGoogleMerchantAccessToken();
    const safeId = String(reviewId).replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 100);
    const url = `${MERCHANT_API_BASE}/accounts/${encodeURIComponent(cfg.accountId)}/productReviews/${encodeURIComponent(safeId)}?dataSource=${encodeURIComponent(cfg.dataSourceResource)}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok && res.status !== 404) {
      const errText = await res.text().catch(() => '');
      return { synced: false, status: 'error', message: `Merchant API delete ${res.status}: ${errText.slice(0, 180)}` };
    }

    syncState.lastSyncedAt = new Date().toISOString();
    syncState.lastStatus = 'synced';
    syncState.lastMessage = `Deleted review ${safeId} from ${cfg.dataSourceName} (${cfg.dataSourceId}).`;
    return { synced: true, status: 'synced', message: syncState.lastMessage };
  } catch (err: any) {
    return { synced: false, status: 'error', message: err?.message || 'Merchant API delete error' };
  }
}

/**
 * Batch-syncs ALL product reviews to Google Merchant API data source 10808654970.
 */
export async function syncAllProductReviewsToMerchantApi(
  reviews: Review[],
  products: Product[]
): Promise<{
  total: number;
  synced: number;
  failed: number;
  status: MerchantReviewsSyncState['lastStatus'];
  message: string;
  errors: Array<{ reviewId: string; error: string }>;
}> {
  const merged = getConsolidatedReviews(reviews, products);
  const cfg = getMerchantReviewConfig();
  syncState.lastAttemptAt = new Date().toISOString();

  if (!cfg.apiReady) {
    const missing = [
      !cfg.accountId ? 'GOOGLE_MERCHANT_ACCOUNT_ID' : '',
      !cfg.hasAuth ? 'GOOGLE_SERVICE_ACCOUNT_KEY_JSON' : '',
    ].filter(Boolean);
    const message = `Generated product-reviews-feed.xml with ${merged.length} reviews. Configure ${missing.join(' + ')} on the server to push directly to Merchant API data source ${cfg.dataSourceId} (${cfg.dataSourceName}).`;
    syncState.lastStatus = 'pending_credentials';
    syncState.lastMessage = message;
    syncState.lastSyncedCount = 0;
    syncState.lastFailedCount = 0;
    return { total: merged.length, synced: 0, failed: 0, status: 'pending_credentials', message, errors: [] };
  }

  let synced = 0;
  let failed = 0;
  const errors: Array<{ reviewId: string; error: string }> = [];

  for (const rev of merged) {
    const product = findMatchingProduct(rev, products);
    const result = await syncProductReviewToMerchantApi(rev, product);
    if (result.synced) {
      synced++;
    } else {
      failed++;
      errors.push({ reviewId: rev.id, error: result.message });
    }
  }

  const finalStatus: MerchantReviewsSyncState['lastStatus'] =
    failed === 0 ? 'synced' : synced > 0 ? 'partial' : 'error';
  const message =
    failed === 0
      ? `Successfully synced all ${synced} reviews to ${cfg.dataSourceName} (${cfg.dataSourceId}).`
      : `Synced ${synced}/${merged.length} reviews to ${cfg.dataSourceName} (${failed} failed).`;

  syncState.lastStatus = finalStatus;
  syncState.lastMessage = message;
  syncState.lastSyncedCount = synced;
  syncState.lastFailedCount = failed;
  if (synced > 0) syncState.lastSyncedAt = new Date().toISOString();

  return { total: merged.length, synced, failed, status: finalStatus, message, errors: errors.slice(0, 20) };
}

/**
 * Generates official Google Merchant Center Product Ratings XML Feed v2.3
 * Automatically stays in sync with every product review on the website.
 */
export function generateProductReviewsFeedXml(reviews: Review[], products: Product[]): string {
  const cfg = getMerchantReviewConfig();
  const merged = getConsolidatedReviews(reviews, products);

  const reviewNodes = merged.map((rev) => {
    const product = findMatchingProduct(rev, products);
    const productName = product?.name || 'Specslook Eyewear';
    const productUrl = product?.slug
      ? `${SITE_DOMAIN}/product/${encodeURIComponent(product.slug)}/`
      : `${SITE_DOMAIN}/product/${encodeURIComponent(rev.productId)}/`;
    const sku = product?.sku?.trim() || product?.id || rev.productId;
    const rawGtin = (product as any)?.gtin || (product as any)?.barcode;
    const gtinXml = isValidGtin(rawGtin)
      ? `\n        <gtins>\n          <gtin>${escapeXml(String(rawGtin).trim())}</gtin>\n        </gtins>`
      : '';
    const rating = Math.min(5, Math.max(1, Number(rev.rating) || 5));
    const timestamp = normalizeReviewTimestamp(rev.createdAt);
    const collectionMethod = rev.verifiedPurchase !== false ? 'after_fulfillment' : 'unsolicited';

    return `    <review>
      <review_id>${escapeXml(rev.id)}</review_id>
      <reviewer>
        <name>${wrapCdata(rev.customerName || 'Verified Buyer')}</name>
      </reviewer>
      <review_timestamp>${escapeXml(timestamp)}</review_timestamp>
      <title>${wrapCdata(rev.title || `${productName} Review`)}</title>
      <content>${wrapCdata(rev.comment)}</content>
      <review_url type="group">${escapeXml(productUrl)}</review_url>
      <ratings>
        <overall min="1" max="5">${rating}</overall>
      </ratings>
      <products>
        <product>
          <product_ids>${gtinXml}
            <mpns>
              <mpn>${escapeXml(sku)}</mpn>
            </mpns>
            <skus>
              <sku>${escapeXml(sku)}</sku>
            </skus>
            <brands>
              <brand>Specslook</brand>
            </brands>
          </product_ids>
          <product_name>${wrapCdata(productName)}</product_name>
          <product_url>${escapeXml(productUrl)}</product_url>
        </product>
      </products>
      <collection_method>${collectionMethod}</collection_method>
    </review>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:vc="http://www.w3.org/2007/XMLSchema-versioning"
      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
      xsi:noNamespaceSchemaLocation="http://www.google.com/shopping/reviews/schema/product/2.3/product_reviews.xsd">
  <version>2.3</version>
  <aggregator>
    <name>${escapeXml(cfg.dataSourceName)}</name>
  </aggregator>
  <publisher>
    <name>Specslook</name>
    <favicon>${SITE_DOMAIN}/favicon.ico</favicon>
  </publisher>
  <reviews>
${reviewNodes.join('\n')}
  </reviews>
</feed>`;
}

/**
 * Persists product-reviews-feed.xml to public/ and dist/ whenever reviews are updated or built.
 */
export function saveProductReviewsFeedFiles(reviews: Review[], products: Product[]): {
  bytes: number;
  count: number;
  publicPath: string;
} {
  const merged = getConsolidatedReviews(reviews, products);
  const xml = generateProductReviewsFeedXml(merged, products);
  const publicDir = path.join(process.cwd(), 'public');
  const distDir = path.join(process.cwd(), 'dist');

  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
  const publicPath = path.join(publicDir, 'product-reviews-feed.xml');
  fs.writeFileSync(publicPath, xml, 'utf8');

  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'product-reviews-feed.xml'), xml, 'utf8');
  }

  return { bytes: xml.length, count: merged.length, publicPath };
}
