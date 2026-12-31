import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Product } from '../types.ts';
import {
  DEFAULT_PUBLIC_IMAGE_URL,
  MAX_ADDITIONAL_IMAGES,
  MAX_IMAGE_URL_LENGTH,
  RECOMMENDED_IMAGE_URL_LENGTH,
  SUPPORTED_IMAGE_MIMES,
  hasSupportedImageFormat,
  isDataOrUnsafeUri,
  isPrivateOrExpiringUrl,
  isValidPublicImageCandidate,
  resolvePublicImageUrl,
} from '../utils/imageUrl.ts';

export * from '../utils/imageUrl.ts';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
const DIST_UPLOADS_DIR = path.join(process.cwd(), 'dist', 'uploads');
const TMP_UPLOADS_DIR = path.join('/tmp', 'uploads');

// In-memory MD5 -> filename cache to deduplicate repeated uploads instantly
let md5FileCache: Map<string, string> | null = null;

function ensureDirSafe(dir: string): boolean {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function getMd5Cache(): Map<string, string> {
  if (md5FileCache) return md5FileCache;
  md5FileCache = new Map<string, string>();
  try {
    if (fs.existsSync(UPLOADS_DIR)) {
      for (const file of fs.readdirSync(UPLOADS_DIR)) {
        const fullPath = path.join(UPLOADS_DIR, file);
        if (fs.statSync(fullPath).isFile()) {
          const hash = crypto.createHash('md5').update(fs.readFileSync(fullPath)).digest('hex');
          md5FileCache.set(hash, file);
        }
      }
    }
  } catch {}
  return md5FileCache;
}

export function getUploadSearchPaths(filename: string): string[] {
  const safeName = path.basename(filename);
  return [
    path.join(UPLOADS_DIR, safeName),
    path.join(DIST_UPLOADS_DIR, safeName),
    path.join(TMP_UPLOADS_DIR, safeName),
  ];
}

/**
 * Verifies whether a local /uploads/<filename> image actually exists on disk.
 */
export function localUploadExists(imgUrl: string | undefined | null): boolean {
  if (!imgUrl || typeof imgUrl !== 'string') return false;
  const trimmed = imgUrl.trim();
  const match = trimmed.match(/^(?:https?:\/\/(?:www\.)?specslook\.com)?\/uploads\/([^?#]+)/i);
  if (!match) return true; // Not a local /uploads/ path
  const filename = decodeURIComponent(match[1]);
  return getUploadSearchPaths(filename).some((candidate) => {
    try {
      return fs.existsSync(candidate) && fs.statSync(candidate).isFile() && fs.statSync(candidate).size > 0;
    } catch {
      return false;
    }
  });
}

function detectImageExtensionFromBuffer(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  // GIF: GIF87a / GIF89a
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
    return 'gif';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const MIN_VALID_IMAGE_BYTES = 100;
const MAX_UPLOAD_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB safety ceiling

export interface PersistedImageFile {
  url: string;
  filename: string;
  size: number;
  buffer?: Buffer;
  reused: boolean;
}

/**
 * Writes an image Buffer to public/uploads/ (and mirrors to dist/uploads and /tmp/uploads)
 * with magic-byte validation, MD5 deduplication, disk read-back verification, and a short SEO-safe filename.
 */
export function saveImageBufferToDisk(
  buffer: Buffer,
  filenameHint = 'sl_img',
  ext = 'jpg'
): PersistedImageFile {
  if (!buffer || buffer.length < MIN_VALID_IMAGE_BYTES) {
    throw new Error('Image file is empty or corrupted (too small)');
  }
  if (buffer.length > MAX_UPLOAD_IMAGE_BYTES) {
    throw new Error('Image file exceeds maximum allowed size (10 MB)');
  }
  const detectedExt = detectImageExtensionFromBuffer(buffer);
  if (!detectedExt) {
    throw new Error('Unsupported or invalid image data. Please upload a valid JPG, PNG, WEBP, or GIF image.');
  }

  const safeExt = detectedExt || ext.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg';
  const hash = crypto.createHash('md5').update(buffer).digest('hex');
  const cache = getMd5Cache();

  const existingFile = cache.get(hash);
  if (existingFile && localUploadExists(`/uploads/${existingFile}`)) {
    return {
      url: `/uploads/${existingFile}`,
      filename: existingFile,
      size: buffer.length,
      buffer,
      reused: true,
    };
  }

  const cleanBase =
    path
      .basename(filenameHint, path.extname(filenameHint))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 18) || 'sl_img';

  const shortHash = hash.slice(0, 6);
  const uniqueName = `${cleanBase}_${shortHash}.${safeExt}`;

  let wroteVerifiedCopy = false;
  if (ensureDirSafe(UPLOADS_DIR)) {
    const dest = path.join(UPLOADS_DIR, uniqueName);
    fs.writeFileSync(dest, buffer);
    if (fs.existsSync(dest) && fs.statSync(dest).size === buffer.length) {
      wroteVerifiedCopy = true;
    }
  }
  if (fs.existsSync(path.join(process.cwd(), 'dist')) && ensureDirSafe(DIST_UPLOADS_DIR)) {
    const distDest = path.join(DIST_UPLOADS_DIR, uniqueName);
    fs.writeFileSync(distDest, buffer);
    if (fs.existsSync(distDest) && fs.statSync(distDest).size === buffer.length) {
      wroteVerifiedCopy = true;
    }
  }
  if (ensureDirSafe(TMP_UPLOADS_DIR)) {
    const tmpDest = path.join(TMP_UPLOADS_DIR, uniqueName);
    fs.writeFileSync(tmpDest, buffer);
    if (fs.existsSync(tmpDest) && fs.statSync(tmpDest).size === buffer.length) {
      wroteVerifiedCopy = true;
    }
  }

  if (!wroteVerifiedCopy) {
    throw new Error('Failed to persist and verify uploaded image on disk');
  }

  cache.set(hash, uniqueName);
  return {
    url: `/uploads/${uniqueName}`,
    filename: uniqueName,
    size: buffer.length,
    buffer,
    reused: false,
  };
}

/**
 * Extracts a Base64 data:image URI into a real verified image file on disk and returns its short /uploads/ URL.
 * Already-hosted HTTP(S) or /uploads/ URLs are returned untouched.
 */
export function extractAndPersistDataUri(
  payload: string,
  filenameHint?: string
): PersistedImageFile {
  if (!payload || typeof payload !== 'string') {
    throw new Error('Invalid image payload');
  }
  const trimmed = payload.trim();

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/uploads/')) {
    return {
      url: trimmed,
      filename: path.basename(trimmed.split('?')[0]) || filenameHint || 'product-image.jpg',
      size: 0,
      reused: true,
    };
  }

  let extension = 'jpg';
  let buffer: Buffer;
  const matches = trimmed.match(/^data:([A-Za-z0-9.+\-\/]+);base64,([\s\S]+)$/);
  if (matches && matches.length === 3) {
    const mimeType = matches[1].toLowerCase();
    if (mimeType.includes('svg')) {
      throw new Error('SVG uploads are not supported for product photos. Please upload JPG, PNG, WEBP, or GIF.');
    }
    buffer = Buffer.from(matches[2].replace(/\s+/g, ''), 'base64');
    extension = mimeType.includes('webp')
      ? 'webp'
      : mimeType.includes('png')
      ? 'png'
      : mimeType.includes('gif')
      ? 'gif'
      : 'jpg';
  } else {
    buffer = Buffer.from(trimmed, 'base64');
  }

  if (!buffer || buffer.length < MIN_VALID_IMAGE_BYTES) {
    throw new Error('Decoded image buffer is empty or corrupted');
  }

  return saveImageBufferToDisk(buffer, filenameHint || 'sl_img', extension);
}

export interface ProductMediaAuditItem {
  productId: string;
  name: string;
  sku: string;
  missingLocalFiles: string[];
  dataUrisCount: number;
  unsafeUrls: string[];
}

export function auditAllProductImages(
  products: Array<Pick<Product, 'id' | 'name' | 'sku' | 'images'>>
): {
  totalProducts: number;
  affectedProducts: number;
  issues: ProductMediaAuditItem[];
} {
  const issues: ProductMediaAuditItem[] = [];
  for (const p of products) {
    const imgs = Array.isArray(p.images) ? p.images : [];
    const missingLocalFiles: string[] = [];
    let dataUrisCount = 0;
    const unsafeUrls: string[] = [];

    if (imgs.length === 0) {
      missingLocalFiles.push('(no images assigned)');
    } else {
      for (const raw of imgs) {
        if (typeof raw !== 'string' || !raw.trim()) continue;
        const val = raw.trim();
        if (/^data:/i.test(val)) {
          dataUrisCount++;
        } else if (isDataOrUnsafeUri(val)) {
          unsafeUrls.push(val.slice(0, 80));
        } else if (val.startsWith('/uploads/') && !localUploadExists(val)) {
          missingLocalFiles.push(val);
        }
      }
    }

    if (missingLocalFiles.length > 0 || dataUrisCount > 0 || unsafeUrls.length > 0) {
      issues.push({
        productId: p.id,
        name: p.name,
        sku: p.sku || '',
        missingLocalFiles,
        dataUrisCount,
        unsafeUrls,
      });
    }
  }

  return {
    totalProducts: products.length,
    affectedProducts: issues.length,
    issues,
  };
}

/**
 * Normalizes any product image array for safe database storage.
 * Automatically converts embedded Base64 data URIs into real files in public/uploads/
 * and strips unsafe blob:/file:/javascript: strings so no product ever stores a data URI.
 */
export function normalizeProductImagesForStorage(
  images: unknown,
  filenameHint = 'product'
): {
  images: string[];
  extractedFiles: PersistedImageFile[];
  warnings: string[];
} {
  if (!Array.isArray(images)) {
    return { images: [], extractedFiles: [], warnings: [] };
  }

  const normalized: string[] = [];
  const seen = new Set<string>();
  const extractedFiles: PersistedImageFile[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < images.length; i++) {
    const raw = images[i];
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    let finalUrl = trimmed;
    if (/^data:image\//i.test(trimmed)) {
      try {
        const persisted = extractAndPersistDataUri(trimmed, `${filenameHint}_${i + 1}`);
        finalUrl = persisted.url;
        if (!persisted.reused && persisted.buffer) {
          extractedFiles.push(persisted);
        }
      } catch (err: any) {
        warnings.push(`Could not extract embedded image #${i + 1}: ${err?.message || 'invalid data URI'}`);
        continue;
      }
    } else if (isDataOrUnsafeUri(trimmed)) {
      warnings.push(`Rejected unsafe non-public image URI #${i + 1}`);
      continue;
    } else if (/^http:\/\//i.test(trimmed)) {
      finalUrl = trimmed.replace(/^http:\/\//i, 'https://');
    }

    if (!seen.has(finalUrl)) {
      seen.add(finalUrl);
      normalized.push(finalUrl);
    }
  }

  return { images: normalized, extractedFiles, warnings };
}

export interface ProductImageValidationResult {
  primary: string;
  additional: string[];
  all: string[];
  hasValidPrimaryImage: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Full server-side image validation for Google Merchant Center, Sitemap, and SEO structured data.
 */
export function validateProductImagesForFeed(product: Pick<Product, 'images' | 'variants'>): ProductImageValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const candidates: Array<{ url: string; source: 'primary' | 'additional' | 'variant' }> = [];

  if (Array.isArray(product.images)) {
    product.images.forEach((url, idx) => {
      candidates.push({ url, source: idx === 0 ? 'primary' : 'additional' });
    });
  }
  if (Array.isArray(product.variants)) {
    for (const v of product.variants) {
      if (Array.isArray(v?.images)) {
        v.images.forEach((url) => candidates.push({ url, source: 'variant' }));
      }
    }
  }

  const validUrls: string[] = [];
  const seen = new Set<string>();
  let primaryIsValid = false;

  for (const item of candidates) {
    const raw = typeof item.url === 'string' ? item.url.trim() : '';
    if (!raw) continue;

    if (isDataOrUnsafeUri(raw)) {
      errors.push(`Base64/data URI detected in ${item.source} image`);
      continue;
    }
    if (raw.length > MAX_IMAGE_URL_LENGTH) {
      errors.push(`Image URL exceeds ${MAX_IMAGE_URL_LENGTH} characters (${raw.length})`);
      continue;
    }
    if (isPrivateOrExpiringUrl(raw)) {
      errors.push(`Private or expiring image URL detected (${raw.slice(0, 60)})`);
      continue;
    }
    if (!hasSupportedImageFormat(raw)) {
      errors.push(`Unsupported image format or non-image URL (${raw.slice(0, 80)})`);
      continue;
    }
    if (!localUploadExists(raw)) {
      errors.push(`Local uploaded image file missing on disk: ${raw}`);
      continue;
    }

    const resolved = resolvePublicImageUrl(raw);
    if (resolved === DEFAULT_PUBLIC_IMAGE_URL) {
      errors.push(`Could not resolve public HTTPS image URL for ${raw.slice(0, 60)}`);
      continue;
    }
    if (resolved.length > RECOMMENDED_IMAGE_URL_LENGTH) {
      warnings.push(`Image URL is longer than recommended ${RECOMMENDED_IMAGE_URL_LENGTH} chars (${resolved.length})`);
    }

    if (!seen.has(resolved)) {
      seen.add(resolved);
      validUrls.push(resolved);
      if (item.source === 'primary') primaryIsValid = true;
    }
  }

  if (validUrls.length === 0) {
    errors.push('Missing valid public HTTPS product image');
  } else if (!primaryIsValid && Array.isArray(product.images) && product.images.length > 0) {
    warnings.push('First product image was invalid; promoted next valid product image for Merchant feed');
  }

  const primary = validUrls[0] || DEFAULT_PUBLIC_IMAGE_URL;
  const additional = validUrls.slice(1, 1 + MAX_ADDITIONAL_IMAGES);

  return {
    primary,
    additional,
    all: validUrls.length > 0 ? [primary, ...additional] : [],
    hasValidPrimaryImage: validUrls.length > 0 && isValidPublicImageCandidate(primary),
    errors: Array.from(new Set(errors)),
    warnings: Array.from(new Set(warnings)),
  };
}

export interface LiveImageProbeResult {
  url: string;
  ok: boolean;
  status: number;
  contentType: string;
  finalUrl: string;
  reason?: string;
}

/**
 * Performs a live HTTP accessibility & MIME check against a public image URL.
 * Verifies HTTPS, 2xx status, and supported image Content-Type (never HTML/error pages).
 */
export async function probeImageUrlAccessible(
  url: string,
  timeoutMs = 5000
): Promise<LiveImageProbeResult> {
  if (!isValidPublicImageCandidate(url)) {
    return {
      url,
      ok: false,
      status: 0,
      contentType: '',
      finalUrl: url,
      reason: 'Invalid, private, expiring, oversized, or Base64 image URL',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Specslook-Merchant-Validator/1.0' },
    });

    if (res.status === 405 || res.status === 403 || !res.headers.get('content-type')) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Specslook-Merchant-Validator/1.0',
          Range: 'bytes=0-1023',
        },
      });
    }

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const finalUrl = res.url || url;

    if (!res.ok) {
      return {
        url,
        ok: false,
        status: res.status,
        contentType,
        finalUrl,
        reason: `HTTP ${res.status}`,
      };
    }

    if (!finalUrl.startsWith('https://')) {
      return {
        url,
        ok: false,
        status: res.status,
        contentType,
        finalUrl,
        reason: 'Final URL after redirect is not HTTPS',
      };
    }

    if (isPrivateOrExpiringUrl(finalUrl)) {
      return {
        url,
        ok: false,
        status: res.status,
        contentType,
        finalUrl,
        reason: 'Final URL after redirect is private or expiring',
      };
    }

    if (!contentType.startsWith('image/') || !SUPPORTED_IMAGE_MIMES.has(contentType)) {
      return {
        url,
        ok: false,
        status: res.status,
        contentType,
        finalUrl,
        reason: `Unsupported or non-image Content-Type: ${contentType || 'missing'}`,
      };
    }

    return {
      url,
      ok: true,
      status: res.status,
      contentType,
      finalUrl,
    };
  } catch (err: any) {
    return {
      url,
      ok: false,
      status: 0,
      contentType: '',
      finalUrl: url,
      reason: err?.name === 'AbortError' ? 'Request timed out' : err?.message || 'Network error',
    };
  } finally {
    clearTimeout(timer);
  }
}
