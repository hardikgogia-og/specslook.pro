export const SITE_DOMAIN = 'https://www.specslook.com';
export const DEFAULT_PUBLIC_IMAGE_URL = `${SITE_DOMAIN}/shop-logopng.png`;
export const MAX_IMAGE_URL_LENGTH = 2000;
export const RECOMMENDED_IMAGE_URL_LENGTH = 180;
export const MAX_ADDITIONAL_IMAGES = 10;

export const SUPPORTED_IMAGE_EXTENSIONS = new Set(['webp', 'jpg', 'jpeg', 'png', 'gif']);
export const SUPPORTED_IMAGE_MIMES = new Set([
  'image/webp',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
]);

const UNSUPPORTED_PATH_EXTENSIONS = new Set([
  'svg',
  'html',
  'htm',
  'php',
  'asp',
  'aspx',
  'jsp',
  'json',
  'xml',
  'txt',
  'pdf',
  'zip',
  'js',
  'css',
  'mp4',
  'webm',
  'mov',
  'avif', // Not universally accepted across all Google Merchant image processors
  'heic',
  'heif',
]);

const EXPIRING_QUERY_PATTERN =
  /(?:^|[?&])(x-amz-signature|x-amz-expires|x-amz-security-token|x-goog-signature|googleaccessid|expires|signature|sig|se|sv|sp)=/i;

const PRIVATE_HOST_PATTERN =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|.*\.local)$/i;

/**
 * Checks whether a value is a Base64/data, blob, file, or javascript URI.
 */
export function isDataOrUnsafeUri(value: string | undefined | null): boolean {
  if (!value || typeof value !== 'string') return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^(data|blob|javascript|file|vbscript):/i.test(trimmed);
}

/**
 * Checks whether a URL points to a private/local host or contains temporary/expiring auth query parameters.
 */
export function isPrivateOrExpiringUrl(value: string | undefined | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (EXPIRING_QUERY_PATTERN.test(trimmed)) return true;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (PRIVATE_HOST_PATTERN.test(parsed.hostname)) return true;
      if (parsed.username || parsed.password) return true;
    } catch {
      return true;
    }
  }
  return false;
}

/**
 * Validates that the image URL/path is not an unsupported or non-image format (HTML, SVG, PDF, etc.).
 * Allows extensionless image CDN URLs (e.g. Unsplash/CloudFront transform URLs).
 */
export function hasSupportedImageFormat(value: string | undefined | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || isDataOrUnsafeUri(trimmed)) return false;

  const pathPart = trimmed.split('#')[0].split('?')[0].toLowerCase();
  const lastSegment = pathPart.split('/').pop() || '';
  const dotIdx = lastSegment.lastIndexOf('.');
  if (dotIdx !== -1 && dotIdx < lastSegment.length - 1) {
    const ext = lastSegment.slice(dotIdx + 1);
    if (UNSUPPORTED_PATH_EXTENSIONS.has(ext)) return false;
    if (SUPPORTED_IMAGE_EXTENSIONS.has(ext)) return true;
  }

  // Allow known CDN format hints like CloudFront/Imgix/Unsplash transform paths
  if (/(\bf-webp|\bf-jpg|\bf-jpeg|\bf-png|fm=(webp|jpg|jpeg|png|gif)|auto=format)/i.test(trimmed)) {
    return true;
  }

  // Allow clean HTTPS URLs without an explicit unsupported extension (live HTTP check verifies MIME)
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/');
}

/**
 * Pure boolean validation check (safe in browser & Node without TypeScript narrowing side-effects).
 */
export function isValidPublicImageCandidate(value: string | undefined | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (isDataOrUnsafeUri(trimmed)) return false;
  if (trimmed.length > MAX_IMAGE_URL_LENGTH) return false;
  if (isPrivateOrExpiringUrl(trimmed)) return false;
  if (!hasSupportedImageFormat(trimmed)) return false;
  return true;
}

/**
 * Resolves a product image into a canonical HTTPS public URL safe for Google Merchant Center,
 * Open Graph, Twitter Cards, Sitemap, and Schema.org JSON-LD.
 * Never prepends the site domain onto data:/blob: URIs or oversized strings.
 */
export function resolvePublicImageUrl(img: string | undefined | null): string {
  if (!isValidPublicImageCandidate(img)) {
    return DEFAULT_PUBLIC_IMAGE_URL;
  }
  const trimmed = img!.trim();
  let resolved = '';
  if (/^https:\/\//i.test(trimmed)) {
    resolved = trimmed;
  } else if (/^http:\/\//i.test(trimmed)) {
    resolved = trimmed.replace(/^http:\/\//i, 'https://');
  } else if (trimmed.startsWith('/')) {
    resolved = `${SITE_DOMAIN}${trimmed}`;
  } else {
    resolved = `${SITE_DOMAIN}/${trimmed}`;
  }
  if (resolved.length > MAX_IMAGE_URL_LENGTH || isPrivateOrExpiringUrl(resolved)) {
    return DEFAULT_PUBLIC_IMAGE_URL;
  }
  return resolved;
}

/**
 * Returns deduplicated, validated primary + additional HTTPS image URLs for any product.
 * Works identically on server and client.
 */
export function getSafeProductImageList(product: {
  images?: string[];
  variants?: Array<{ images?: string[] }>;
}): {
  primary: string;
  additional: string[];
  all: string[];
} {
  const candidates: string[] = [];
  if (Array.isArray(product?.images)) {
    candidates.push(...product.images);
  }
  if (Array.isArray(product?.variants)) {
    for (const v of product.variants) {
      if (Array.isArray(v?.images)) candidates.push(...v.images);
    }
  }

  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of candidates) {
    if (!isValidPublicImageCandidate(raw)) continue;
    const resolved = resolvePublicImageUrl(raw);
    if (resolved !== DEFAULT_PUBLIC_IMAGE_URL && !seen.has(resolved)) {
      seen.add(resolved);
      valid.push(resolved);
    }
  }

  const primary = valid[0] || DEFAULT_PUBLIC_IMAGE_URL;
  const additional = valid.slice(1, 1 + MAX_ADDITIONAL_IMAGES);
  return {
    primary,
    additional,
    all: [primary, ...additional],
  };
}

/**
 * Truncates text cleanly at a word boundary without cutting words in half.
 * Used to satisfy Google Merchant Center max-length limits (title: 150, description: 5000).
 */
export function truncateAtWordBoundary(text: string | undefined | null, maxLen: number): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, Math.max(0, maxLen - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > maxLen * 0.6 ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[,;:\-–—\s]+$/, '').trim() + '…';
}
