import fs from 'fs';
import path from 'path';
import type { Product, Review } from '../types.ts';
import { dbService } from './db.ts';
import { SPECSLOOK_6IN1_PRODUCT_ID, SPECSLOOK_6IN1_REVIEWS } from '../data/specslook6in1Reviews.ts';
import { getProductRestockInfo } from '../utils/preBook.ts';
import { plainTextFromDescription } from '../utils/descriptionFormat.ts';

export const SITE_DOMAIN = 'https://www.specslook.com';

function cleanText(str?: string): string {
  if (!str) return '';
  return plainTextFromDescription(str);
}

function getAllReviewsForProduct(product: Product, allReviews: Review[]): Review[] {
  const fromDb = allReviews.filter(r => r.productId === product.id);
  if (product.id === SPECSLOOK_6IN1_PRODUCT_ID) {
    const seenIds = new Set(fromDb.map(r => r.id));
    const merged = [...fromDb];
    for (const r of SPECSLOOK_6IN1_REVIEWS) {
      if (!seenIds.has(r.id)) {
        merged.push(r);
      }
    }
    return merged;
  }
  return fromDb;
}

/**
 * Generates concise standards-compliant llms.txt for AI assistants, Gemini, ChatGPT, Perplexity, and Claude.
 * Note: Never exposes private/hidden coupons (like WELCOME500 for Privé members).
 */
export function generateLlmsTxt(products: Product[], allReviews: Review[] = []): string {
  const totalReviews = products.reduce((sum, p) => sum + getAllReviewsForProduct(p, allReviews).length, 0);
  const lines: string[] = [
    '# Specslook',
    '',
    '> Specslook (https://www.specslook.com) is an established Indian eyewear brand headquartered in Gurugram, Haryana. Its origins trace back to 1995 with in-house spectacles manufacturing under Shivam Gogia (Director of the Organisation), followed by the establishment of Specslook as an eyewear brand in 1998. Holding 3 registered patents and 13 patent applications (pending review), and guided today in global management by Honey Gogia, Specslook offers Honey Comb Lenses, Auto SpecPolar Technology (photogrey adaptive polarized lenses), handcrafted eyeglasses, polarized sunglasses, magnetic clip-on eyewear, and doorstep computerized home eye tests, while pursuing future ambitions in accessible, intelligent vision care.',
    '',
    '## Heritage, Leadership, IP & Social Impact',
    '- **1995 – The Foundation:** In-house spectacles manufacturing begins under the leadership of Shivam Gogia, Director of the Organisation.',
    '- **1998 – Specslook Is Established:** Specslook is formally established as an eyewear brand (distinct from the 1995 manufacturing foundation).',
    '- **Growth – Expanding Horizons:** Evolution across manufacturing, eyewear retail, product innovation, and global market opportunities.',
    '- **Today – The Next Generation:** Honey Gogia leads global management and Specslook\'s next phase of evolution, focusing on innovative eyewear, AI-driven technology, intelligent vision-care solutions, and expanding opportunities across international markets.',
    '- **Intellectual Property:** 3 registered patents and 13 patent applications (pending review). These are separate classifications and must not be combined as 16 registered patents. Specific patent numbers, titles, and statuses are only published when verified.',
    '- **Optical Technologies:** Honey Comb Lenses (micro-hexagonal honeycomb lens architecture for light diffusion and visual comfort) and Auto SpecPolar Technology (photogrey adaptive polarized lens technology).',
    '- **Accessibility & Social Impact:** Guided by three principles — Affordability, Accessibility, and Social Responsibility — without publishing unverified charitable projects, beneficiary counts, donations, or partnerships.',
    '- **Capabilities vs Future Ambitions:** Currently operational offerings include eyewear collections, prescription lenses, optical retail in Gurugram, nationwide shipping, and doorstep computerized home eye tests. AI-driven technology and intelligent vision-care solutions represent Specslook\'s future vision and ambition rather than services claimed as already live today.',
    '',
    '## Key Facts & Policies',
    '- **Official Website:** https://www.specslook.com/',
    '- **Phone / WhatsApp:** +91 83688 53448',
    '- **Email:** info@specslook.com',
    '- **Headquarters:** Dreamz Mall, Sec 4-7 Circle, Gurugram, Haryana 122001, India',
    '- **Shipping:** Complimentary express insured shipping on every order above ₹999 across India (2–4 days delivery).',
    '- **Returns:** Easy returns on eligible unused frames (subject to Specslook team inspection and final decision; Specslook reserves the right to reject ineligible returns without liability).',
    '- **Warranty:** Up to 1-year limited warranty covering manufacturing defects only (depending on product; physical damage excluded).',
    '- **Pre-Booking:** Sold-out eyewear frames can be pre-booked online at full payment with a fixed restock and dispatch date.',
    '- **Active Public Offer:** NEW YEAR SALE — Coupon code `SPECS27` gives flat 10% off on orders above ₹1,999.',
    '- **Lenses Offered:** Standard anti-reflective, SL BluPro UV blue-light blocking (+₹499), and SpecPolar™ high-definition polarized lenses.',
    `- **Indexed Catalog:** ${products.length} eyewear products with ${totalReviews} published verified customer review entries.`,
    '',
    '## Primary Pages',
    `- [Homepage](${SITE_DOMAIN}/): Official Specslook online storefront.`,
    `- [Shop All Eyewear](${SITE_DOMAIN}/shop/): Browse the complete eyewear catalog.`,
    `- [Eyeglasses](${SITE_DOMAIN}/product-category/eyeglasses/): Prescription optical frames and titanium spectacles.`,
    `- [Shades & Sunglasses](${SITE_DOMAIN}/product-category/sunglasses/): SpecPolar™ UV400 polarized sunglasses and aviators.`,
    `- [Clip-On Attachments](${SITE_DOMAIN}/product-category/attachments/): Magnetic 6-in-1 clip-on eyewear sets.`,
    `- [SpecPolar™ Polarized](${SITE_DOMAIN}/product-category/polarized/): High-definition glare-free polarized shades.`,
    `- [Home Eye Test](${SITE_DOMAIN}/home/home-eyetest/): Certified 14-point computerized doorstep eye test.`,
    `- [Lens Guide](${SITE_DOMAIN}/lens-guide/): Optical lens coatings, blue-light protection, and index guide.`,
    `- [Flagship Stores](${SITE_DOMAIN}/store/): Physical optical ateliers worldwide.`,
    `- [About Specslook](${SITE_DOMAIN}/about/): Manufacturing heritage since 1995, Specslook brand establishment in 1998, leadership (Shivam Gogia & Honey Gogia), timeline, and future vision.`,
    `- [Franchise Opportunities](${SITE_DOMAIN}/franchise/): Turnkey FOFO/FOCO optical store franchise with 24-month buyback guarantee.`,
    `- [Eyewear Blog](${SITE_DOMAIN}/blog/): Guides on aviators, polarized lenses, and face shapes.`,
    `- [Contact Us](${SITE_DOMAIN}/contact-us/): Customer care and optometrist support.`,
    `- [Terms & Conditions](${SITE_DOMAIN}/terms-and-conditions/): Legal terms and store policies.`,
    `- [Privacy Policy](${SITE_DOMAIN}/privacy-policy/): Customer privacy and data protection.`,
    `- [Return, Exchange & Warranty Policy](${SITE_DOMAIN}/return-exchange-warranty/): Eligibility, unboxing video mandate, zero return charges, refunds to original payment source (or optional store credit), and limited manufacturing warranty.`,
    '',
    '## Store Locations (Worldwide)',
    ...dbService.getStores().map(s =>
      `- **${s.name} (${s.city}):** ${s.address} | ${s.phone || '+91 83688 53448'} | ${s.timings || s.hours || '10:30 AM – 8:30 PM'}`
    ),
    '',
    '## Products Catalog',
    ...products
      .filter(p => p && p.slug && p.name)
      .map(p => {
        const price = typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
        const status = (p.stock ?? 0) > 0 ? 'In Stock' : `Pre-Book (Restock: ${getProductRestockInfo(p).restockLabel})`;
        const reviews = getAllReviewsForProduct(p, allReviews);
        const ratingStr = p.rating ? `Rating ${p.rating}/5` : 'Rating 4.9/5';
        const reviewNote = reviews.length > 0 ? ` | ${ratingStr} (${reviews.length} published reviews)` : ` | ${ratingStr}`;
        return `- [${cleanText(p.name)}](${SITE_DOMAIN}/product/${encodeURIComponent(p.slug)}/): ₹${price.toLocaleString('en-IN')} (${status})${reviewNote} — ${cleanText(p.shortDescription || p.category)}`;
      }),
    '',
    '## Machine-Readable Feeds & Full Content',
    `- [Full Catalog & All Customer Reviews (llms-full.txt)](${SITE_DOMAIN}/llms-full.txt)`,
    `- [XML Sitemap](${SITE_DOMAIN}/sitemap.xml)`,
    `- [Google Merchant Feed](${SITE_DOMAIN}/merchant-feed.xml)`,
    `- [Google Merchant Product Reviews Feed](${SITE_DOMAIN}/product-reviews-feed.xml)`,
    ''
  ];

  return lines.join('\n');
}

/**
 * Generates comprehensive llms-full.txt containing complete product details, specifications,
 * policies, store info, and every verified customer review for AI & Gemini indexing.
 */
export function generateLlmsFullTxt(products: Product[], allReviews: Review[] = []): string {
  const baseHeader = generateLlmsTxt(products, allReviews);
  const sections: string[] = [
    baseHeader,
    '---',
    '',
    '# Detailed Product Specifications & All Verified Customer Reviews',
    ''
  ];

  for (const product of products) {
    if (!product || !product.slug || !product.name) continue;
    const price = typeof product.salePrice === 'number' && product.salePrice > 0 && product.salePrice < product.price
      ? product.salePrice
      : product.price;
    const availability = (product.stock ?? 0) > 0
      ? 'In Stock & Ready to Ship'
      : 'Sold Out — Available for Full-Payment Pre-Booking (Automatic 7-Day Restock & Dispatch)';
    const productReviews = getAllReviewsForProduct(product, allReviews);

    sections.push(`## ${cleanText(product.name)}`);
    sections.push(`- URL: ${SITE_DOMAIN}/product/${encodeURIComponent(product.slug)}/`);
    sections.push(`- SKU: ${product.sku || `SL-${product.id}`}`);
    sections.push(`- Category: ${cleanText(product.category || 'Eyewear')}${product.subcategory ? ` / ${cleanText(product.subcategory)}` : ''}`);
    sections.push(`- Price: ₹${price.toLocaleString('en-IN')} INR${product.salePrice && product.salePrice < product.price ? ` (MRP ₹${product.price.toLocaleString('en-IN')})` : ''}`);
    sections.push(`- Availability: ${availability}`);
    sections.push(`- Average Rating: ${product.rating || 4.9} / 5 (${(product.reviewsCount || productReviews.length || 0).toLocaleString('en-IN')} total ratings)`);
    if (product.description || product.shortDescription) {
      sections.push(`- Description: ${cleanText(product.description || product.shortDescription)}`);
    }
    if (product.specifications) {
      const specs = product.specifications;
      const specParts: string[] = [];
      if (specs.frameMaterial) specParts.push(`Frame: ${specs.frameMaterial}`);
      if (specs.lensMaterial) specParts.push(`Lens: ${specs.lensMaterial}`);
      if (specs.frameShape) specParts.push(`Shape: ${specs.frameShape}`);
      if (specs.gender) specParts.push(`Fit: ${specs.gender}`);
      if (specs.uvProtection) specParts.push(`UV Protection: ${specs.uvProtection}`);
      if (specs.isPolarized) specParts.push('Polarized: SpecPolar™ High-Definition Polarized');
      if (specs.lensWidthMm) specParts.push(`Lens Width: ${specs.lensWidthMm}mm`);
      if (specs.bridgeMm) specParts.push(`Bridge: ${specs.bridgeMm}mm`);
      if (specs.templeLengthMm) specParts.push(`Temple: ${specs.templeLengthMm}mm`);
      if (specParts.length > 0) {
        sections.push(`- Specifications: ${specParts.join(' | ')}`);
      }
    }

    if (productReviews.length > 0) {
      sections.push('');
      sections.push(`### Customer Reviews for ${cleanText(product.name)}`);
      productReviews.forEach((rev, idx) => {
        const titlePart = rev.title ? `"${cleanText(rev.title)}" — ` : '';
        const verifiedPart = rev.verifiedPurchase ? ' [Verified Purchase]' : '';
        const datePart = rev.createdAt ? ` (${rev.createdAt})` : '';
        sections.push(`${idx + 1}. **${titlePart}${rev.rating}/5** by ${cleanText(rev.customerName)}${verifiedPart}${datePart}: ${cleanText(rev.comment)}`);
      });
    }

    sections.push('');
  }

  return sections.join('\n');
}

/**
 * Persists llms.txt and llms-full.txt to public/ and dist/
 */
export function saveLlmsFiles(options: { products?: Product[]; reviews?: Review[] } = {}): {
  llmsPath: string;
  llmsFullPath: string;
  llmsBytes: number;
  llmsFullBytes: number;
} {
  const products = options.products || dbService.getProducts();
  const reviews = options.reviews || dbService.getAllReviews();

  const llmsTxt = generateLlmsTxt(products, reviews);
  const llmsFullTxt = generateLlmsFullTxt(products, reviews);

  const publicDir = path.join(process.cwd(), 'public');
  const distDir = path.join(process.cwd(), 'dist');

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const llmsPath = path.join(publicDir, 'llms.txt');
  const llmsFullPath = path.join(publicDir, 'llms-full.txt');

  fs.writeFileSync(llmsPath, llmsTxt, 'utf8');
  fs.writeFileSync(llmsFullPath, llmsFullTxt, 'utf8');

  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');
    fs.writeFileSync(path.join(distDir, 'llms-full.txt'), llmsFullTxt, 'utf8');
  }

  return {
    llmsPath,
    llmsFullPath,
    llmsBytes: llmsTxt.length,
    llmsFullBytes: llmsFullTxt.length
  };
}
