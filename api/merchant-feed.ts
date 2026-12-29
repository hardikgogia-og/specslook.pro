import fs from 'fs';
import path from 'path';
import { getSafeProductImageList, truncateAtWordBoundary } from '../src/utils/imageUrl.ts';

function escapeXml(unsafe: string): string {
  return String(unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sendXmlResponse(res: any, xml: string) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
  res.setHeader('X-Robots-Tag', 'all');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.statusCode = 200;
  if (typeof res.status === 'function') {
    res.status(200);
  }
  if (typeof res.send === 'function') {
    return res.send(xml);
  }
  return res.end(xml);
}

export default function handler(req: any, res: any) {
  try {
    // 1. First priority: Pre-rendered static XML feed on disk
    const publicPath = path.join(process.cwd(), 'public', 'merchant-feed.xml');
    const distPath = path.join(process.cwd(), 'dist', 'merchant-feed.xml');
    const targetFile = fs.existsSync(publicPath) ? publicPath : (fs.existsSync(distPath) ? distPath : null);
    if (targetFile) {
      const content = fs.readFileSync(targetFile, 'utf8');
      if (content && content.includes('<rss') && !/data:image\//i.test(content)) {
        return sendXmlResponse(res, content);
      }
    }

    // 2. Second priority: Generate from specslook_db.json using centralized image URL validation
    const dbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const pubDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const dbTarget = fs.existsSync(dbFile) ? dbFile : (fs.existsSync(pubDbFile) ? pubDbFile : null);
    let products: any[] = [];
    if (dbTarget) {
      const parsed = JSON.parse(fs.readFileSync(dbTarget, 'utf8'));
      if (Array.isArray(parsed?.products)) {
        products = parsed.products;
      }
    }

    const itemsXml = products
      .filter((p: any) => p?.id && p?.name && Number(p?.price) > 0)
      .map((p: any) => {
        const link = `https://www.specslook.com/product/${encodeURIComponent(p.slug || p.id)}/`;
        const originalPrice = Number(p.price || p.salePrice || 1999);
        const salePrice = Number(p.salePrice || 0);
        const hasSale = salePrice > 0 && salePrice < originalPrice;
        const { primary, additional } = getSafeProductImageList(p);
        const additionalXml = additional
          .map((u) => `\n      <g:additional_image_link>${escapeXml(u)}</g:additional_image_link>`)
          .join('');
        const cleanTitle = truncateAtWordBoundary(p.name, 150);
        const rawDesc = String(p.description || p.shortDescription || p.name)
          .replace(/<br\s*\/?>/gi, ' ')
          .replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, ' ')
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        const cleanDesc = truncateAtWordBoundary(rawDesc, 5000);

        return `    <item>
      <g:id>${escapeXml(p.id)}</g:id>
      <g:title>${escapeXml(cleanTitle)}</g:title>
      <g:description>${escapeXml(cleanDesc)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(primary)}</g:image_link>${additionalXml}
      <g:brand>${escapeXml(p.brand || 'Specslook')}</g:brand>
      <g:condition>new</g:condition>
      <g:availability>${(p.stock ?? 0) > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:price>${originalPrice.toFixed(2)} INR</g:price>${hasSale ? `\n      <g:sale_price>${salePrice.toFixed(2)} INR</g:sale_price>` : ''}
      <g:google_product_category>Apparel &amp; Accessories &gt; Clothing Accessories &gt; Eye Care &gt; Eyeglasses</g:google_product_category>
      <g:product_type>${escapeXml(p.category || 'Eyewear')}</g:product_type>
    </item>`;
      }).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Specslook Luxury Eyewear Product Feed</title>
    <link>https://www.specslook.com</link>
    <description>Official Google Merchant Product Feed for Specslook handcrafted luxury eyeglasses, titanium frames, and polarized sunglasses.</description>
${itemsXml}
  </channel>
</rss>`;

    return sendXmlResponse(res, xml);
  } catch (err: any) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.statusCode = 500;
    return res.end('Error generating Google Merchant feed: ' + (err?.message || ''));
  }
}
