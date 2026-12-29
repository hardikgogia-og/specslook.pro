import fs from 'fs';
import path from 'path';
import type { Product } from '../types.ts';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';
import {
  MAX_MERCHANT_DESCRIPTION_LENGTH,
  MAX_MERCHANT_TITLE_LENGTH,
  generateMerchantFeedXml,
  getGoogleGender,
  getGoogleProductCategory,
  isValidGtin,
} from './merchantFeed.ts';
import {
  SITE_DOMAIN,
  truncateAtWordBoundary,
  validateProductImagesForFeed,
} from './productImages.ts';
import { getGoogleMerchantAccessToken } from './merchantReviews.ts';

export const MERCHANT_PRODUCTS_SOURCE_NAME =
  (process.env.GOOGLE_MERCHANT_PRODUCTS_DATA_SOURCE_NAME || 'SPECSLOOK WEBSITE').trim();
export const MERCHANT_PRODUCTS_SOURCE_ID =
  (process.env.GOOGLE_MERCHANT_PRODUCTS_DATA_SOURCE_ID || '10808299676').trim();
export const MERCHANT_PRODUCTS_SOURCE_TYPE = 'Merchant API';
export const MERCHANT_PRODUCTS_CONTENT_TYPE = 'Products';
export const MERCHANT_PRODUCTS_COUNTRY = 'India';
export const MERCHANT_PRODUCTS_FEED_LABEL = 'IN';
export const MERCHANT_PRODUCTS_LANGUAGE = 'en';
export const MERCHANT_PRODUCTS_MARKETING_METHODS = 'Free listings, Shopping ads, +2 more';

const MERCHANT_PRODUCTS_API_BASE = 'https://merchantapi.googleapis.com/products/v1';

export interface MerchantProductsSyncState {
  lastAttemptAt: string | null;
  lastSyncedAt: string | null;
  lastStatus: 'idle' | 'synced' | 'partial' | 'pending_credentials' | 'error';
  lastMessage: string;
  lastSyncedCount: number;
  lastFailedCount: number;
}

let syncState: MerchantProductsSyncState = {
  lastAttemptAt: null,
  lastSyncedAt: null,
  lastStatus: 'idle',
  lastMessage: 'Ready to sync product listings to Google Merchant Center.',
  lastSyncedCount: 0,
  lastFailedCount: 0,
};

export function getMerchantProductsConfig() {
  const accountId = (process.env.GOOGLE_MERCHANT_ACCOUNT_ID || '').trim();
  const dataSourceId = (
    process.env.GOOGLE_MERCHANT_PRODUCTS_DATA_SOURCE_ID || MERCHANT_PRODUCTS_SOURCE_ID
  ).trim();
  const dataSourceName = (
    process.env.GOOGLE_MERCHANT_PRODUCTS_DATA_SOURCE_NAME || MERCHANT_PRODUCTS_SOURCE_NAME
  ).trim();
  const serviceAccountJson = (process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON || '').trim();
  const staticToken = (process.env.GOOGLE_MERCHANT_ACCESS_TOKEN || '').trim();

  const hasAuth = Boolean(serviceAccountJson || staticToken);
  const apiReady = Boolean(accountId && dataSourceId && hasAuth);

  return {
    accountId,
    dataSourceId,
    dataSourceName,
    hasAuth,
    apiReady,
    dataSourceResource: accountId
      ? `accounts/${accountId}/dataSources/${dataSourceId}`
      : `dataSources/${dataSourceId}`,
  };
}

function isProductEligibleForMerchant(product: Product): boolean {
  if (!product?.id || !product?.name?.trim() || !product?.slug?.trim()) return false;
  if (typeof product.price !== 'number' || Number.isNaN(product.price) || product.price <= 0) return false;
  const imgAudit = validateProductImagesForFeed(product);
  return imgAudit.hasValidPrimaryImage;
}

export function getMerchantProductsStatus(products: Product[]) {
  const cfg = getMerchantProductsConfig();
  const list = Array.isArray(products) ? products : [];
  const eligibleProducts = list.filter(isProductEligibleForMerchant).length;

  return {
    sourceName: cfg.dataSourceName,
    sourceId: cfg.dataSourceId,
    sourceType: MERCHANT_PRODUCTS_SOURCE_TYPE,
    contentType: MERCHANT_PRODUCTS_CONTENT_TYPE,
    countries: MERCHANT_PRODUCTS_COUNTRY,
    feedLabel: MERCHANT_PRODUCTS_FEED_LABEL,
    contentLanguage: MERCHANT_PRODUCTS_LANGUAGE,
    marketingMethods: MERCHANT_PRODUCTS_MARKETING_METHODS,
    dataSourceResource: cfg.dataSourceResource,
    feedUrl: `${SITE_DOMAIN}/merchant-feed.xml`,
    accountConfigured: Boolean(cfg.accountId),
    credentialsConfigured: cfg.hasAuth,
    apiReady: cfg.apiReady,
    totalProducts: list.length,
    eligibleProducts,
    syncState,
  };
}

function sanitizeOfferId(id: string): string {
  return String(id || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .slice(0, 50);
}

function toAmountMicros(amount: number): string {
  return String(Math.round(amount * 1_000_000));
}

/**
 * Builds an official Google Merchant API (products/v1) ProductInput resource payload.
 * Uses centralized image & attribute validation to avoid URI_TOO_LONG and base64 issues.
 */
export function buildProductInputPayload(product: Product) {
  const offerId = sanitizeOfferId(product.id);
  const title = truncateAtWordBoundary(product.name, MAX_MERCHANT_TITLE_LENGTH);
  const rawDesc =
    plainTextFromDescription(product.description || product.shortDescription) ||
    `${product.name} luxury eyewear handcrafted with Japanese titanium & Italian acetate.`;
  const description = truncateAtWordBoundary(rawDesc, MAX_MERCHANT_DESCRIPTION_LENGTH);
  const link = `${SITE_DOMAIN}/product/${encodeURIComponent(product.slug.trim())}/`;

  const imgAudit = validateProductImagesForFeed(product);
  const stock = typeof product.stock === 'number' ? product.stock : 0;
  const availability = stock > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK';

  const genderMap: Record<string, string> = {
    male: 'MALE',
    men: 'MALE',
    female: 'FEMALE',
    women: 'FEMALE',
    unisex: 'UNISEX',
  };
  const gender = genderMap[getGoogleGender(product)] || 'UNISEX';
  const ageGroup =
    (product.category || '').toLowerCase().includes('kid') ||
    (product.name || '').toLowerCase().includes('kid')
      ? 'KIDS'
      : 'ADULT';

  const sku = (product.sku || product.id).trim().slice(0, 70);
  const rawGtin = (product as any)?.gtin || (product as any)?.barcode;
  const hasValidGtin = isValidGtin(rawGtin);

  const productTypes = ['Eyewear', product.category, product.subcategory]
    .filter(Boolean)
    .join(' > ');

  const hasSalePrice =
    typeof product.salePrice === 'number' &&
    !Number.isNaN(product.salePrice) &&
    product.salePrice > 0 &&
    product.salePrice < product.price;

  const material = product.specifications?.frameMaterial
    ? product.specifications.frameMaterial.trim().slice(0, 200)
    : undefined;

  return {
    offerId,
    contentLanguage: MERCHANT_PRODUCTS_LANGUAGE,
    feedLabel: MERCHANT_PRODUCTS_FEED_LABEL,
    productAttributes: {
      title,
      description,
      link,
      imageLink: imgAudit.primary,
      ...(imgAudit.additional.length > 0 ? { additionalImageLinks: imgAudit.additional } : {}),
      availability,
      condition: 'NEW',
      brand: 'Specslook',
      price: {
        amountMicros: toAmountMicros(product.price),
        currencyCode: 'INR',
      },
      ...(hasSalePrice
        ? {
            salePrice: {
              amountMicros: toAmountMicros(product.salePrice as number),
              currencyCode: 'INR',
            },
          }
        : {}),
      googleProductCategory: getGoogleProductCategory(product),
      productTypes: [truncateAtWordBoundary(productTypes, 750)],
      mpn: sku,
      ...(hasValidGtin
        ? { gtins: [String(rawGtin).trim()] }
        : { identifierExists: false }),
      gender,
      ageGroup,
      ...(material ? { material } : {}),
      shipping: [
        {
          country: MERCHANT_PRODUCTS_FEED_LABEL,
          service: 'Standard Free Express Delivery',
          price: {
            amountMicros: '0',
            currencyCode: 'INR',
          },
        },
      ],
    },
  };
}

/**
 * Inserts or updates a single product in Google Merchant API data source 10808299676.
 * Non-fatal when server-side credentials are not yet configured.
 */
export async function syncProductToMerchantApi(
  product: Product
): Promise<{ synced: boolean; status: string; message: string }> {
  const cfg = getMerchantProductsConfig();
  syncState.lastAttemptAt = new Date().toISOString();

  if (!isProductEligibleForMerchant(product)) {
    return {
      synced: false,
      status: 'skipped',
      message: `Skipped product ${product?.id || '(unknown)'}: missing required title, slug, valid price, or public image URL.`,
    };
  }

  if (!cfg.apiReady) {
    const missing = [
      !cfg.accountId ? 'GOOGLE_MERCHANT_ACCOUNT_ID' : '',
      !cfg.hasAuth ? 'GOOGLE_SERVICE_ACCOUNT_KEY_JSON' : '',
    ].filter(Boolean);
    const message = `Product saved locally & in merchant-feed.xml. Set ${missing.join(' + ')} on the server to push directly to Merchant API source ${cfg.dataSourceId} (${cfg.dataSourceName}).`;
    syncState.lastStatus = 'pending_credentials';
    syncState.lastMessage = message;
    return { synced: false, status: 'pending_credentials', message };
  }

  try {
    const token = await getGoogleMerchantAccessToken();
    const payload = buildProductInputPayload(product);
    const url = `${MERCHANT_PRODUCTS_API_BASE}/accounts/${encodeURIComponent(cfg.accountId)}/productInputs:insert?dataSource=${encodeURIComponent(cfg.dataSourceResource)}`;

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
      const message = `Merchant Products API returned ${res.status}: ${errText.slice(0, 200)}`;
      syncState.lastStatus = 'error';
      syncState.lastMessage = message;
      return { synced: false, status: 'error', message };
    }

    syncState.lastSyncedAt = new Date().toISOString();
    syncState.lastStatus = 'synced';
    syncState.lastMessage = `Synced product ${payload.offerId} to ${cfg.dataSourceName} (${cfg.dataSourceId}).`;
    return { synced: true, status: 'synced', message: syncState.lastMessage };
  } catch (err: any) {
    const message = err?.message || 'Merchant Products API sync error';
    syncState.lastStatus = 'error';
    syncState.lastMessage = message;
    return { synced: false, status: 'error', message };
  }
}

/**
 * Deletes a removed product from Google Merchant API data source 10808299676.
 */
export async function deleteProductFromMerchantApi(
  productId: string
): Promise<{ synced: boolean; status: string; message: string }> {
  const cfg = getMerchantProductsConfig();
  syncState.lastAttemptAt = new Date().toISOString();

  if (!cfg.apiReady) {
    return {
      synced: false,
      status: 'pending_credentials',
      message: 'Product removed locally & from merchant-feed.xml (Merchant API credentials pending).',
    };
  }

  try {
    const token = await getGoogleMerchantAccessToken();
    const safeOfferId = sanitizeOfferId(productId);
    const productInputKey = `${MERCHANT_PRODUCTS_LANGUAGE}~${MERCHANT_PRODUCTS_FEED_LABEL}~${safeOfferId}`;
    const url = `${MERCHANT_PRODUCTS_API_BASE}/accounts/${encodeURIComponent(cfg.accountId)}/productInputs/${encodeURIComponent(productInputKey)}?dataSource=${encodeURIComponent(cfg.dataSourceResource)}`;

    const res = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok && res.status !== 404) {
      const errText = await res.text().catch(() => '');
      return {
        synced: false,
        status: 'error',
        message: `Merchant Products API delete ${res.status}: ${errText.slice(0, 180)}`,
      };
    }

    syncState.lastSyncedAt = new Date().toISOString();
    syncState.lastStatus = 'synced';
    syncState.lastMessage = `Deleted product ${safeOfferId} from ${cfg.dataSourceName} (${cfg.dataSourceId}).`;
    return { synced: true, status: 'synced', message: syncState.lastMessage };
  } catch (err: any) {
    return {
      synced: false,
      status: 'error',
      message: err?.message || 'Merchant Products API delete error',
    };
  }
}

/**
 * Batch-syncs ALL eligible products to Google Merchant API data source 10808299676.
 */
export async function syncAllProductsToMerchantApi(products: Product[]): Promise<{
  total: number;
  eligible: number;
  synced: number;
  failed: number;
  status: MerchantProductsSyncState['lastStatus'];
  message: string;
  errors: Array<{ productId: string; error: string }>;
}> {
  const list = Array.isArray(products) ? products : [];
  const eligibleProducts = list.filter(isProductEligibleForMerchant);
  const cfg = getMerchantProductsConfig();
  syncState.lastAttemptAt = new Date().toISOString();

  if (!cfg.apiReady) {
    const missing = [
      !cfg.accountId ? 'GOOGLE_MERCHANT_ACCOUNT_ID' : '',
      !cfg.hasAuth ? 'GOOGLE_SERVICE_ACCOUNT_KEY_JSON' : '',
    ].filter(Boolean);
    const message = `merchant-feed.xml ready with ${eligibleProducts.length}/${list.length} eligible products. Configure ${missing.join(' + ')} on the server to push directly to Merchant API data source ${cfg.dataSourceId} (${cfg.dataSourceName}).`;
    syncState.lastStatus = 'pending_credentials';
    syncState.lastMessage = message;
    syncState.lastSyncedCount = 0;
    syncState.lastFailedCount = 0;
    return {
      total: list.length,
      eligible: eligibleProducts.length,
      synced: 0,
      failed: 0,
      status: 'pending_credentials',
      message,
      errors: [],
    };
  }

  let synced = 0;
  let failed = 0;
  const errors: Array<{ productId: string; error: string }> = [];

  for (const prod of eligibleProducts) {
    const result = await syncProductToMerchantApi(prod);
    if (result.synced) {
      synced++;
    } else {
      failed++;
      errors.push({ productId: prod.id, error: result.message });
    }
  }

  const finalStatus: MerchantProductsSyncState['lastStatus'] =
    failed === 0 ? 'synced' : synced > 0 ? 'partial' : 'error';
  const message =
    failed === 0
      ? `Successfully synced all ${synced} products to ${cfg.dataSourceName} (${cfg.dataSourceId}).`
      : `Synced ${synced}/${eligibleProducts.length} products to ${cfg.dataSourceName} (${failed} failed).`;

  syncState.lastStatus = finalStatus;
  syncState.lastMessage = message;
  syncState.lastSyncedCount = synced;
  syncState.lastFailedCount = failed;
  if (synced > 0) syncState.lastSyncedAt = new Date().toISOString();

  return {
    total: list.length,
    eligible: eligibleProducts.length,
    synced,
    failed,
    status: finalStatus,
    message,
    errors: errors.slice(0, 20),
  };
}

/**
 * Persists merchant-feed.xml to public/ and dist/ whenever products are updated or synced.
 */
export function saveMerchantFeedFiles(products: Product[]): {
  bytes: number;
  count: number;
  publicPath: string;
} {
  const list = Array.isArray(products) ? products : [];
  const xml = generateMerchantFeedXml(list);
  const publicDir = path.join(process.cwd(), 'public');
  const distDir = path.join(process.cwd(), 'dist');

  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
  const publicPath = path.join(publicDir, 'merchant-feed.xml');
  fs.writeFileSync(publicPath, xml, 'utf8');

  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'merchant-feed.xml'), xml, 'utf8');
  }

  return { bytes: xml.length, count: list.length, publicPath };
}
