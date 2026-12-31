import type { Product } from '../types.ts';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';
import { calculateShippingFee } from '../utils/commerceConfig.ts';
import {
  DEFAULT_PUBLIC_IMAGE_URL,
  SITE_DOMAIN,
  isValidPublicImageCandidate,
  resolvePublicImageUrl,
  truncateAtWordBoundary,
  validateProductImagesForFeed,
} from './productImages.ts';

export { resolvePublicImageUrl, isValidPublicImageCandidate };

export const MAX_MERCHANT_TITLE_LENGTH = 150;
export const MAX_MERCHANT_DESCRIPTION_LENGTH = 5000;

/**
 * Escapes characters for safe inclusion inside XML attributes/nodes
 */
export function escapeXml(str: string | number | undefined | null): string {
  if (str === undefined || str === null) return '';
  const s = String(str);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Safely wraps text in CDATA, guarding against nested CDATA closing markers
 */
export function wrapCdata(str: string | undefined | null): string {
  if (!str) return '';
  const safe = String(str).replace(/]]>/g, ']]&gt;');
  return `<![CDATA[${safe}]]>`;
}

/**
 * Maps Specslook categories to standard Google Product Categories
 */
export function getGoogleProductCategory(product: Product): string {
  const cat = (product.category || '').toLowerCase();
  const sub = (product.subcategory || '').toLowerCase();
  const name = (product.name || '').toLowerCase();

  if (cat.includes('sunglass') || sub.includes('sunglass') || name.includes('sunglass')) {
    return 'Apparel & Accessories > Clothing Accessories > Sunglasses';
  }
  if (cat.includes('contact') || sub.includes('contact') || name.includes('contact lens')) {
    return 'Health & Beauty > Personal Care > Vision Care > Contact Lenses';
  }
  return 'Apparel & Accessories > Clothing Accessories > Eye Care > Eyeglasses';
}

/**
 * Maps Specslook gender/specifications to Google Shopping gender taxonomy
 */
export function getGoogleGender(product: Product): 'unisex' | 'male' | 'female' | 'men' | 'women' {
  const specGender = (product.specifications?.gender || '').toLowerCase();
  const cat = (product.category || '').toLowerCase();
  const sub = (product.subcategory || '').toLowerCase();
  const name = (product.name || '').toLowerCase();

  if (specGender.includes('women') || cat.includes('women') || sub.includes('women') || name.includes('women') || name.includes('cateye')) {
    return 'female';
  }
  if (specGender.includes('men') || cat.includes('men') || sub.includes('men') || name.includes(' men ') || name.includes('mens')) {
    return 'male';
  }
  return 'unisex';
}

/**
 * Validates whether a GTIN is a genuine 8, 12, 13, or 14-digit numeric string
 */
export function isValidGtin(gtin: string | undefined | null): boolean {
  if (!gtin || typeof gtin !== 'string') return false;
  const clean = gtin.trim().replace(/[-\s]/g, '');
  return /^\d{8}$|^\d{12}$|^\d{13}$|^\d{14}$/.test(clean);
}

/**
 * Diagnostic analysis of product database for Google Merchant Center readiness
 */
export interface MerchantDiagnosticResult {
  totalProducts: number;
  includedInFeed: number;
  missingImages: Array<{ id: string; name: string }>;
  missingPrices: Array<{ id: string; name: string }>;
  missingTitles: Array<{ id: string; name: string }>;
  missingValidUrls: Array<{ id: string; name: string }>;
  outOfStock: Array<{ id: string; name: string; stock: number }>;
  imageIssuesCount: number;
  warningProductsCount: number;
  productsSummary: Array<{
    id: string;
    name: string;
    slug: string;
    price: number;
    salePrice?: number;
    stock: number;
    availability: string;
    image: string;
    additionalImagesCount: number;
    isEligible: boolean;
    issues: string[];
    warnings: string[];
  }>;
}

export function getMerchantDiagnostics(products: Product[]): MerchantDiagnosticResult {
  const missingImages: Array<{ id: string; name: string }> = [];
  const missingPrices: Array<{ id: string; name: string }> = [];
  const missingTitles: Array<{ id: string; name: string }> = [];
  const missingValidUrls: Array<{ id: string; name: string }> = [];
  const outOfStock: Array<{ id: string; name: string; stock: number }> = [];
  let imageIssuesCount = 0;
  let warningProductsCount = 0;

  const productsSummary = products.map((p) => {
    const issues: string[] = [];
    const warnings: string[] = [];

    // Title check
    const cleanTitle = (p.name || '').replace(/\s+/g, ' ').trim();
    if (!cleanTitle) {
      missingTitles.push({ id: p.id, name: '(Empty Name)' });
      issues.push('Missing Title');
    } else if (cleanTitle.length > MAX_MERCHANT_TITLE_LENGTH) {
      warnings.push(`Title exceeds ${MAX_MERCHANT_TITLE_LENGTH} chars (trimmed cleanly in feed)`);
    }

    // Description check
    const plainDesc = plainTextFromDescription(p.description || p.shortDescription);
    if (!plainDesc) {
      warnings.push('Missing Description (fallback text used in feed)');
    } else if (plainDesc.length > MAX_MERCHANT_DESCRIPTION_LENGTH) {
      warnings.push(`Description exceeds ${MAX_MERCHANT_DESCRIPTION_LENGTH} chars (trimmed cleanly in feed)`);
    }

    // Price check
    if (typeof p.price !== 'number' || isNaN(p.price) || p.price <= 0) {
      missingPrices.push({ id: p.id, name: cleanTitle || p.id });
      issues.push('Invalid or Missing Price');
    }

    // URL/Slug check
    if (!p.slug || !p.slug.trim()) {
      missingValidUrls.push({ id: p.id, name: cleanTitle || p.id });
      issues.push('Missing Canonical Slug/URL');
    }

    // Centralized image validation (Base64, missing file, format, private/expiring, length)
    const imgAudit = validateProductImagesForFeed(p);
    if (!imgAudit.hasValidPrimaryImage) {
      missingImages.push({ id: p.id, name: cleanTitle || p.id });
      issues.push('Missing Valid Public Image URL');
    }
    if (imgAudit.errors.length > 0) {
      imageIssuesCount++;
      for (const err of imgAudit.errors) {
        if (imgAudit.hasValidPrimaryImage) {
          warnings.push(err);
        } else if (!issues.includes(err)) {
          issues.push(err);
        }
      }
    }
    warnings.push(...imgAudit.warnings);

    // Identifier check
    if (!p.sku || !p.sku.trim()) {
      warnings.push('Missing SKU (product ID used as fallback MPN)');
    }

    // Stock check
    const stock = typeof p.stock === 'number' ? p.stock : 0;
    if (stock <= 0) {
      outOfStock.push({ id: p.id, name: cleanTitle || p.id, stock });
    }

    const availability = stock > 0 ? 'in_stock' : 'out_of_stock';
    const isEligible = issues.length === 0;
    if (warnings.length > 0) warningProductsCount++;

    return {
      id: p.id,
      name: cleanTitle || p.name,
      slug: p.slug,
      price: p.price,
      salePrice: p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : undefined,
      stock,
      availability,
      image: imgAudit.primary || DEFAULT_PUBLIC_IMAGE_URL,
      additionalImagesCount: imgAudit.additional.length,
      isEligible,
      issues,
      warnings: Array.from(new Set(warnings)),
    };
  });

  const includedInFeed = productsSummary.filter((p) => p.isEligible).length;

  return {
    totalProducts: products.length,
    includedInFeed,
    missingImages,
    missingPrices,
    missingTitles,
    missingValidUrls,
    outOfStock,
    imageIssuesCount,
    warningProductsCount,
    productsSummary,
  };
}

/**
 * Generates official Google Merchant Center RSS 2.0 Product Feed XML
 * Uses centralized image & attribute validation for 100% compliance across all products.
 */
export function generateMerchantFeedXml(products: Product[]): string {
  const itemsXml: string[] = [];

  for (const p of products) {
    // 1. Mandatory core fields
    if (!p.id || !p.name || !p.slug) continue;
    if (typeof p.price !== 'number' || isNaN(p.price) || p.price <= 0) continue;

    const id = escapeXml(String(p.id).trim().slice(0, 50));
    const title = wrapCdata(truncateAtWordBoundary(p.name, MAX_MERCHANT_TITLE_LENGTH));
    const rawDesc =
      plainTextFromDescription(p.description || p.shortDescription) ||
      `${p.name} luxury eyewear handcrafted with Japanese titanium & Italian acetate.`;
    const description = wrapCdata(truncateAtWordBoundary(rawDesc, MAX_MERCHANT_DESCRIPTION_LENGTH));
    const link = `${SITE_DOMAIN}/product/${encodeURIComponent(p.slug.trim())}/`;

    // 2. Centralized image validation: never emits data:/blob:/missing/oversized URLs
    const imgAudit = validateProductImagesForFeed(p);
    const imageLink = escapeXml(imgAudit.primary);
    const additionalImagesXml = imgAudit.additional.map(
      (url) => `      <g:additional_image_link>${escapeXml(url)}</g:additional_image_link>`
    );

    // 3. Pricing: INR format e.g. "1499.00 INR"
    const priceFormatted = `${p.price.toFixed(2)} INR`;
    let effectivePrice = p.price;
    let salePriceXml = '';
    if (typeof p.salePrice === 'number' && !isNaN(p.salePrice) && p.salePrice > 0 && p.salePrice < p.price) {
      effectivePrice = p.salePrice;
      salePriceXml = `\n      <g:sale_price>${p.salePrice.toFixed(2)} INR</g:sale_price>`;
    }
    const itemShippingFee = calculateShippingFee(effectivePrice);
    const shippingServiceLabel = itemShippingFee === 0 ? 'Standard Free Express Delivery' : 'Standard Express Delivery';

    // 4. Inventory Availability
    const stock = typeof p.stock === 'number' ? p.stock : 0;
    const availability = stock > 0 ? 'in_stock' : 'out_of_stock';

    // 5. Taxonomy & categorization
    const brand = 'Specslook';
    const condition = 'new';
    const googleCategory = escapeXml(getGoogleProductCategory(p));

    const categoryHierarchy = ['Eyewear', p.category, p.subcategory].filter(Boolean).join(' > ');
    const productType = escapeXml(truncateAtWordBoundary(categoryHierarchy, 750));

    // 6. Identifiers (SKU, MPN, GTIN)
    const sku = p.sku ? escapeXml(p.sku.trim().slice(0, 70)) : id;
    const mpn = p.sku ? escapeXml(p.sku.trim().slice(0, 70)) : id;

    const rawGtin = (p as any).gtin || (p as any).barcode;
    let gtinXml = '';
    if (isValidGtin(rawGtin)) {
      gtinXml = `\n      <g:gtin>${escapeXml(rawGtin.trim())}</g:gtin>`;
    } else {
      gtinXml = `\n      <g:identifier_exists>no</g:identifier_exists>`;
    }

    // 7. Demographics & attributes
    const gender = getGoogleGender(p);
    const ageGroup =
      (p.category || '').toLowerCase().includes('kid') || (p.name || '').toLowerCase().includes('kid')
        ? 'kids'
        : 'adult';
    const material = p.specifications?.frameMaterial ? escapeXml(p.specifications.frameMaterial.trim().slice(0, 200)) : '';

    itemsXml.push(`    <item>
      <g:id>${id}</g:id>
      <g:title>${title}</g:title>
      <g:description>${description}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${imageLink}</g:image_link>${additionalImagesXml.length > 0 ? '\n' + additionalImagesXml.join('\n') : ''}
      <g:price>${priceFormatted}</g:price>${salePriceXml}
      <g:availability>${availability}</g:availability>
      <g:brand>${brand}</g:brand>
      <g:condition>${condition}</g:condition>
      <g:product_type>${productType}</g:product_type>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:sku>${sku}</g:sku>
      <g:mpn>${mpn}</g:mpn>${gtinXml}
      <g:gender>${gender}</g:gender>
      <g:age_group>${ageGroup}</g:age_group>${material ? `\n      <g:material>${material}</g:material>` : ''}
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>${shippingServiceLabel}</g:service>
        <g:price>${itemShippingFee.toFixed(2)} INR</g:price>
      </g:shipping>
    </item>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Specslook Official Google Merchant Product Feed</title>
    <link>${SITE_DOMAIN}</link>
    <description>Specslook luxury handcrafted prescription eyeglasses, designer sunglasses, and polarized optics with doorstep home eye test across India.</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml.join('\n')}
  </channel>
</rss>`;
}
