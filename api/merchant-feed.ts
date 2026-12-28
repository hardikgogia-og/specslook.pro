import fs from 'fs';
import path from 'path';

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
      if (content && content.includes('<rss')) {
        return sendXmlResponse(res, content);
      }
    }

    // 2. Second priority: Generate from specslook_db.json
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

    const itemsXml = products.map((p: any) => {
      const link = `https://www.specslook.com/product/${p.slug || p.id}/`;
      const price = Number(p.salePrice || p.price || 1999);
      const originalPrice = Number(p.price || price);
      const imageLink = p.images?.[0] || 'https://www.specslook.com/shop-logopng.png';

      return `    <item>
      <g:id>${escapeXml(p.id)}</g:id>
      <title>${escapeXml(p.name)}</title>
      <description>${escapeXml(String(p.description || p.shortDescription || p.name).replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())}</description>
      <link>${escapeXml(link)}</link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:brand>${escapeXml(p.brand || 'Specslook')}</g:brand>
      <g:condition>new</g:condition>
      <g:availability>${(p.stock ?? 10) > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:price>${originalPrice.toFixed(2)} INR</g:price>
      <g:sale_price>${price.toFixed(2)} INR</g:sale_price>
      <g:google_product_category>178</g:google_product_category>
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
